import { reactive } from 'vue';

const COUNTER_COOKIE_KEY = 'qiankun-demo-count';

function readStoredCount(): number {
  try {
    const match = document.cookie.match(
      new RegExp(`(?:^|; )${COUNTER_COOKIE_KEY}=(\\d+)`),
    );
    return match ? Number(match[1]) : 0;
  } catch {
    return 0;
  }
}

function storeCount(count: number) {
  try {
    document.cookie = `${COUNTER_COOKIE_KEY}=${count}; path=/; SameSite=Lax`;
  } catch {
    // 浏览器禁用 cookie 时只保留页面内计数
  }
}

export const counterState = reactive({ count: readStoredCount() });

export function incrementCount() {
  counterState.count += 1;
  storeCount(counterState.count);
}

// 主应用内嵌页和 7101 独立页共用 cookie；切回标签页时读取最新值。
export function watchCountCookie() {
  const sync = () => {
    counterState.count = readStoredCount();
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
