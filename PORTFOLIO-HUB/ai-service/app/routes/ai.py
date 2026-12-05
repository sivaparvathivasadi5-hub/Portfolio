from fastapi import APIRouter

from app.schemas.features import (
    AnalyzeResumeRequest,
    AnalyzeResumeResponse,
    ChatRequest,
    ChatResponse,
    SummarizeRequest,
    SummarizeResponse,
    TranslateRequest,
    TranslateResponse,
)
from app.schemas.responses import ApiResponse
from app.services.chat_service import generate_chat_response
from app.services.resume_service import analyze_resume
from app.services.summarize_service import summarize_text
from app.services.translation_service import translate_text

router = APIRouter(tags=["AI features"])


@router.post("/chat", response_model=ApiResponse[ChatResponse])
def chat(request: ChatRequest) -> ApiResponse[ChatResponse]:
    return ApiResponse[ChatResponse](
        success=True,
        data=generate_chat_response(request),
        error=None,
    )


@router.post("/summarize", response_model=ApiResponse[SummarizeResponse])
def summarize(request: SummarizeRequest) -> ApiResponse[SummarizeResponse]:
    return ApiResponse[SummarizeResponse](
        success=True,
        data=summarize_text(request),
        error=None,
    )


@router.post(
    "/analyze-resume",
    response_model=ApiResponse[AnalyzeResumeResponse],
)
def resume_analysis(
    request: AnalyzeResumeRequest,
) -> ApiResponse[AnalyzeResumeResponse]:
    return ApiResponse[AnalyzeResumeResponse](
        success=True,
        data=analyze_resume(request),
        error=None,
    )


@router.post("/translate", response_model=ApiResponse[TranslateResponse])
def translate(request: TranslateRequest) -> ApiResponse[TranslateResponse]:
    return ApiResponse[TranslateResponse](
        success=True,
        data=translate_text(request),
        error=None,
    )
