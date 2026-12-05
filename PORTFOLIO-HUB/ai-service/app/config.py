import os
from dataclasses import dataclass
from pathlib import Path
from urllib.parse import urlsplit

from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent.parent / ".env")


def _load_port() -> int:
    try:
        port = int(os.getenv("PORT", "8000"))
    except ValueError as exc:
        raise ValueError("PORT must be a valid TCP port") from exc
    if not 1 <= port <= 65535:
        raise ValueError("PORT must be a valid TCP port")
    return port


def _load_allowed_origins() -> tuple[str, ...]:
    raw_origins = os.getenv("ALLOWED_ORIGINS", "http://localhost:5000")
    origins = tuple(origin.strip().rstrip("/") for origin in raw_origins.split(",") if origin.strip())
    if not origins:
        raise ValueError("ALLOWED_ORIGINS must contain at least one origin")

    for origin in origins:
        parsed = urlsplit(origin)
        if (
            parsed.scheme not in {"http", "https"}
            or not parsed.hostname
            or parsed.username
            or parsed.password
            or parsed.path
            or parsed.query
            or parsed.fragment
        ):
            raise ValueError("ALLOWED_ORIGINS must contain comma-separated http(s) origins")
        try:
            parsed.port
        except ValueError as exc:
            raise ValueError("ALLOWED_ORIGINS contains an invalid port") from exc

    return origins


@dataclass(frozen=True)
class Settings:
    PORT: int
    AI_API_KEY: str
    OPENAI_MODEL: str
    SERVICE_KEY: str
    ALLOWED_ORIGINS: tuple[str, ...]


def load_settings() -> Settings:
    service_key = os.getenv("SERVICE_KEY", "")
    if len(service_key) < 32:
        raise ValueError("SERVICE_KEY must be configured with at least 32 characters")

    return Settings(
        PORT=_load_port(),
        AI_API_KEY=os.getenv("AI_API_KEY", "").strip(),
        OPENAI_MODEL=os.getenv("OPENAI_MODEL", "gpt-4o-mini").strip(),
        SERVICE_KEY=service_key,
        ALLOWED_ORIGINS=_load_allowed_origins(),
    )


settings = load_settings()
