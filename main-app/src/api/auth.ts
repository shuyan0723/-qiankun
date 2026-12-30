export type AuthUser = {
  id: string;
  name: string;
  roles: string[];
};

export type AuthTokens = {
  token: string;
  refreshToken: string;
  user: AuthUser;
};

const API_BASE = (
  import.meta.env.VITE_API_BASE ?? 'http://localhost:8000'
).replace(/\/$/, '');

async function postAuth<T>(path: string, body: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error(
      '无法连接登录服务，请确认 FastAPI 已在 8000 端口启动',
    );
  }

  const data = (await response.json().catch(() => null)) as {
    detail?: unknown;
  } | null;

  if (!response.ok) {
    const message =
      typeof data?.detail === 'string'
        ? data.detail
        : `请求失败（HTTP ${response.status}）`;
    throw new Error(message);
  }
  return data as T;
}

function validateSession(data: unknown): AuthTokens {
  const value = data as Partial<AuthTokens> | null;
  if (
    !value ||
    typeof value.token !== 'string' ||
    typeof value.refreshToken !== 'string' ||
    !value.user ||
    typeof value.user.id !== 'string' ||
    typeof value.user.name !== 'string' ||
    !Array.isArray(value.user.roles)
  ) {
    throw new Error('登录响应格式不正确');
  }
  return {
    token: value.token,
    refreshToken: value.refreshToken,
    user: value.user,
  };
}

export async function loginRequest(
  username: string,
  password: string,
): Promise<AuthTokens> {
  return validateSession(
    await postAuth('/api/auth/login', { username, password }),
  );
}

export async function refreshRequest(
  refreshToken: string,
): Promise<AuthTokens> {
  return validateSession(
    await postAuth('/api/auth/refresh', { refreshToken }),
  );
}
