from app.prompts.loader import load_prompt
from app.schemas.features import SummarizeRequest, SummarizeResponse
from app.services.openai_client import generate_structured_response


def summarize_text(request: SummarizeRequest) -> SummarizeResponse:
    return generate_structured_response(
        feature="summarize",
        system_prompt=load_prompt("summarize.txt"),
        payload=request.model_dump(mode="json"),
        response_model=SummarizeResponse,
    )
