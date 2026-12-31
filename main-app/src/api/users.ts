import { getAppState, refreshAuth } from '../stores/appStore';

export type UserRole = 'admin' | 'readonly';

export type ManagedUser = {
  id: number;
  username: string;
  name: string;
  role: UserRole;
  active: boolean;
};

export type CreateUserPayload = {
  username: string;
  name: string;
  password: string;
  role: UserRole;
};

export type AuditLog = {
  id: number;
  actor: string;
  action: string;
  target: string;
  detail: string | null;
  createdAt: string;
};

const API_BASE = (
  import.meta.env.VITE_API_BASE ?? 'http://localhost:8000'
).replace(/\/$/, '');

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
      // 与数据库接口共用同一套 401 -> refresh -> retry 流程。
      const token = await refreshAuth();
      if (!token) {
        throw new Error('登录已过期，请重新登录');
      }
      response = await send();
    }
  } catch (error) {
    if (error instanceof Error && error.message === '登录已过期，请重新登录') {
      throw error;
    }
    throw new Error('无法连接后端服务，请确认 FastAPI 已在 8000 端口启动');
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
    throw new Error(message);
  }

  return payload as T;
}

export function fetchUsers() {
  return request<ManagedUser[]>('/api/users');
}

export function createUser(payload: CreateUserPayload) {
  return request<ManagedUser>('/api/users', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateUserRole(id: number, role: UserRole) {
  return request<ManagedUser>(`/api/users/${id}/role`, {
    method: 'PATCH',
    body: JSON.stringify({ role }),
  });
}

export function resetUserPassword(id: number, password: string) {
  return request<ManagedUser>(`/api/users/${id}/password`, {
    method: 'PATCH',
    body: JSON.stringify({ password }),
  });
}

export function updateUserName(id: number, name: string) {
  return request<ManagedUser>(`/api/users/${id}/name`, {
    method: 'PATCH',
    body: JSON.stringify({ name }),
  });
}

export function updateUserActive(id: number, active: boolean) {
  return request<ManagedUser>(`/api/users/${id}/active`, {
    method: 'PATCH',
    body: JSON.stringify({ active }),
  });
}

export function deleteUser(id: number) {
  return request<{ deleted: number }>(`/api/users/${id}`, {
    method: 'DELETE',
  });
}

export function fetchAuditLogs(limit = 30) {
  return request<AuditLog[]>(`/api/audit-logs?limit=${limit}`);
}
