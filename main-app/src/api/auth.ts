export type AuthUser = {
  id: string;
  name: string;
  roles: string[];
};

type LoginResponse = {
  token: string;
  user: AuthUser;
};

const API_BASE = (
  import.meta.env.VITE_API_BASE ?? 'http://localhost:8000'
).replace(/\/$/, '');

export async function loginRequest(
  username: string,
  password: string,
): Promise<LoginResponse> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
  } catch {
    throw new Error(
      '无法连接登录服务，请确认 FastAPI 已在 8000 端口启动',
    );
  }

  const data = (await response.json().catch(() => null)) as {
    detail?: unknown;
    token?: unknown;
    user?: AuthUser;
  } | null;

  if (!response.ok) {
    const message =
      typeof data?.detail === 'string'
        ? data.detail
        : `登录失败（HTTP ${response.status}）`;
    throw new Error(message);
  }
  if (
    !data ||
    typeof data.token !== 'string' ||
    !data.user ||
    typeof data.user.id !== 'string' ||
    typeof data.user.name !== 'string' ||
    !Array.isArray(data.user.roles)
  ) {
    throw new Error('登录响应格式不正确');
  }

  return { token: data.token, user: data.user };
}
