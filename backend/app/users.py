from typing import Literal

import psycopg
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from .audit import log_audit
from .auth import AuthUser, require_admin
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
    active: bool


class CreateUserPayload(BaseModel):
    username: str
    name: str
    password: str
    role: Role


class UpdateRolePayload(BaseModel):
    role: Role


class ResetPasswordPayload(BaseModel):
    password: str


class UpdateNamePayload(BaseModel):
    name: str


class UpdateActivePayload(BaseModel):
    active: bool


def _to_user(row: dict) -> UserInfo:
    return UserInfo(
        id=row["id"],
        username=row["username"],
        name=row["name"],
        role=row["role"],
        active=row["active"],
    )


def _get_user_row(conn, user_id: int) -> dict | None:
    return conn.execute(
        """
        SELECT id, username, name, role, active
        FROM users
        WHERE id = %s
        """,
        (user_id,),
    ).fetchone()


def _ensure_admin_remains(
    conn,
    current: dict,
    *,
    next_role: str | None = None,
    next_active: bool | None = None,
    deleting: bool = False,
) -> None:
    # 角色变更、禁用或删除前统一检查：如果目标是当前唯一一个启用的管理员，
    # 直接拒绝，避免系统里没有任何管理员可继续管理用户。
    if current["role"] != "admin" or not current["active"]:
        return
    if deleting:
        remains = False
    else:
        role = next_role if next_role is not None else current["role"]
        active = next_active if next_active is not None else current["active"]
        remains = role == "admin" and active
    if remains:
        return
    count = conn.execute(
        """
        SELECT COUNT(*) AS count
        FROM users
        WHERE role = 'admin' AND active = TRUE
        """
    ).fetchone()["count"]
    if count <= 1:
        raise HTTPException(status_code=400, detail="至少保留一个启用的管理员")


@router.get("", response_model=list[UserInfo])
def list_users() -> list[UserInfo]:
    with get_connection() as conn:
        rows = conn.execute(
            "SELECT id, username, name, role, active FROM users ORDER BY id"
        ).fetchall()
    return [_to_user(row) for row in rows]


@router.post("", response_model=UserInfo)
def create_user(
    payload: CreateUserPayload, actor: AuthUser = Depends(require_admin)
) -> UserInfo:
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
                RETURNING id, username, name, role, active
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
    log_audit(actor.username, "create_user", username, {"role": payload.role})
    return _to_user(row)


@router.patch("/{user_id}/role", response_model=UserInfo)
def update_role(
    user_id: int,
    payload: UpdateRolePayload,
    actor: AuthUser = Depends(require_admin),
) -> UserInfo:
    with get_connection() as conn:
        current = _get_user_row(conn, user_id)
        if current is None:
            raise HTTPException(status_code=404, detail="用户不存在")
        _ensure_admin_remains(conn, current, next_role=payload.role)
        row = conn.execute(
            """
            UPDATE users SET role = %s
            WHERE id = %s
            RETURNING id, username, name, role, active
            """,
            (payload.role, user_id),
        ).fetchone()
    log_audit(
        actor.username,
        "update_role",
        current["username"],
        {"from": current["role"], "to": payload.role},
    )
    return _to_user(row)


@router.patch("/{user_id}/password", response_model=UserInfo)
def reset_password(
    user_id: int,
    payload: ResetPasswordPayload,
    actor: AuthUser = Depends(require_admin),
) -> UserInfo:
    if len(payload.password) < 6:
        raise HTTPException(status_code=400, detail="密码至少 6 位")
    with get_connection() as conn:
        row = conn.execute(
            """
            UPDATE users SET password_hash = %s
            WHERE id = %s
            RETURNING id, username, name, role, active
            """,
            (hash_password(payload.password), user_id),
        ).fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail="用户不存在")
    log_audit(actor.username, "reset_password", row["username"])
    return _to_user(row)


@router.patch("/{user_id}/name", response_model=UserInfo)
def update_name(
    user_id: int,
    payload: UpdateNamePayload,
    actor: AuthUser = Depends(require_admin),
) -> UserInfo:
    name = payload.name.strip()
    if not name:
        raise HTTPException(status_code=400, detail="姓名不能为空")
    with get_connection() as conn:
        row = conn.execute(
            """
            UPDATE users SET name = %s
            WHERE id = %s
            RETURNING id, username, name, role, active
            """,
            (name, user_id),
        ).fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail="用户不存在")
    log_audit(actor.username, "update_name", row["username"], {"name": name})
    return _to_user(row)


@router.patch("/{user_id}/active", response_model=UserInfo)
def update_active(
    user_id: int,
    payload: UpdateActivePayload,
    actor: AuthUser = Depends(require_admin),
) -> UserInfo:
    with get_connection() as conn:
        current = _get_user_row(conn, user_id)
        if current is None:
            raise HTTPException(status_code=404, detail="用户不存在")
        _ensure_admin_remains(conn, current, next_active=payload.active)
        row = conn.execute(
            """
            UPDATE users SET active = %s
            WHERE id = %s
            RETURNING id, username, name, role, active
            """,
            (payload.active, user_id),
        ).fetchone()
    log_audit(
        actor.username,
        "update_active",
        current["username"],
        {"active": payload.active},
    )
    return _to_user(row)


@router.delete("/{user_id}")
def delete_user(
    user_id: int, actor: AuthUser = Depends(require_admin)
) -> dict[str, int]:
    with get_connection() as conn:
        current = _get_user_row(conn, user_id)
        if current is None:
            raise HTTPException(status_code=404, detail="用户不存在")
        _ensure_admin_remains(conn, current, deleting=True)
        conn.execute("DELETE FROM users WHERE id = %s", (user_id,))
    log_audit(actor.username, "delete_user", current["username"])
    return {"deleted": 1}
