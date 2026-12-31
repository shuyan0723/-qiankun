import { useSyncExternalStore } from 'react';
import { loginRequest, refreshRequest } from '../api/auth';

export type Theme = 'light' | 'dark';
export type NoticeType = 'success' | 'error' | 'info';

export type User = {
  id: string;
  name: string;
  roles: string[];
};

export type Notice = {
  id: number;
  message: string;
  type: NoticeType;
};

export type AppState = {
  user: User | null;
  token: string | null;
  refreshToken: string | null;
  theme: Theme;
  notices: Notice[];
};

const THEME_COOKIE_KEY = 'qiankun-theme';
const AUTH_STORAGE_KEY = 'qiankun-auth';
const TOKEN_COOKIE_KEY = 'qiankun-auth-token';

type AuthSession = {
  token: string;
  refreshToken: string;
  user: User;
};

export const DEMO_USERNAME = 'admin';
export const DEMO_PASSWORD = '123456';

function readStoredTheme(): Theme {
  try {
    const match = document.cookie.match(
      new RegExp(`(?:^|; )${THEME_COOKIE_KEY}=(dark|light)`),
    );
    return match?.[1] === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

function storeTheme(theme: Theme) {
  try {
    document.cookie = `${THEME_COOKIE_KEY}=${theme}; path=/; SameSite=Lax`;
  } catch {
    // 浏览器禁用 cookie 时只保留内存主题
  }
}

function readSession(): AuthSession | null {
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as Partial<AuthSession>;
    if (
      typeof parsed?.token !== 'string' ||
      typeof parsed.refreshToken !== 'string' ||
      !parsed.user ||
      typeof parsed.user.id !== 'string' ||
      typeof parsed.user.name !== 'string' ||
      !Array.isArray(parsed.user.roles)
    ) {
      return null;
    }
    return {
      token: parsed.token,
      refreshToken: parsed.refreshToken,
      user: parsed.user as User,
    };
  } catch {
    return null;
  }
}

function storeSession(session: AuthSession | null) {
  try {
    if (session) {
      window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
    } else {
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
    }
  } catch {
    // 浏览器禁用本地存储时只保留内存会话。
  }
  storeTokenCookie(session?.token ?? null);
}

function storeTokenCookie(token: string | null) {
  try {
    // localStorage 按源（含端口）隔离，而 7099 内嵌页和 7101 独立页需要共享
    // 登录 token，所以额外写一份 cookie（cookie 不区分端口）。
    if (token) {
      document.cookie = `${TOKEN_COOKIE_KEY}=${encodeURIComponent(token)}; path=/; SameSite=Lax; max-age=86400`;
    } else {
      document.cookie = `${TOKEN_COOKIE_KEY}=; path=/; SameSite=Lax; max-age=0`;
    }
  } catch {
    // 浏览器禁用 cookie 时独立子应用拿不到 token。
  }
}

const initialSession = readSession();
storeTokenCookie(initialSession?.token ?? null);

// 主应用 store 是唯一数据源：bridge 只读取当前值，子应用不保留副本。
const initialState: AppState = {
  user: initialSession?.user ?? null,
  token: initialSession?.token ?? null,
  refreshToken: initialSession?.refreshToken ?? null,
  theme: readStoredTheme(),
  notices: [],
};

let state = initialState;
const listeners = new Set<() => void>();

function setState(patch: Partial<AppState>) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return state;
}

export function getAppState() {
  return state;
}

export function useAppState() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

export function toggleTheme() {
  const theme = state.theme === 'light' ? 'dark' : 'light';
  storeTheme(theme);
  setState({ theme });
}

export async function login(
  username: string,
  password: string,
): Promise<{ ok: true } | { ok: false; message: string }> {
  const normalized = username.trim();
  if (!normalized) {
    return { ok: false, message: '请输入用户名' };
  }
  if (!password) {
    return { ok: false, message: '请输入密码' };
  }

  try {
    const session = await loginRequest(normalized, password);
    storeSession(session);
    setState({
      user: session.user,
      token: session.token,
      refreshToken: session.refreshToken,
    });
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : '登录失败',
    };
  }
}

export function logout() {
  storeSession(null);
  setState({ user: null, token: null, refreshToken: null });
}

let refreshPromise: Promise<string | null> | null = null;

export function refreshAuth(): Promise<string | null> {
  // 多个接口同时收到 401 时只允许一个刷新请求，其余调用复用同一个 Promise，
  // 避免 refresh token 被并发消费或重复 setState。
  if (!refreshPromise) {
    refreshPromise = performRefresh().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

async function performRefresh(): Promise<string | null> {
  const currentRefreshToken = state.refreshToken;
  if (!currentRefreshToken) {
    logout();
    return null;
  }
  try {
    const session = await refreshRequest(currentRefreshToken);
    storeSession(session);
    setState({
      user: session.user,
      token: session.token,
      refreshToken: session.refreshToken,
    });
    return session.token;
  } catch {
    logout();
    return null;
  }
}

let nextNoticeId = 0;

export function pushNotice(message: string, type: NoticeType = 'success') {
  const notice: Notice = {
    id: (nextNoticeId += 1),
    message,
    type,
  };
  setState({ notices: [...state.notices, notice] });
  return notice.id;
}

export function dismissNotice(id: number) {
  setState({ notices: state.notices.filter((notice) => notice.id !== id) });
}
