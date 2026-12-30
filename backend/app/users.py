from typing import Literal

import psycopg
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from .auth import require_admin
from .db import get_connection
from .security import hash_password

router = APIRouter(
    prefix="/api/users",
    tags=["users"],
    dependencies=[Depends(require_admin)],
)

Role = Literal["admin", "readonly"]


class UserInfo(BaseModel):
    id: int
    username: str
    name: str
    role: Role


class CreateUserPayload(BaseModel):
    username: str
    name: str
    password: str
    role: Role


class UpdateRolePayload(BaseModel):
    role: Role


class ResetPasswordPayload(BaseModel):
    password: str


def _to_user(row: dict) -> UserInfo:
    return UserInfo(
        id=row["id"],
        username=row["username"],
        name=row["name"],
        role=row["role"],
    )


@router.get("", response_model=list[UserInfo])
def list_users() -> list[UserInfo]:
    with get_connection() as conn:
        rows = conn.execute(
            "SELECT id, username, name, role FROM users ORDER BY id"
        ).fetchall()
    return [_to_user(row) for row in rows]


@router.post("", response_model=UserInfo)
def create_user(payload: CreateUserPayload) -> UserInfo:
    username = payload.username.strip()
    name = payload.name.strip()
    if not username or not name:
        raise HTTPException(status_code=400, detail="用户名和姓名不能为空")
    if len(payload.password) < 6:
        raise HTTPException(status_code=400, detail="密码至少 6 位")

    try:
        with get_connection() as conn:
            row = conn.execute(
                """
                INSERT INTO users (username, password_hash, name, role)
                VALUES (%s, %s, %s, %s)
                RETURNING id, username, name, role
                """,
                (
                    username,
                    hash_password(payload.password),
                    name,
                    payload.role,
                ),
            ).fetchone()
    except psycopg.errors.UniqueViolation as error:
        raise HTTPException(status_code=400, detail="用户名已存在") from error
    return _to_user(row)


@router.patch("/{user_id}/role", response_model=UserInfo)
def update_role(user_id: int, payload: UpdateRolePayload) -> UserInfo:
    with get_connection() as conn:
        row = conn.execute(
            """
            UPDATE users SET role = %s
            WHERE id = %s
            RETURNING id, username, name, role
            """,
            (payload.role, user_id),
        ).fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail="用户不存在")
    return _to_user(row)


@router.patch("/{user_id}/password", response_model=UserInfo)
def reset_password(
    user_id: int, payload: ResetPasswordPayload
) -> UserInfo:
    if len(payload.password) < 6:
        raise HTTPException(status_code=400, detail="密码至少 6 位")
    with get_connection() as conn:
        row = conn.execute(
            """
            UPDATE users SET password_hash = %s
            WHERE id = %s
            RETURNING id, username, name, role
            """,
            (hash_password(payload.password), user_id),
        ).fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail="用户不存在")
    return _to_user(row)
