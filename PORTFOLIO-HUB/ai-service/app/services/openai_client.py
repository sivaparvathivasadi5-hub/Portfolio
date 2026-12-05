import json
from functools import lru_cache
from typing import TypeVar

from openai import OpenAI, OpenAIError
from pydantic import BaseModel, ValidationError

from app.config import settings
from app.utils.ai_cache import (
    cache_completion,
    get_cached_completion,
    make_cache_key,
)

ResponseT = TypeVar("ResponseT", bound=BaseModel)


class AIConfigurationError(RuntimeError):
    pass


class AIResponseError(RuntimeError):
    pass


class AIProviderError(RuntimeError):
    pass


@lru_cache(maxsize=1)
def _get_client(api_key: str) -> OpenAI:
    return OpenAI(api_key=api_key, timeout=30.0, max_retries=2)


def _parse_response(content: str, response_model: type[ResponseT]) -> ResponseT:
    try:
        return response_model.model_validate_json(content)
    except ValidationError:
        raise AIResponseError(
            "The AI provider returned data that did not match the expected schema."
        ) from None


def generate_structured_response(
    *,
    feature: str,
    system_prompt: str,
    payload: dict[str, object],
    response_model: type[ResponseT],
) -> ResponseT:
    api_key = settings.AI_API_KEY
    if not api_key:
        raise AIConfigurationError("AI_API_KEY is not configured.")

    model = settings.OPENAI_MODEL
    user_content = json.dumps(payload, ensure_ascii=False, sort_keys=True)
    key = make_cache_key(feature, model, system_prompt, user_content)
    cached_content = get_cached_completion(key)
    if cached_content is not None:
        return _parse_response(cached_content, response_model)

    try:
        completion = _get_client(api_key).chat.completions.create(
            model=model,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_content},
            ],
            response_format={"type": "json_object"},
        )
    except OpenAIError:
        raise AIProviderError("AI provider request failed.") from None
    if not completion.choices or completion.choices[0].message.content is None:
        raise AIResponseError("The AI provider returned an empty response.")

    content = completion.choices[0].message.content
    result = _parse_response(content, response_model)
    cache_completion(key, content)
    return result
