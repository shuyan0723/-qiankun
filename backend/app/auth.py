import base64
import hashlib
import hmac
import json
import os
import time

from fastapi import Header, HTTPException
from pydantic import BaseModel

AUTH_SECRET = os.getenv("AUTH_SECRET", "qiankun-demo-secret")
TOKEN_TTL_SECONDS = 24 * 60 * 60
DEMO_USERNAME = "admin"
DEMO_PASSWORD = "123456"


class AuthUser(BaseModel):
    id: str
    name: str
    roles: list[str]


def issue_token(username: str) -> str:
    payload = json.dumps(
        {"sub": username, "exp": int(time.time()) + TOKEN_TTL_SECONDS},
        separators=(",", ":"),
    ).encode()
    body = base64.urlsafe_b64encode(payload).decode().rstrip("=")
    signature = hmac.new(
        AUTH_SECRET.encode(), body.encode(), hashlib.sha256
    ).hexdigest()
    return f"{body}.{signature}"


def _decode_token(token: str) -> str | None:
    try:
        body, signature = token.split(".", 1)
        expected = hmac.new(
            AUTH_SECRET.encode(), body.encode(), hashlib.sha256
        ).hexdigest()
        if not hmac.compare_digest(signature, expected):
            return None
        payload = json.loads(
            base64.urlsafe_b64decode(body + "=" * (-len(body) % 4))
        )
        if int(payload.get("exp", 0)) < time.time():
            return None
        username = payload.get("sub")
        return username if isinstance(username, str) else None
    except Exception:
        return None


def require_auth(authorization: str | None = Header(default=None)) -> AuthUser:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="请先登录")

    username = _decode_token(authorization.split(" ", 1)[1].strip())
    if username is None:
        raise HTTPException(status_code=401, detail="登录已失效，请重新登录")

    return AuthUser(id="U-1001", name="王小明", roles=["管理员", "运营"])
