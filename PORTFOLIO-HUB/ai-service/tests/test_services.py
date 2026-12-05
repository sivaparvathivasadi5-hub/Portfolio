import json
from unittest.mock import Mock

import pytest

from app.prompts.loader import load_prompt
from app.schemas.features import (
    AnalyzeResumeRequest,
    AnalyzeResumeResponse,
    ChatHistoryMessage,
    ChatRequest,
    ChatResponse,
    SummarizeRequest,
    SummarizeResponse,
    TranslateRequest,
    TranslateResponse,
)
from app.services import (
    chat_service,
    resume_service,
    summarize_service,
    translation_service,
)


@pytest.mark.parametrize(
    (
        "service_module",
        "service_function",
        "feature_request",
        "response",
        "feature",
        "payload",
    ),
    [
        (
            chat_service,
            chat_service.generate_chat_response,
            ChatRequest(
                message="Hello",
                history=[ChatHistoryMessage(role="user", content="Earlier")],
            ),
            ChatResponse(reply="Hello."),
            "chat",
            {
                "message": "Hello",
                "history": [{"role": "user", "content": "Earlier"}],
            },
        ),
        (
            summarize_service,
            summarize_service.summarize_text,
            SummarizeRequest(text="Long text."),
            SummarizeResponse(summary="Short summary."),
            "summarize",
            {"text": "Long text."},
        ),
        (
            resume_service,
            resume_service.analyze_resume,
            AnalyzeResumeRequest(resume_text="Resume content."),
            AnalyzeResumeResponse(
                summary="Experienced engineer.",
                skills=["Python"],
                strengths=["Communication"],
                improvement_suggestions=["Add measurable outcomes."],
            ),
            "analyze_resume",
            {"resume_text": "Resume content."},
        ),
        (
            translation_service,
            translation_service.translate_text,
            TranslateRequest(
                text="Hello",
                target_language="Telugu",
                source_language="English",
            ),
            TranslateResponse(
                translated_text="నమస్కారం",
                target_language="Telugu",
            ),
            "translate",
            {
                "text": "Hello",
                "target_language": "Telugu",
                "source_language": "English",
            },
        ),
    ],
)
def test_feature_service_builds_structured_ai_request(
    monkeypatch,
    service_module,
    service_function,
    feature_request,
    response,
    feature: str,
    payload: dict[str, object],
) -> None:
    generate = Mock(return_value=response)
    monkeypatch.setattr(service_module, "generate_structured_response", generate)

    result = service_function(feature_request)

    assert result is response
    generate.assert_called_once_with(
        feature=feature,
        system_prompt=load_prompt(
            {
                "chat": "chat.txt",
                "summarize": "summarize.txt",
                "analyze_resume": "resume_analysis.txt",
                "translate": "translation.txt",
            }[feature]
        ),
        payload=payload,
        response_model=type(response),
    )
