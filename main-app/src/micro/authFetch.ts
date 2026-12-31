import { getAppState } from '../stores/appStore';

// qiankun 的自定义 fetch：加载子应用入口 HTML 和 ESM 模块时带上当前登录 token。
// 每次调用都重新读取 store，token 刷新后无需重建实例；跨域时该头会触发
// Authorization 预检，子应用服务器的 CORS 配置需要放行它。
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
