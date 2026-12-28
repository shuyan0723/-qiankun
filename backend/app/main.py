import os
from typing import Literal

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

OrderStatus = Literal["待发货", "已完成", "已取消"]


class Order(BaseModel):
    id: str
    customer: str
    product: str
    amount: float
    status: OrderStatus
    createdAt: str


# 先用内存数据跑通接口；下一步再替换成数据库。
ORDERS: list[Order] = [
    Order(
        id="ORD-1001",
        customer="张三",
        product="无线机械键盘",
        amount=399,
        status="待发货",
        createdAt="2026-12-28 10:20",
    ),
    Order(
        id="ORD-1002",
        customer="李四",
        product="27 英寸显示器",
        amount=1599,
        status="已完成",
        createdAt="2026-12-27 16:45",
    ),
    Order(
        id="ORD-1003",
        customer="王五",
        product="降噪耳机",
        amount=899,
        status="待发货",
        createdAt="2026-12-27 09:10",
    ),
    Order(
        id="ORD-1004",
        customer="赵六",
        product="人体工学椅",
        amount=1299,
        status="已取消",
        createdAt="2026-12-26 14:05",
    ),
]

app = FastAPI(title="Qiankun Demo API", version="0.1.0")

default_origins = [
    "http://localhost:7099",
    "http://localhost:7101",
    "http://127.0.0.1:7099",
    "http://127.0.0.1:7101",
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
    allow_methods=["GET"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/orders", response_model=list[Order])
def list_orders() -> list[Order]:
    return ORDERS


@app.get("/api/orders/{order_id}", response_model=Order)
def get_order(order_id: str) -> Order:
    for order in ORDERS:
        if order.id == order_id:
            return order
    raise HTTPException(status_code=404, detail="订单不存在")
