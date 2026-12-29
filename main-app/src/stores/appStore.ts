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
  user: User;
  theme: Theme;
  notices: Notice[];
};

const THEME_COOKIE_KEY = 'qiankun-theme';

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

// 主应用 store 是唯一数据源：bridge 只读取当前值，子应用不保留副本。
const initialState: AppState = {
  user: {
    id: 'U-1001',
    name: '王小明',
    roles: ['管理员', '运营'],
  },
  theme: readStoredTheme(),
  notices: [],
};

let state = initialState;
const listeners = new Set<() => void>();

function setState(patch: Partial<AppState>) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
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
