import {
  getAppState,
  pushNotice,
  subscribe,
  type NoticeType,
  type Theme,
  type User,
} from '../stores/appStore';

export type { NoticeType, Theme, User };

/**
 * 主应用与子应用之间的精简协议。
 * 方法实时读取主应用 store，不传递会过期的数据快照。
 */
export type MicroBridge = {
  getUser: () => User | null;
  getToken: () => string | null;
  notify: (message: string, type?: NoticeType) => void;
  onThemeChange: (listener: (theme: Theme) => void) => () => void;
};

export function createBridge(): MicroBridge {
  return {
    getUser: () => getAppState().user,
    getToken: () => getAppState().token,
    notify: (message, type = 'success') => {
      pushNotice(message, type);
    },
    onThemeChange: (listener) => {
      let currentTheme = getAppState().theme;
      listener(currentTheme);
      return subscribe(() => {
        const nextTheme = getAppState().theme;
        if (nextTheme !== currentTheme) {
          currentTheme = nextTheme;
          listener(nextTheme);
        }
      });
    },
  };
}
