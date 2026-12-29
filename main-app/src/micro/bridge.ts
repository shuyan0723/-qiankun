import {
  getAppState,
  pushNotice,
  type NoticeType,
  type User,
} from '../stores/appStore';

export type { NoticeType, User };

/**
 * 主应用与子应用之间的精简协议。
 * 方法实时读取主应用 store，不传递会过期的数据快照。
 */
export type MicroBridge = {
  getUser: () => User | null;
  getToken: () => string | null;
  notify: (message: string, type?: NoticeType) => void;
};

export function createBridge(): MicroBridge {
  return {
    getUser: () => getAppState().user,
    getToken: () => getAppState().token,
    notify: (message, type = 'success') => {
      pushNotice(message, type);
    },
  };
}
