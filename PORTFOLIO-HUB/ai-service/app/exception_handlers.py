import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.services.openai_client import (
    AIConfigurationError,
    AIProviderError,
    AIResponseError,
)

logger = logging.getLogger("ai_service")


def _error_response(status_code: int, message: str) -> JSONResponse:
    return JSONResponse(
        status_code=status_code,
        content={"success": False, "data": None, "error": message},
    )


def register_exception_handlers(app: FastAPI) -> None:
    @app.exception_handler(RequestValidationError)
    async def validation_error_handler(
        request: Request, exc: RequestValidationError
    ) -> JSONResponse:
        return _error_response(422, "Invalid request.")

    @app.exception_handler(AIConfigurationError)
    async def ai_configuration_error_handler(
        request: Request, exc: AIConfigurationError
    ) -> JSONResponse:
        logger.error("AI provider configuration is missing.")
        return _error_response(503, "AI service is not configured.")

    @app.exception_handler(AIProviderError)
    async def ai_provider_error_handler(
        request: Request, exc: AIProviderError
    ) -> JSONResponse:
        logger.warning("AI provider request failed.")
        return _error_response(503, "AI provider is temporarily unavailable.")

    @app.exception_handler(AIResponseError)
    async def ai_response_error_handler(
        request: Request, exc: AIResponseError
    ) -> JSONResponse:
        logger.warning("AI provider returned an invalid response.")
        return _error_response(502, "AI provider returned an invalid response.")

    @app.exception_handler(StarletteHTTPException)
    async def http_error_handler(
        request: Request, exc: StarletteHTTPException
    ) -> JSONResponse:
        messages = {
            401: "Unauthorized.",
            404: "Not found.",
            405: "Method not allowed.",
            429: "Too many requests. Please retry later.",
        }
        message = messages.get(exc.status_code, "Request could not be completed.")
        return _error_response(exc.status_code, message)

    @app.exception_handler(Exception)
    async def unexpected_error_handler(
        request: Request, exc: Exception
    ) -> JSONResponse:
        logger.error(
            "Unhandled request error: %s %s",
            request.method,
            request.url.path,
        )
        return _error_response(500, "Internal server error.")
