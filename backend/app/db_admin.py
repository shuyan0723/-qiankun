from datetime import date, datetime, time
from decimal import Decimal
from typing import Any, Literal
from uuid import UUID

import psycopg
from fastapi import APIRouter, Depends, HTTPException, Query
from psycopg import sql
from psycopg.rows import tuple_row
from pydantic import BaseModel, Field

from .db import get_connection
from .auth import AuthUser, require_admin

router = APIRouter(prefix="/api/db", tags=["database"])


class TableInfo(BaseModel):
    name: str
    rowCount: int


class ColumnInfo(BaseModel):
    name: str
    dataType: str
    nullable: bool
    defaultValue: str | None
    isPrimaryKey: bool
    isIdentity: bool


class TableStructure(BaseModel):
    name: str
    columns: list[ColumnInfo]
    primaryKey: list[str]


class RowsResponse(BaseModel):
    rows: list[dict[str, Any]]
    total: int
    page: int
    pageSize: int


class ValuesPayload(BaseModel):
    values: dict[str, Any]


class UpdatePayload(BaseModel):
    pk: dict[str, Any]
    values: dict[str, Any]


class DeletePayload(BaseModel):
    pk: dict[str, Any]


class RowResponse(BaseModel):
    row: dict[str, Any]


class DeleteResponse(BaseModel):
    deleted: int


class SqlRequest(BaseModel):
    sql: str
    readOnly: bool = True


class SqlResult(BaseModel):
    type: Literal["rows", "command"]
    columns: list[str] = Field(default_factory=list)
    rows: list[dict[str, Any]] = Field(default_factory=list)
    rowCount: int = 0


def _serialize(value: Any) -> Any:
    if isinstance(value, Decimal):
        return float(value)
    if isinstance(value, datetime):
        return value.isoformat(sep=" ")
    if isinstance(value, (date, time)):
        return value.isoformat()
    if isinstance(value, UUID):
        return str(value)
    if isinstance(value, (bytes, bytearray, memoryview)):
        return "\\x" + bytes(value).hex()
    return value


def _serialize_row(row: dict[str, Any]) -> dict[str, Any]:
    return {key: _serialize(value) for key, value in row.items()}


def _table_names(conn) -> list[str]:
    with conn.cursor() as cur:
        cur.execute(
            """
            SELECT table_name
            FROM information_schema.tables
            WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
            ORDER BY table_name
            """
        )
        return [row["table_name"] for row in cur.fetchall()]


def _get_structure(conn, table: str) -> TableStructure:
    if table not in _table_names(conn):
        raise HTTPException(status_code=404, detail=f"表 {table} 不存在")

    with conn.cursor() as cur:
        cur.execute(
            """
            SELECT column_name, data_type, is_nullable, column_default, is_identity
            FROM information_schema.columns
            WHERE table_schema = 'public' AND table_name = %s
            ORDER BY ordinal_position
            """,
            (table,),
        )
        columns = [
            {
                "name": row["column_name"],
                "dataType": row["data_type"],
                "nullable": row["is_nullable"] == "YES",
                "defaultValue": row["column_default"],
                "isIdentity": row["is_identity"] == "YES",
            }
            for row in cur.fetchall()
        ]

        cur.execute(
            """
            SELECT kcu.column_name
            FROM information_schema.table_constraints tc
            JOIN information_schema.key_column_usage kcu
              ON tc.constraint_name = kcu.constraint_name
             AND tc.table_schema = kcu.table_schema
            WHERE tc.table_schema = 'public'
              AND tc.table_name = %s
              AND tc.constraint_type = 'PRIMARY KEY'
            ORDER BY kcu.ordinal_position
            """,
            (table,),
        )
        primary_key = [row["column_name"] for row in cur.fetchall()]

    pk_set = set(primary_key)
    return TableStructure(
        name=table,
        columns=[
            ColumnInfo(
                **{**column, "isPrimaryKey": column["name"] in pk_set}
            )
            for column in columns
        ],
        primaryKey=primary_key,
    )


def _validate_pk(structure: TableStructure, pk: dict[str, Any]) -> None:
    if not structure.primaryKey:
        raise HTTPException(
            status_code=400,
            detail="该表没有主键，不能通过行操作接口修改",
        )
    if set(pk.keys()) != set(structure.primaryKey):
        raise HTTPException(
            status_code=400,
            detail=f"主键必须包含：{', '.join(structure.primaryKey)}",
        )


