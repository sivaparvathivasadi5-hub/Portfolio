import json
from types import SimpleNamespace
from unittest.mock import Mock

import pytest
import httpx
from openai import APIConnectionError
from fastapi.testclient import TestClient

from app.config import settings
from app.main import app
from app.schemas.features import ChatResponse
from app.middleware.rate_limit import RateLimitMiddleware
from app.services import openai_client
from app.services.openai_client import (
    AIConfigurationError,
    AIProviderError,
    AIResponseError,
)
from app.utils.ai_cache import clear_ai_cache

client = TestClient(app)


@pytest.fixture(autouse=True)
def clear_ai_response_cache():
    clear_ai_cache()
    yield
    stack = app.middleware_stack
    while stack is not None and not isinstance(stack, RateLimitMiddleware):
        stack = getattr(stack, "app", None)
    if stack is not None:
        stack.clear()


def mock_openai(monkeypatch, content: str) -> Mock:
    create_completion = Mock(
        return_value=SimpleNamespace(
            choices=[
                SimpleNamespace(
                    message=SimpleNamespace(content=content),
                )
            ]
        )
    )
    fake_client = SimpleNamespace(
        chat=SimpleNamespace(
            completions=SimpleNamespace(create=create_completion),
        )
    )
    monkeypatch.setattr(
        openai_client,
        "settings",
        SimpleNamespace(AI_API_KEY="unit-test-key", OPENAI_MODEL="test-model"),
    )
    monkeypatch.setattr(openai_client, "_get_client", lambda api_key: fake_client)
    return create_completion


def test_root_returns_hello_message() -> None:
    response = client.get("/")

    assert response.status_code == 200
    assert response.json() == {"message": "AI service is running."}


def test_health_is_public() -> None:
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_api_requires_service_key() -> None:
    assert client.post("/api/v1/chat", json={"message": "Hello"}).status_code == 401
    assert client.post(
        "/api/v1/chat",
        json={"message": "Hello"},
        headers={"x-service-key": "wrong-key"},
    ).status_code == 401


@pytest.mark.parametrize(
    ("path", "payload", "expected_data"),
    [
        (
            "/api/v1/chat",
            {"message": "Hello", "history": []},
            {"reply": "Hello! How can I help?"},
        ),
        (
            "/api/v1/summarize",
            {"text": "Text to summarize."},
            {"summary": "A concise summary of the supplied text."},
        ),
        (
            "/api/v1/analyze-resume",
            {"resume_text": "Resume content."},
            {
                "summary": "An experienced software engineer.",
                "skills": ["Python", "FastAPI"],
                "strengths": ["API development"],
                "improvement_suggestions": ["Add measurable project outcomes."],
            },
        ),
        (
            "/api/v1/translate",
            {"text": "Hello", "target_language": "Telugu"},
            {
                "translated_text": "నమస్కారం",
                "target_language": "Telugu",
            },
        ),
    ],
)
def test_ai_routes_return_standard_response(
    path: str, payload: dict, expected_data: dict, monkeypatch
) -> None:
    create_completion = mock_openai(monkeypatch, json.dumps(expected_data))
    response = client.post(
        path,
        json=payload,
        headers={"x-service-key": settings.SERVICE_KEY},
    )

    assert response.status_code == 200
    assert response.json() == {
        "success": True,
        "data": expected_data,
        "error": None,
    }
    create_completion.assert_called_once()
    assert create_completion.call_args.kwargs["response_format"] == {
        "type": "json_object"
    }


def test_ai_route_caches_repeated_request(monkeypatch) -> None:
    create_completion = mock_openai(
        monkeypatch, json.dumps({"summary": "Cached summary."})
    )
    headers = {"x-service-key": settings.SERVICE_KEY}
    payload = {"text": "Cache this exact input."}

    first = client.post("/api/v1/summarize", json=payload, headers=headers)
    second = client.post("/api/v1/summarize", json=payload, headers=headers)

    assert first.status_code == second.status_code == 200
    assert first.json() == second.json()
    create_completion.assert_called_once()


def test_openai_response_with_wrong_schema_is_rejected(monkeypatch) -> None:
    mock_openai(monkeypatch, '{"unexpected":"field"}')

    with pytest.raises(AIResponseError, match="expected schema"):
        openai_client.generate_structured_response(
            feature="wrong-schema-test",
            system_prompt="Return a JSON object.",
            payload={"text": "wrong schema"},
            response_model=ChatResponse,
        )


def test_missing_openai_api_key_fails_explicitly(monkeypatch) -> None:
    monkeypatch.setattr(
        openai_client,
        "settings",
        SimpleNamespace(AI_API_KEY="", OPENAI_MODEL="test-model"),
    )

    with pytest.raises(AIConfigurationError, match="AI_API_KEY is not configured"):
        openai_client.generate_structured_response(
            feature="test",
            system_prompt="Return a JSON object.",
            payload={"text": "test"},
            response_model=ChatResponse,
        )


def test_malformed_openai_json_is_rejected(monkeypatch) -> None:
    mock_openai(monkeypatch, "not-json")

    with pytest.raises(AIResponseError, match="expected schema"):
        openai_client.generate_structured_response(
            feature="malformed-json-test",
            system_prompt="Return a JSON object.",
            payload={"text": "malformed output"},
            response_model=ChatResponse,
        )


