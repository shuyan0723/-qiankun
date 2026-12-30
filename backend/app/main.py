import os
from typing import Literal

from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from .db import get_connection, init_db
from .db_admin import router as db_admin_router
from .users import router as users_router
from .auth import (
    AuthUser,
    authenticate,
    issue_refresh_token,
    issue_token,
    refresh_tokens,
    require_auth,
)
from .audit import log_audit, router as audit_router

OrderStatus = Literal["待发货", "已完成", "已取消"]


class Order(BaseModel):
    id: str
    customer: str
    product: str
    amount: float
    status: OrderStatus
    createdAt: str


class LoginRequest(BaseModel):
    username: str
    password: str


class LoginResponse(BaseModel):
    token: str
    refreshToken: str
    user: AuthUser


class RefreshRequest(BaseModel):
    refreshToken: str


class RefreshResponse(BaseModel):
    token: str
    refreshToken: str
    user: AuthUser


init_db()

app = FastAPI(title="Qiankun Demo API", version="0.3.0")

default_origins = [
    "http://localhost:7099",
    "http://localhost:7101",
    "http://localhost:7102",
    "http://127.0.0.1:7099",
    "http://127.0.0.1:7101",
    "http://127.0.0.1:7102",
]
cors_origins = [
    origin.strip()
    for origin in os.getenv("CORS_ORIGINS", ",".join(default_origins)).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

app.include_router(db_admin_router, dependencies=[Depends(require_auth)])
app.include_router(users_router)
app.include_router(audit_router)


def _to_order(row: dict) -> Order:
    return Order(
        id=row["id"],
        customer=row["customer"],
        product=row["product"],
        amount=float(row["amount"]),
        status=row["status"],
        createdAt=row["created_at"].strftime("%Y-%m-%d %H:%M"),
    )


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/api/auth/login", response_model=LoginResponse)
def login(payload: LoginRequest) -> LoginResponse:
    username = payload.username.strip()
    user = authenticate(username, payload.password)
    if user is None:
        log_audit(username, "login_failed")
        raise HTTPException(status_code=401, detail="用户名或密码不正确")

    log_audit(username, "login_success")
    return LoginResponse(
        token=issue_token(username),
        refreshToken=issue_refresh_token(username),
        user=user,
    )


@app.post("/api/auth/refresh", response_model=RefreshResponse)
def refresh(payload: RefreshRequest) -> RefreshResponse:
    tokens = refresh_tokens(payload.refreshToken)
    if tokens is None:
        raise HTTPException(status_code=401, detail="刷新凭证已失效，请重新登录")
    token, refresh_token, user = tokens
    return RefreshResponse(
        token=token,
        refreshToken=refresh_token,
        user=user,
    )


@app.get("/api/auth/me", response_model=AuthUser)
def me(user: AuthUser = Depends(require_auth)) -> AuthUser:
    return user


@app.get("/api/orders", response_model=list[Order])
def list_orders(_user: AuthUser = Depends(require_auth)) -> list[Order]:
    with get_connection() as conn:
        rows = conn.execute(
            """
            SELECT id, customer, product, amount, status, created_at
            FROM orders
            ORDER BY id
            """
        ).fetchall()
    return [_to_order(row) for row in rows]


@app.get("/api/orders/{order_id}", response_model=Order)
def get_order(
    order_id: str, _user: AuthUser = Depends(require_auth)
) -> Order:
    with get_connection() as conn:
        row = conn.execute(
            """
            SELECT id, customer, product, amount, status, created_at
            FROM orders
            WHERE id = %s
            """,
            (order_id,),
        ).fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail="订单不存在")
    return _to_order(row)
