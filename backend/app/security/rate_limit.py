from collections import defaultdict, deque
import threading
import time

from flask import current_app, request

from app.errors.exceptions import RateLimitError


class SlidingWindowRateLimiter:
    """Thread-safe in-memory sliding-window rate limiter keyed by client IP and route."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._buckets: dict[str, deque[float]] = defaultdict(deque)

    def check(self, key: str, max_requests: int, window_seconds: int) -> None:
        now = time.monotonic()
        cutoff = now - window_seconds
        with self._lock:
            bucket = self._buckets[key]
            while bucket and bucket[0] <= cutoff:
                bucket.popleft()
            if len(bucket) >= max_requests:
                raise RateLimitError("Too many authentication attempts. Please wait and try again.")
            bucket.append(now)

    def reset(self) -> None:
        with self._lock:
            self._buckets.clear()


rate_limiter = SlidingWindowRateLimiter()


def enforce_auth_rate_limit(action: str) -> None:
    max_requests = int(current_app.config.get("AUTH_RATE_LIMIT_MAX", 15))
    window_seconds = int(current_app.config.get("AUTH_RATE_LIMIT_WINDOW_SECONDS", 60))
    forwarded_for = request.headers.get("X-Forwarded-For", "").split(",")[0].strip()
    client_ip = forwarded_for or (request.remote_addr or "unknown")
    rate_limiter.check(f"{action}:{client_ip}", max_requests, window_seconds)
