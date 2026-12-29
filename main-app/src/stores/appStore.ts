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

// 主应用 store 是唯一数据源：bridge 只读取当前值，子应用不保留副本。
const initialState: AppState = {
  user: {
    id: 'U-1001',
    name: '王小明',
    roles: ['管理员', '运营'],
  },
  theme: 'light',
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
  setState({ theme: state.theme === 'light' ? 'dark' : 'light' });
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
