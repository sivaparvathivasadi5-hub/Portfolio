from app.prompts.loader import load_prompt
from app.schemas.features import TranslateRequest, TranslateResponse
from app.services.openai_client import generate_structured_response


def translate_text(request: TranslateRequest) -> TranslateResponse:
    return generate_structured_response(
        feature="translate",
        system_prompt=load_prompt("translation.txt"),
        payload=request.model_dump(mode="json", exclude_none=True),
        response_model=TranslateResponse,
    )
