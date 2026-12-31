import json

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel

from .auth import require_admin
from .db import get_connection

router = APIRouter(
    prefix="/api/audit-logs",
    tags=["audit"],
    dependencies=[Depends(require_admin)],
)


class AuditLog(BaseModel):
    id: int
    actor: str
    action: str
    target: str
    detail: str | None
    createdAt: str


def log_audit(
    actor: str, action: str, target: str = "", detail: object = None
) -> None:
    # detail 允许传对象，落库前转成 JSON 字符串；日志只追加不修改，
    # 方便 E2E 或管理页按 id 倒序查看最近操作。
    with get_connection() as conn:
        conn.execute(
            """
            INSERT INTO audit_logs (actor, action, target, detail)
            VALUES (%s, %s, %s, %s)
            """,
            (
                actor,
                action,
                target,
                json.dumps(detail, ensure_ascii=False) if detail is not None else None,
            ),
        )


@router.get("", response_model=list[AuditLog])
def list_audit_logs(
    limit: int = Query(default=50, ge=1, le=200),
) -> list[AuditLog]:
    with get_connection() as conn:
        rows = conn.execute(
            """
            SELECT id, actor, action, target, detail, created_at
            FROM audit_logs
            ORDER BY id DESC
            LIMIT %s
            """,
            (limit,),
        ).fetchall()
    return [
        AuditLog(
            id=row["id"],
            actor=row["actor"],
            action=row["action"],
            target=row["target"],
            detail=row["detail"],
            createdAt=row["created_at"].strftime("%Y-%m-%d %H:%M:%S"),
        )
        for row in rows
    ]
