import threading
import time
from collections import OrderedDict

from fastapi import Request
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint
from starlette.responses import Response
from starlette.types import ASGIApp

RATE_LIMIT_REQUESTS = 60
RATE_LIMIT_WINDOW_SECONDS = 60
MAX_TRACKED_CLIENTS = 4096


class RateLimitMiddleware(BaseHTTPMiddleware):
    def __init__(self, app: ASGIApp) -> None:
        super().__init__(app)
        self._requests: OrderedDict[str, tuple[float, int]] = OrderedDict()
        self._lock = threading.Lock()

    async def dispatch(
        self, request: Request, call_next: RequestResponseEndpoint
    ) -> Response:
        path = request.url.path
        if (
            request.method == "OPTIONS"
            or path == "/health"
            or not (path == "/api" or path.startswith("/api/"))
        ):
            return await call_next(request)

        client_host = request.client.host if request.client else "unknown"
        now = time.monotonic()
        retry_after = 0

        with self._lock:
            for host, (window_started, _) in list(self._requests.items()):
                if now - window_started >= RATE_LIMIT_WINDOW_SECONDS:
                    del self._requests[host]

            window_started, request_count = self._requests.get(
                client_host, (now, 0)
            )
            if now - window_started >= RATE_LIMIT_WINDOW_SECONDS:
                window_started, request_count = now, 0

            if request_count >= RATE_LIMIT_REQUESTS:
                retry_after = max(
                    1,
                    int(RATE_LIMIT_WINDOW_SECONDS - (now - window_started)),
                )
            else:
                self._requests[client_host] = (window_started, request_count + 1)
                self._requests.move_to_end(client_host)
                while len(self._requests) > MAX_TRACKED_CLIENTS:
                    self._requests.popitem(last=False)

        if retry_after:
            return JSONResponse(
                status_code=429,
                headers={"Retry-After": str(retry_after)},
                content={
                    "success": False,
                    "data": None,
                    "error": "Too many requests. Please retry later.",
                },
            )

        return await call_next(request)

    def clear(self) -> None:
        with self._lock:
            self._requests.clear()