def _db_error(error: psycopg.Error) -> HTTPException:
    message = error.diag.message_primary if error.diag else None
    return HTTPException(status_code=400, detail=message or str(error))


@router.get("/tables", response_model=list[TableInfo])
def list_tables() -> list[TableInfo]:
    with get_connection() as conn:
        names = _table_names(conn)
        result: list[TableInfo] = []
        with conn.cursor() as cur:
            for name in names:
                cur.execute(
                    sql.SQL("SELECT COUNT(*) AS count FROM public.{}").format(
                        sql.Identifier(name)
                    )
                )
                result.append(
                    TableInfo(name=name, rowCount=cur.fetchone()["count"])
                )
    return result


@router.get("/tables/{table}/structure", response_model=TableStructure)
def get_structure(table: str) -> TableStructure:
    with get_connection() as conn:
        return _get_structure(conn, table)


@router.get("/tables/{table}/rows", response_model=RowsResponse)
def get_rows(
    table: str,
    page: int = Query(default=1, ge=1),
    pageSize: int = Query(default=20, ge=1, le=200),
    sort: str | None = None,
    order: Literal["asc", "desc"] = "asc",
    filterColumn: str | None = None,
    filterOp: Literal["contains", "equals"] = "contains",
    filterValue: str | None = None,
) -> RowsResponse:
    with get_connection() as conn:
        structure = _get_structure(conn, table)
        column_names = {column.name for column in structure.columns}

        if sort is not None and sort not in column_names:
            raise HTTPException(status_code=400, detail=f"排序列 {sort} 不存在")
        if filterColumn is not None and filterColumn not in column_names:
            raise HTTPException(
                status_code=400, detail=f"筛选列 {filterColumn} 不存在"
            )

        sort_column = sort or (
            structure.primaryKey[0]
            if structure.primaryKey
            else structure.columns[0].name
        )

        where = sql.SQL("")
        params: list[Any] = []
        if filterColumn and filterValue not in (None, ""):
            column = sql.Identifier(filterColumn)
            if filterOp == "equals":
                where = sql.SQL(" WHERE CAST({column} AS TEXT) = %s").format(
                    column=column
                )
                params.append(filterValue)
            else:
                where = sql.SQL(" WHERE CAST({column} AS TEXT) ILIKE %s").format(
                    column=column
                )
                params.append(f"%{filterValue}%")

        with conn.cursor() as cur:
            cur.execute(
                sql.SQL("SELECT COUNT(*) AS count FROM public.{}").format(
                    sql.Identifier(table)
                )
                + where,
                params,
            )
            total = cur.fetchone()["count"]

            cur.execute(
                sql.SQL("SELECT * FROM public.{}").format(sql.Identifier(table))
                + where
                + sql.SQL(" ORDER BY {} {} LIMIT %s OFFSET %s").format(
                    sql.Identifier(sort_column), sql.SQL(order.upper())
                ),
                [*params, pageSize, (page - 1) * pageSize],
            )
            rows = [_serialize_row(dict(row)) for row in cur.fetchall()]

    return RowsResponse(rows=rows, total=total, page=page, pageSize=pageSize)


@router.post("/tables/{table}/rows", response_model=RowResponse)
def create_row(
    table: str,
    payload: ValuesPayload,
    _user: AuthUser = Depends(require_admin),
) -> RowResponse:
    with get_connection() as conn:
        structure = _get_structure(conn, table)
        columns = {column.name: column for column in structure.columns}
        unknown = set(payload.values) - set(columns)
        if unknown:
            raise HTTPException(
                status_code=400, detail=f"未知列：{', '.join(sorted(unknown))}"
            )

        values = {
            name: value
            for name, value in payload.values.items()
            if not (columns[name].isIdentity and value is None)
        }

        try:
            with conn.cursor() as cur:
                if not values:
                    cur.execute(
                        sql.SQL(
                            "INSERT INTO public.{} DEFAULT VALUES RETURNING *"
                        ).format(sql.Identifier(table))
                    )
                else:
                    cur.execute(
                        sql.SQL(
                            "INSERT INTO public.{} ({}) VALUES ({}) RETURNING *"
                        ).format(
                            sql.Identifier(table),
                            sql.SQL(", ").join(
                                sql.Identifier(name) for name in values
                            ),
                            sql.SQL(", ").join(
                                sql.Placeholder() for _ in values
                            ),
                        ),
                        list(values.values()),
                    )
                row = cur.fetchone()
        except psycopg.Error as error:
            raise _db_error(error) from error

    return RowResponse(row=_serialize_row(row))


