import hmac

from fastapi import Request
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint
from starlette.responses import Response
from starlette.types import ASGIApp


class ServiceKeyMiddleware(BaseHTTPMiddleware):
    def __init__(self, app: ASGIApp, service_key: str) -> None:
        super().__init__(app)
        self.service_key = service_key

    async def dispatch(
        self, request: Request, call_next: RequestResponseEndpoint
    ) -> Response:
        if request.method == "OPTIONS" or request.url.path == "/health":
            return await call_next(request)

        if request.url.path == "/api" or request.url.path.startswith("/api/"):
            provided_key = request.headers.get("x-service-key", "")
            if not hmac.compare_digest(
                provided_key.encode("utf-8"), self.service_key.encode("utf-8")
            ):
                return JSONResponse(
                    status_code=401,
                    content={
                        "success": False,
                        "data": None,
                        "error": "Unauthorized.",
                    },
                )

        return await call_next(request)
