from app.prompts.loader import load_prompt
from app.schemas.features import ChatRequest, ChatResponse
from app.services.openai_client import generate_structured_response


def generate_chat_response(request: ChatRequest) -> ChatResponse:
    return generate_structured_response(
        feature="chat",
        system_prompt=load_prompt("chat.txt"),
        payload=request.model_dump(mode="json"),
        response_model=ChatResponse,
    )
