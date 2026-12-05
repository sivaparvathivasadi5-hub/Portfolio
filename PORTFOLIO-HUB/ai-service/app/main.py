import logging
import time

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from starlette.middleware.base import RequestResponseEndpoint
from starlette.responses import Response

from app.config import settings
from app.exception_handlers import register_exception_handlers
from app.middleware.rate_limit import RateLimitMiddleware
from app.middleware.service_key import ServiceKeyMiddleware
from app.routes.ai import router as ai_router
from app.utils.logging_config import configure_logging

configure_logging()
logger = logging.getLogger("ai_service")

app = FastAPI(title="Portfolio Hub AI Service", version="0.1.0")
register_exception_handlers(app)
app.add_middleware(RateLimitMiddleware)
app.add_middleware(ServiceKeyMiddleware, service_key=settings.SERVICE_KEY)
app.add_middleware(
    CORSMiddleware,
    allow_origins=list(settings.ALLOWED_ORIGINS),
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "x-service-key"],
)
app.include_router(ai_router, prefix="/api/v1")


@app.middleware("http")
async def log_request(
    request: Request, call_next: RequestResponseEndpoint
) -> Response:
    started_at = time.perf_counter()
    try:
        response = await call_next(request)
    except Exception:
        logger.error("Request failed: %s %s", request.method, request.url.path)
        raise

    elapsed_ms = (time.perf_counter() - started_at) * 1000
    logger.info(
        "%s %s returned %d in %.2f ms",
        request.method,
        request.url.path,
        response.status_code,
        elapsed_ms,
    )
    return response


@app.get("/")
def read_root() -> dict[str, str]:
    return {"message": "AI service is running."}


@app.get("/health")
def read_health() -> dict[str, str]:
    return {"status": "ok"}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("app.main:app", host="127.0.0.1", port=settings.PORT, reload=True)
