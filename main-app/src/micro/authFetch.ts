import { getAppState } from '../stores/appStore';

// qiankun 的自定义 fetch：加载子应用入口和模块时带上当前登录 token。
export function authFetch(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> {
  const headers = new Headers(init?.headers);
  const token = getAppState().token;
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  return window.fetch(input, { ...init, headers });
}
