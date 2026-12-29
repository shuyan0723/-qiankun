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
  notify: (message: string, type?: NoticeType) => void;
};

export type HostProps = {
  bridge?: MicroBridge;
  theme?: Theme;
  user?: User | null;
};

export const hostState = reactive<{
  theme: Theme;
  user: User | null;
  connected: boolean;
}>({
  theme: 'light',
  user: null,
  connected: false,
});

let bridge: MicroBridge | null = null;

export function applyHostProps(props: HostProps) {
  bridge = props.bridge ?? null;
  hostState.connected = Boolean(bridge);
  hostState.theme = props.theme ?? 'light';
  hostState.user = bridge?.getUser() ?? props.user ?? null;
}

export function resetHostProps() {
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
