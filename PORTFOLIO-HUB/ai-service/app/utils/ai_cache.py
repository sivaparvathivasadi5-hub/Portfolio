import hashlib
import json
import threading
import time
from collections import OrderedDict

CACHE_MAX_ENTRIES = 128
CACHE_TTL_SECONDS = 300

_cache: OrderedDict[str, tuple[float, str]] = OrderedDict()
_cache_lock = threading.Lock()


def make_cache_key(
    feature: str,
    model: str,
    system_prompt: str,
    user_payload: str,
) -> str:
    cache_input = json.dumps(
        [feature, model, system_prompt, user_payload],
        ensure_ascii=False,
        separators=(",", ":"),
    )
    return hashlib.sha256(cache_input.encode("utf-8")).hexdigest()


def get_cached_completion(cache_key: str) -> str | None:
    with _cache_lock:
        entry = _cache.get(cache_key)
        if entry is None:
            return None

        expires_at, content = entry
        if expires_at <= time.monotonic():
            del _cache[cache_key]
            return None

        _cache.move_to_end(cache_key)
        return content


def cache_completion(cache_key: str, content: str) -> None:
    with _cache_lock:
        _cache[cache_key] = (time.monotonic() + CACHE_TTL_SECONDS, content)
        _cache.move_to_end(cache_key)
        while len(_cache) > CACHE_MAX_ENTRIES:
            _cache.popitem(last=False)


def clear_ai_cache() -> None:
    with _cache_lock:
        _cache.clear()