@pytest.mark.parametrize(
    ("path", "payload"),
    [
        ("/api/v1/chat", {"message": "   "}),
        ("/api/v1/chat", {"message": "x" * 8001}),
        ("/api/v1/summarize", {"text": " "}),
        ("/api/v1/summarize", {"text": "x" * 30001}),
        ("/api/v1/analyze-resume", {"resume_text": "x" * 50001}),
        (
            "/api/v1/translate",
            {"text": "Hello", "target_language": "French"},
        ),
    ],
)
def test_invalid_feature_inputs_return_safe_validation_error(
    path: str, payload: dict
) -> None:
    response = client.post(
        path,
        json=payload,
        headers={"x-service-key": settings.SERVICE_KEY},
    )

    assert response.status_code == 422
    assert response.json() == {
        "success": False,
        "data": None,
        "error": "Invalid request.",
    }


def test_translation_language_is_normalized(monkeypatch) -> None:
    expected_data = {
        "translated_text": "నమస్కారం",
        "target_language": "Telugu",
    }
    mock_openai(monkeypatch, json.dumps(expected_data))

    response = client.post(
        "/api/v1/translate",
        json={"text": "Hello", "target_language": "telugu"},
        headers={"x-service-key": settings.SERVICE_KEY},
    )

    assert response.status_code == 200
    assert response.json()["data"]["target_language"] == "Telugu"


def test_openai_failure_returns_safe_service_unavailable(monkeypatch) -> None:
    monkeypatch.setattr(
        openai_client,
        "settings",
        SimpleNamespace(AI_API_KEY="unit-test-key", OPENAI_MODEL="test-model"),
    )
    fake_client = SimpleNamespace(
        chat=SimpleNamespace(
            completions=SimpleNamespace(
                create=Mock(side_effect=AIProviderError("private provider details"))
            )
        )
    )
    monkeypatch.setattr(openai_client, "_get_client", lambda api_key: fake_client)

    response = client.post(
        "/api/v1/summarize",
        json={"text": "A test input."},
        headers={"x-service-key": settings.SERVICE_KEY},
    )

    assert response.status_code == 503
    assert response.json() == {
        "success": False,
        "data": None,
        "error": "AI provider is temporarily unavailable.",
    }
    assert "private provider details" not in response.text


def test_openai_connection_failure_returns_safe_service_unavailable(
    monkeypatch,
) -> None:
    monkeypatch.setattr(
        openai_client,
        "settings",
        SimpleNamespace(AI_API_KEY="unit-test-key", OPENAI_MODEL="test-model"),
    )
    failure = APIConnectionError(
        request=httpx.Request(
            "POST", "https://api.openai.com/v1/chat/completions"
        )
    )
    fake_client = SimpleNamespace(
        chat=SimpleNamespace(
            completions=SimpleNamespace(create=Mock(side_effect=failure))
        )
    )
    monkeypatch.setattr(openai_client, "_get_client", lambda api_key: fake_client)

    response = client.post(
        "/api/v1/summarize",
        json={"text": "A test input."},
        headers={"x-service-key": settings.SERVICE_KEY},
    )

    assert response.status_code == 503
    assert response.json()["error"] == "AI provider is temporarily unavailable."
    assert "api.openai.com" not in response.text


def test_missing_openai_key_returns_safe_service_unavailable(monkeypatch) -> None:
    monkeypatch.setattr(
        openai_client,
        "settings",
        SimpleNamespace(AI_API_KEY="", OPENAI_MODEL="test-model"),
    )

    response = client.post(
        "/api/v1/chat",
        json={"message": "Hello"},
        headers={"x-service-key": settings.SERVICE_KEY},
    )

    assert response.status_code == 503
    assert response.json() == {
        "success": False,
        "data": None,
        "error": "AI service is not configured.",
    }


def test_unexpected_error_returns_safe_internal_error(monkeypatch) -> None:
    def fail_chat(request):
        raise RuntimeError("private internal details")

    monkeypatch.setattr("app.routes.ai.generate_chat_response", fail_chat)
    safe_client = TestClient(app, raise_server_exceptions=False)

    response = safe_client.post(
        "/api/v1/chat",
        json={"message": "Hello"},
        headers={"x-service-key": settings.SERVICE_KEY},
    )

    assert response.status_code == 500
    assert response.json() == {
        "success": False,
        "data": None,
        "error": "Internal server error.",
    }
    assert "private internal details" not in response.text


def test_rate_limit_returns_retry_after(monkeypatch) -> None:
    monkeypatch.setattr("app.middleware.rate_limit.RATE_LIMIT_REQUESTS", 1)
    stack = app.middleware_stack or app.build_middleware_stack()
    while not isinstance(stack, RateLimitMiddleware):
        stack = stack.app
    stack.clear()

    create_completion = mock_openai(
        monkeypatch, json.dumps({"summary": "A summary."})
    )
    headers = {"x-service-key": settings.SERVICE_KEY}
    payload = {"text": "Rate limit test."}

    first = client.post("/api/v1/summarize", json=payload, headers=headers)
    second = client.post("/api/v1/summarize", json=payload, headers=headers)

    assert first.status_code == 200
    assert second.status_code == 429
    assert int(second.headers["retry-after"]) > 0
    assert second.json()["error"] == "Too many requests. Please retry later."
    create_completion.assert_called_once()


def test_cors_allows_backend_origin_preflight() -> None:
    response = client.options(
        "/api/v1/probe",
        headers={
            "Origin": "http://localhost:5000",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "x-service-key",
        },
    )

    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == "http://localhost:5000"


def test_cors_rejects_unlisted_origin() -> None:
    response = client.options(
        "/api/v1/probe",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "POST",
        },
    )

    assert response.status_code == 400
