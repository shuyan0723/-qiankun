import { useSyncExternalStore } from 'react';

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
  theme: Theme;
  notices: Notice[];
};

const THEME_COOKIE_KEY = 'qiankun-theme';
const AUTH_STORAGE_KEY = 'qiankun-auth';

type AuthSession = {
  token: string;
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
      !parsed.user ||
      typeof parsed.user.id !== 'string' ||
      typeof parsed.user.name !== 'string' ||
      !Array.isArray(parsed.user.roles)
    ) {
      return null;
    }
    return { token: parsed.token, user: parsed.user as User };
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
}

const initialSession = readSession();

// 主应用 store 是唯一数据源：bridge 只读取当前值，子应用不保留副本。
const initialState: AppState = {
  user: initialSession?.user ?? null,
  token: initialSession?.token ?? null,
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

export function login(
  username: string,
  password: string,
): { ok: true } | { ok: false; message: string } {
  const normalized = username.trim();
  if (!normalized) {
    return { ok: false, message: '请输入用户名' };
  }
  if (!password) {
    return { ok: false, message: '请输入密码' };
  }
  if (normalized !== DEMO_USERNAME || password !== DEMO_PASSWORD) {
    return {
      ok: false,
      message: `用户名或密码不正确（演示账号：${DEMO_USERNAME} / ${DEMO_PASSWORD}）`,
    };
  }
  const session: AuthSession = {
    token: `demo-token-${Date.now()}`,
    user: {
      id: 'U-1001',
      name: '王小明',
      roles: ['管理员', '运营'],
    },
  };
  storeSession(session);
  setState({ user: session.user, token: session.token });
  return { ok: true };
}

export function logout() {
  storeSession(null);
  setState({ user: null, token: null });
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
