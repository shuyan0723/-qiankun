import { reactive } from 'vue';

export type Theme = 'light' | 'dark';
export type NoticeType = 'success' | 'error' | 'info';

export type User = {
  id: string;
  name: string;
  roles: string[];
};

/**
 * 与主应用约定的 bridge 协议。
 * 子应用只通过这个接口访问主应用能力，不直接接触 React store。
 */
export type MicroBridge = {
  getUser: () => User | null;
  getToken: () => string | null;
  notify: (message: string, type?: NoticeType) => void;
  onThemeChange?: (listener: (theme: Theme) => void) => () => void;
};

export type HostProps = {
  bridge?: MicroBridge;
  theme?: Theme;
  user?: User | null;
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

export const hostState = reactive<{
  theme: Theme;
  user: User | null;
  connected: boolean;
}>({
  theme: readStoredTheme(),
  user: null,
  connected: false,
});

let bridge: MicroBridge | null = null;
let stopThemeSubscription: (() => void) | undefined;

export function applyHostProps(props: HostProps) {
  bridge = props.bridge ?? null;
  hostState.connected = Boolean(bridge);
  hostState.user = bridge?.getUser() ?? props.user ?? null;

  stopThemeSubscription?.();
  stopThemeSubscription = undefined;
  if (bridge?.onThemeChange) {
    // 客户子应用由 registerMicroApps 激活，主应用拿不到 loadMicroApp 的
    // instance.update，所以主题变化通过 bridge 订阅回调同步到 Vue 状态。
    stopThemeSubscription = bridge.onThemeChange((theme) => {
      hostState.theme = theme;
    });
  } else {
    hostState.theme = props.theme ?? 'light';
  }
}

export function resetHostProps() {
  stopThemeSubscription?.();
  stopThemeSubscription = undefined;
  bridge = null;
  hostState.connected = false;
  hostState.theme = 'light';
  hostState.user = null;
}

export function notifyHost(
  message: string,
  type: NoticeType = 'success',
): boolean {
  if (!bridge) {
    return false;
  }
  bridge.notify(message, type);
  return true;
}

// 独立运行时没有主应用推送；localhost 不同端口共用 cookie，切回标签页时同步主题。
export function watchThemeCookie() {
  const sync = () => {
    hostState.theme = readStoredTheme();
  };
  const onVisibilityChange = () => {
    if (document.visibilityState === 'visible') {
      sync();
    }
  };
  window.addEventListener('focus', sync);
  document.addEventListener('visibilitychange', onVisibilityChange);
  return () => {
    window.removeEventListener('focus', sync);
    document.removeEventListener('visibilitychange', onVisibilityChange);
  };
}
