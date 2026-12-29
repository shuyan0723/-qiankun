import { useEffect, useMemo, useRef, useState } from 'react';
import { css } from '@emotion/css';
import { loadMicroApp } from 'qiankun';
import { createBridge } from './bridge';
import { microApps, type MicroAppKey } from './appRegistry';
import { getAppState, useAppState } from '../stores/appStore';

const page = css({
  maxWidth: 960,
  margin: '0 auto',
});

const notice = css({
  margin: '0 0 12px',
  color: '#6b7280',
  fontSize: 12.5,
});

const errorNotice = css({
  margin: '0 0 12px',
  padding: '9px 11px',
  borderRadius: 9,
  background: '#fef3f2',
  color: '#b42318',
  fontSize: 12.5,
  lineHeight: 1.7,
  overflowWrap: 'anywhere',
});

const errorActions = css({
  marginTop: 8,
});

const retryButton = css({
  padding: '6px 12px',
  border: '1px solid #f1b5ae',
  borderRadius: 8,
  background: '#ffffff',
  color: '#b42318',
  fontSize: 12,
  fontWeight: 600,

  '&:hover': {
    background: '#fff7f6',
  },
});

const frame = css({
  minHeight: 220,
  padding: 16,
  overflow: 'hidden',
  border: '1px solid #e4e7f0',
  borderRadius: 18,
  background: '#ffffff',
  boxShadow: '0 18px 42px -28px rgba(17, 24, 39, 0.3)',
});

const slot = css({
  minHeight: 188,
});

const skeleton = css({
  display: 'flex',
  flexDirection: 'column',
  gap: 12,
  marginBottom: 16,
});

const skeletonLine = css({
  height: 14,
  borderRadius: 7,
  background: '#eef0f5',
});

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
        sandbox: { styleIsolation: false },
        loadTimeout: 15_000,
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
      void instance.unmount().catch((error: unknown) => {
        console.warn('[main-app] Vue 子应用卸载失败:', error);
      });
    };
  }, [app.entry, app.name, attempt, bridge]);

  // 主题、用户变化时通过 update 推给子应用，不重新挂载。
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
