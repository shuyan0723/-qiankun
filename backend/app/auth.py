import base64
import hashlib
import hmac
import json
import os
import time

from fastapi import Depends, Header, HTTPException
from pydantic import BaseModel

from .db import get_connection
from .security import verify_password

AUTH_SECRET = os.getenv("AUTH_SECRET", "qiankun-demo-secret")
ACCESS_TOKEN_TTL_SECONDS = 60 * 60
REFRESH_TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60


class AuthUser(BaseModel):
    id: str
    username: str
    name: str
    roles: list[str]


def _create_token(username: str, token_type: str, ttl_seconds: int) -> str:
    # 无状态 token：payload 只存用户名、过期时间和类型，用 HMAC-SHA256 签名；
    # access 与 refresh 用 typ 区分，受保护接口不会接受 refresh token。
    payload = json.dumps(
        {
            "sub": username,
            "exp": int(time.time()) + ttl_seconds,
            "typ": token_type,
        },
        separators=(",", ":"),
    ).encode()
    body = base64.urlsafe_b64encode(payload).decode().rstrip("=")
    signature = hmac.new(
        AUTH_SECRET.encode(), body.encode(), hashlib.sha256
    ).hexdigest()
    return f"{body}.{signature}"


def issue_token(username: str) -> str:
    return _create_token(username, "access", ACCESS_TOKEN_TTL_SECONDS)


def issue_refresh_token(username: str) -> str:
    return _create_token(username, "refresh", REFRESH_TOKEN_TTL_SECONDS)


def _decode_token(token: str, expected_type: str) -> str | None:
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
        if payload.get("typ") != expected_type:
            return None
        username = payload.get("sub")
        return username if isinstance(username, str) else None
    except Exception:
        return None


def _to_auth_user(row: dict) -> AuthUser:
    roles = ["管理员", "运营"] if row["role"] == "admin" else ["只读"]
    return AuthUser(
        id=f"U-{row['id']:04d}",
        username=row["username"],
        name=row["name"],
        roles=roles,
    )


def _find_user(username: str) -> dict | None:
    with get_connection() as conn:
        row = conn.execute(
            """
            SELECT id, username, password_hash, name, role, active
            FROM users
            WHERE username = %s
            """,
            (username,),
        ).fetchone()
    return row


def authenticate(username: str, password: str) -> AuthUser | None:
    row = _find_user(username)
    if (
        row is None
        or not row["active"]
        or not verify_password(password, row["password_hash"])
    ):
        return None
    return _to_auth_user(row)


def require_auth(authorization: str | None = Header(default=None)) -> AuthUser:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="请先登录")

    username = _decode_token(
        authorization.split(" ", 1)[1].strip(), "access"
    )
    if username is None:
        raise HTTPException(status_code=401, detail="登录已失效，请重新登录")

    # 即使签名有效也重新查一次数据库，这样禁用/删除用户后旧 token 立即失效。
    row = _find_user(username)
    if row is None:
        raise HTTPException(status_code=401, detail="用户不存在，请重新登录")
    if not row["active"]:
        raise HTTPException(status_code=401, detail="账号已被禁用，请联系管理员")
    return _to_auth_user(row)


def require_admin(user: AuthUser = Depends(require_auth)) -> AuthUser:
    if "管理员" not in user.roles:
        raise HTTPException(
            status_code=403, detail="只读账号没有执行此操作的权限"
        )
    return user


def refresh_tokens(
    refresh_token: str,
) -> tuple[str, str, AuthUser] | None:
    username = _decode_token(refresh_token, "refresh")
    if username is None:
        return None
    row = _find_user(username)
    if row is None or not row["active"]:
        return None
    return (
        issue_token(username),
        issue_refresh_token(username),
        _to_auth_user(row),
    )
