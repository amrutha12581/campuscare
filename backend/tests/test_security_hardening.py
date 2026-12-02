"""Request controls and security-header regression tests."""
from fastapi import FastAPI, Request
from fastapi.testclient import TestClient

from app.core.middleware import RequestSizeLimitMiddleware, SecurityHeadersMiddleware
from app.services.rate_limit import allow_request, clear_rate_limits


def test_limiter_enforces_sliding_window_and_expires_old_events():
    clear_rate_limits()
    assert allow_request("unit-test", 2, 60, now=100)
    assert allow_request("unit-test", 2, 60, now=110)
    assert not allow_request("unit-test", 2, 60, now=120)
    assert allow_request("unit-test", 2, 60, now=161)
    clear_rate_limits()


def test_request_size_limit_and_security_headers():
    app = FastAPI()
    app.add_middleware(RequestSizeLimitMiddleware, max_bytes=8)
    app.add_middleware(SecurityHeadersMiddleware)

    @app.post("/body")
    async def body(request: Request):
        return {"size": len(await request.body())}

    client = TestClient(app)
    accepted = client.post("/body", content=b"12345678")
    rejected = client.post("/body", content=b"123456789")
    assert accepted.status_code == 200
    assert rejected.status_code == 413
    assert rejected.json() == {"detail": "Request body exceeds the configured size limit."}
    assert accepted.headers["x-content-type-options"] == "nosniff"
    assert accepted.headers["x-frame-options"] == "DENY"
    assert accepted.headers["referrer-policy"] == "strict-origin-when-cross-origin"
