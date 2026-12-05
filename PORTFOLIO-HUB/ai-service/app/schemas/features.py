from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, field_validator


class StructuredOutput(BaseModel):
    model_config = ConfigDict(extra="forbid")


NonEmptyText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]
Language = Literal["English", "Telugu", "Hindi"]


class ChatHistoryMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=4000)
    ]


class ChatRequest(BaseModel):
    message: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=8000)
    ]
    history: list[ChatHistoryMessage] = Field(default_factory=list, max_length=20)


class ChatResponse(StructuredOutput):
    reply: str


class SummarizeRequest(BaseModel):
    text: Annotated[NonEmptyText, StringConstraints(max_length=30000)]


class SummarizeResponse(StructuredOutput):
    summary: str


class AnalyzeResumeRequest(BaseModel):
    resume_text: Annotated[NonEmptyText, StringConstraints(max_length=50000)]


class AnalyzeResumeResponse(StructuredOutput):
    summary: str
    skills: list[str]
    strengths: list[str]
    improvement_suggestions: list[str]


class TranslateRequest(BaseModel):
    text: Annotated[NonEmptyText, StringConstraints(max_length=20000)]
    target_language: Language
    source_language: Language | None = None

    @field_validator("target_language", "source_language", mode="before")
    @classmethod
    def normalize_language(cls, value: str | None) -> str | None:
        if value is None:
            return None

        normalized_languages = {
            "english": "English",
            "telugu": "Telugu",
            "hindi": "Hindi",
        }
        if isinstance(value, str):
            return normalized_languages.get(value.strip().casefold(), value)
        return value


class TranslateResponse(StructuredOutput):
    translated_text: str
    target_language: str
