import { useEffect, useMemo, useRef, useState } from 'react';
import { loadMicroApp } from 'qiankun';
import { createBridge } from './bridge';
import { authFetch } from './authFetch';
import { microApps, type MicroAppKey } from './appRegistry';
import { lifecycleLog } from './lifecycle';
import {
  errorActions,
  errorNotice,
  frame,
  notice,
  page,
  retryButton,
  skeleton,
  skeletonLine,
  slot,
} from './hostStyles';
import { getAppState, useAppState } from '../stores/appStore';

type Status = 'loading' | 'mounted' | 'error';

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

function MicroAppHost({ appKey }: { appKey: MicroAppKey }) {
  const app = microApps[appKey];
  const { theme, user } = useAppState();
  const slotRef = useRef<HTMLDivElement>(null);
  const instanceRef = useRef<ReturnType<typeof loadMicroApp> | null>(null);
  const [status, setStatus] = useState<Status>('loading');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  // bridge 只创建一次；其中的方法始终读取主应用 store 的当前值。
  const bridge = useMemo(() => createBridge(), []);

  useEffect(() => {
    setStatus('loading');
    setErrorMessage(null);

    const container = slotRef.current;
    if (!container) {
      return;
    }

    let cancelled = false;

    // 这里只依赖 app/attempt/bridge：location、theme、user 的变化不能让 effect
    // 重跑，否则每次路由或主题变化都会把子应用重新挂载一遍。
    const instance = loadMicroApp(
      {
        name: app.name,
        entry: app.entry,
        container,
        props: {
          bridge,
          theme: getAppState().theme,
          user: getAppState().user,
        },
      },
      {
        sandbox: {
          styleIsolation: false,
          globals: {
            __QIANKUN_LAB__: 'qiankun-lab',
            __QK_LIFECYCLE__: lifecycleLog,
          },
        },
        loadTimeout: 15_000,
        fetch: authFetch,
      },
    );
    instanceRef.current = instance;

    instance.mountPromise
      .then(() => {
        if (!cancelled) {
          setStatus('mounted');
        }
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return;
        }
        console.error('[main-app] Vue 子应用加载失败:', error);
        setStatus('error');
        setErrorMessage(getErrorMessage(error));
      });

    return () => {
      cancelled = true;
      instanceRef.current = null;
      // 路由离开时只 unmount，qiankun 会保留已卸载实例的缓存供下次复用；
      // 退出登录需要连缓存一起销毁时走 App.tsx 的 unloadMicroApp。
      void instance.unmount().catch((error: unknown) => {
        console.warn('[main-app] Vue 子应用卸载失败:', error);
      });
    };
  }, [app.entry, app.name, attempt, bridge]);

  // 主题、用户变化时通过 instance.update 推给子应用；子应用导出 update 后
  // 只更新界面状态，不会重新创建 Vue 实例。status 变为 mounted 后也补一次，
  // 保证加载期间发生的主题/用户变化不会丢。
  useEffect(() => {
    if (status !== 'mounted') {
      return;
    }
    const instance = instanceRef.current;
    if (!instance?.update) {
      return;
    }
    void instance.update({ bridge, theme, user }).catch((error: unknown) => {
      console.warn('[main-app] Vue 子应用 update 失败:', error);
    });
  }, [bridge, status, theme, user]);

  return (
    <section className={page} data-testid="micro-app-page">
      {status === 'loading' && (
        <p className={notice} data-testid="micro-status">
          正在加载 Vue 子应用…
        </p>
      )}
      {status === 'error' && (
        <div className={errorNotice} data-testid="micro-status">
          <div>加载失败：{errorMessage}</div>
          <div className={errorActions}>
            <button
              type="button"
              className={retryButton}
              data-testid="micro-retry"
              onClick={() => setAttempt((value) => value + 1)}
            >
              重试
            </button>
          </div>
        </div>
      )}
      <div className={frame}>
        {status === 'loading' && (
          <div className={skeleton} data-testid="micro-skeleton" aria-hidden="true">
            <div className={skeletonLine} />
            <div className={skeletonLine} />
            <div className={skeletonLine} style={{ width: '60%' }} />
          </div>
        )}
        {/* 容器只交给 qiankun 使用，React 不在里面渲染其他节点 */}
        <div ref={slotRef} className={slot} data-testid="micro-slot" />
      </div>
    </section>
  );
}

export default MicroAppHost;
