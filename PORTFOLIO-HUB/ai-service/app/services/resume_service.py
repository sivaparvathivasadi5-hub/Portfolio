from app.prompts.loader import load_prompt
from app.schemas.features import AnalyzeResumeRequest, AnalyzeResumeResponse
from app.services.openai_client import generate_structured_response


def analyze_resume(request: AnalyzeResumeRequest) -> AnalyzeResumeResponse:
    return generate_structured_response(
        feature="analyze_resume",
        system_prompt=load_prompt("resume_analysis.txt"),
        payload=request.model_dump(mode="json"),
        response_model=AnalyzeResumeResponse,
    )
