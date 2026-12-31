import { getAppState, refreshAuth } from '../stores/appStore';

export type TableInfo = {
  name: string;
  rowCount: number;
};

export type ColumnInfo = {
  name: string;
  dataType: string;
  nullable: boolean;
  defaultValue: string | null;
  isPrimaryKey: boolean;
  isIdentity: boolean;
};

export type TableStructure = {
  name: string;
  columns: ColumnInfo[];
  primaryKey: string[];
};

export type RowData = Record<string, unknown>;

export type RowsResponse = {
  rows: RowData[];
  total: number;
  page: number;
  pageSize: number;
};

export type RowsQuery = {
  page: number;
  pageSize: number;
  sort: string | null;
  order: 'asc' | 'desc';
  filterColumn: string | null;
  filterOp: 'contains' | 'equals';
  filterValue: string;
};

export type SqlResult = {
  type: 'rows' | 'command';
  columns: string[];
  rows: RowData[];
  rowCount: number;
};

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

const API_BASE = (
  import.meta.env.VITE_API_BASE ?? 'http://localhost:8000'
).replace(/\/$/, '');

export function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const send = () => {
    const headers = new Headers(init?.headers);
    if (init?.body) {
      headers.set('Content-Type', 'application/json');
    }
    const token = getAppState().token;
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    return fetch(`${API_BASE}${path}`, { ...init, headers });
  };
  let response: Response;
  try {
    response = await send();
    if (response.status === 401) {
      // access token 过期时自动刷新一次，再重发原请求；
      // refreshAuth 失败会清空会话，路由守卫随后跳回登录页。
      const token = await refreshAuth();
      if (!token) {
        throw new ApiError('登录已过期，请重新登录', 401);
      }
      response = await send();
    }
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw new ApiError(
      '无法连接后端服务，请确认 FastAPI 已在 8000 端口启动',
      0,
    );
  }

  const text = await response.text();
  let payload: unknown = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = text;
    }
  }

  if (!response.ok) {
    let message = `请求失败（HTTP ${response.status}）`;
    if (
      payload &&
      typeof payload === 'object' &&
      'detail' in payload &&
      typeof (payload as { detail?: unknown }).detail === 'string'
    ) {
      message = (payload as { detail: string }).detail;
    }
    throw new ApiError(message, response.status);
  }

  return payload as T;
}

export function fetchTables() {
  return request<TableInfo[]>('/api/db/tables');
}

export function fetchTableStructure(table: string) {
  return request<TableStructure>(
    `/api/db/tables/${encodeURIComponent(table)}/structure`,
  );
}

export function fetchRows(table: string, query: RowsQuery) {
  const params = new URLSearchParams({
    page: String(query.page),
    pageSize: String(query.pageSize),
    order: query.order,
  });
  if (query.sort) {
    params.set('sort', query.sort);
  }
  if (query.filterColumn && query.filterValue) {
    params.set('filterColumn', query.filterColumn);
    params.set('filterOp', query.filterOp);
    params.set('filterValue', query.filterValue);
  }

  return request<RowsResponse>(
    `/api/db/tables/${encodeURIComponent(table)}/rows?${params.toString()}`,
  );
}

export async function insertRow(table: string, values: RowData) {
  const result = await request<{ row: RowData }>(
    `/api/db/tables/${encodeURIComponent(table)}/rows`,
    {
      method: 'POST',
      body: JSON.stringify({ values }),
    },
  );
  return result.row;
}

export async function updateRow(
  table: string,
  pk: RowData,
  values: RowData,
) {
  const result = await request<{ row: RowData }>(
    `/api/db/tables/${encodeURIComponent(table)}/rows`,
    {
      method: 'PATCH',
      body: JSON.stringify({ pk, values }),
    },
  );
  return result.row;
}

export async function deleteRow(table: string, pk: RowData) {
  const result = await request<{ deleted: number }>(
    `/api/db/tables/${encodeURIComponent(table)}/rows`,
    {
      method: 'DELETE',
      body: JSON.stringify({ pk }),
    },
  );
  return result.deleted;
}

export function executeSql(sql: string, readOnly: boolean) {
  return request<SqlResult>('/api/db/query', {
    method: 'POST',
    body: JSON.stringify({ sql, readOnly }),
  });
}