@router.patch("/tables/{table}/rows", response_model=RowResponse)
def update_row(
    table: str,
    payload: UpdatePayload,
    _user: AuthUser = Depends(require_admin),
) -> RowResponse:
    with get_connection() as conn:
        structure = _get_structure(conn, table)
        _validate_pk(structure, payload.pk)

        columns = {column.name for column in structure.columns}
        unknown = set(payload.values) - columns
        if unknown:
            raise HTTPException(
                status_code=400, detail=f"未知列：{', '.join(sorted(unknown))}"
            )
        pk_columns = set(structure.primaryKey)
        if pk_columns.intersection(payload.values):
            raise HTTPException(
                status_code=400, detail="行编辑接口不支持修改主键，请删除后重新创建"
            )
        if not payload.values:
            raise HTTPException(status_code=400, detail="没有需要更新的字段")

        try:
            with conn.cursor() as cur:
                cur.execute(
                    sql.SQL(
                        "UPDATE public.{} SET {} WHERE {} RETURNING *"
                    ).format(
                        sql.Identifier(table),
                        sql.SQL(", ").join(
                            sql.SQL("{} = {}").format(
                                sql.Identifier(name), sql.Placeholder()
                            )
                            for name in payload.values
                        ),
                        sql.SQL(" AND ").join(
                            sql.SQL("{} = {}").format(
                                sql.Identifier(name), sql.Placeholder()
                            )
                            for name in structure.primaryKey
                        ),
                    ),
                    [
                        *payload.values.values(),
                        *(payload.pk[name] for name in structure.primaryKey),
                    ],
                )
                row = cur.fetchone()
        except psycopg.Error as error:
            raise _db_error(error) from error

    if row is None:
        raise HTTPException(status_code=404, detail="没有找到要更新的行")
    return RowResponse(row=_serialize_row(row))


@router.delete("/tables/{table}/rows", response_model=DeleteResponse)
def delete_row(
    table: str,
    payload: DeletePayload,
    _user: AuthUser = Depends(require_admin),
) -> DeleteResponse:
    with get_connection() as conn:
        structure = _get_structure(conn, table)
        _validate_pk(structure, payload.pk)

        try:
            with conn.cursor() as cur:
                cur.execute(
                    sql.SQL("DELETE FROM public.{} WHERE {} RETURNING *").format(
                        sql.Identifier(table),
                        sql.SQL(" AND ").join(
                            sql.SQL("{} = {}").format(
                                sql.Identifier(name), sql.Placeholder()
                            )
                            for name in structure.primaryKey
                        ),
                    ),
                    [payload.pk[name] for name in structure.primaryKey],
                )
                rows = cur.fetchall()
        except psycopg.Error as error:
            raise _db_error(error) from error

    if not rows:
        raise HTTPException(status_code=404, detail="没有找到要删除的行")
    return DeleteResponse(deleted=len(rows))


@router.post("/query", response_model=SqlResult)
def run_sql(
    payload: SqlRequest,
    _user: AuthUser = Depends(require_admin),
) -> SqlResult:
    statement = payload.sql.strip()
    if not statement:
        raise HTTPException(status_code=400, detail="请输入 SQL")

    try:
        with get_connection() as conn:
            if payload.readOnly:
                with conn.cursor() as cur:
                    cur.execute("SET TRANSACTION READ ONLY")

            with conn.cursor(row_factory=tuple_row) as cur:
                cur.execute(statement)
                if cur.description is None:
                    return SqlResult(
                        type="command", rowCount=max(cur.rowcount, 0)
                    )

                columns = [description.name for description in cur.description]
                rows = [
                    {
                        columns[index]: _serialize(value)
                        for index, value in enumerate(row)
                    }
                    for row in cur.fetchall()
                ]
                return SqlResult(
                    type="rows",
                    columns=columns,
                    rows=rows,
                    rowCount=len(rows),
                )
    except psycopg.Error as error:
        raise _db_error(error) from error
