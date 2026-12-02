"""Small in-process sliding-window request limiter for sensitive operations."""
from __future__ import annotations

from collections import defaultdict, deque
from threading import Lock
from time import monotonic

_events: dict[str, deque[float]] = defaultdict(deque)
_lock = Lock()


def allow_request(key: str, limit: int, window_seconds: int, *, now: float | None = None) -> bool:
    """Return whether this key remains under its rolling request limit."""
    if limit < 1 or window_seconds < 1:
        return False
    current = monotonic() if now is None else now
    with _lock:
        bucket = _events[key]
        cutoff = current - window_seconds
        while bucket and bucket[0] <= cutoff:
            bucket.popleft()
        if len(bucket) >= limit:
            return False
        bucket.append(current)
        return True


def clear_rate_limits() -> None:
    """Clear limiter state for isolated tests and controlled maintenance."""
    with _lock:
        _events.clear()
