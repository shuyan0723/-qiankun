import { useEffect, useRef, useState } from 'react';
import { css } from '@emotion/css';
import { loadMicroApp, type MicroApp } from 'qiankun';

const ENTRY = import.meta.env.VITE_MICRO_VUE_ENTRY ?? '//localhost:7101/';

type MicroVueProps = {
  hostName: string;
  onSayHello: (message: string) => void;
};

const page = css`
  width: 100%;
  max-width: 1080px;
  margin: 0 auto;
  padding: 48px 24px 60px;
  color: #1f2937;
  font-family:
    'Inter', 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei',
    sans-serif;
  font-size: 14px;
  line-height: 1.6;
`;

const header = css`
  margin-bottom: 24px;
`;

const eyebrow = css`
  display: inline-flex;
  padding: 5px 10px;
  border-radius: 999px;
  background: #eef0ff;
  color: #4f46e5;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
`;

const title = css`
  margin: 14px 0 10px;
  color: #111827;
  font-size: clamp(24px, 4vw, 42px);
  font-weight: 800;
  line-height: 1.18;
  letter-spacing: -0.03em;
  text-wrap: balance;
`;

const lead = css`
  max-width: 720px;
  margin: 0;
  color: #4b5563;
  font-size: 14px;
  line-height: 1.8;
`;

const panel = css`
  padding: 22px;
  border: 1px solid #e4e7f0;
  border-radius: 20px;
  background: #ffffff;
  box-shadow: 0 18px 42px -28px rgba(17, 24, 39, 0.3);
`;

const toolbar = css`
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 14px;
`;

const panelTitle = css`
  margin: 0;
  color: #111827;
  font-size: 18px;
  font-weight: 700;
`;

const panelSubtitle = css`
  margin: 4px 0 0;
  color: #6b7280;
  font-size: 12.5px;
`;

const actions = css`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
`;

const status = (color: string) => css`
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 5px 10px;
  border-radius: 999px;
  background: #f3f4f6;
  color: #374151;
  font-size: 12px;
  font-weight: 600;

  &::before {
    content: '';
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: ${color};
  }
`;

const toggleButton = css`
  padding: 8px 14px;
  border: 1px solid transparent;
  border-radius: 9px;
  background: #4f46e5;
  color: #ffffff;
  font-size: 12.5px;
  font-weight: 600;
  transition:
    filter 0.15s ease,
    opacity 0.15s ease;

  &:hover:not(:disabled) {
    filter: brightness(1.06);
  }

  &:disabled {
    opacity: 0.55;
    cursor: wait;
  }
`;

const messageBar = css`
  margin: 16px 0;
  padding: 10px 12px;
  border-radius: 10px;
  background: #f7f8fc;
  color: #4b5563;
  font-size: 12.5px;
`;

const frame = css`
  position: relative;
  min-height: 460px;
  overflow: hidden;
  border: 1px solid #e4e7f0;
  border-radius: 16px;
  background: #f8fafc;
`;

const slot = css`
  min-height: 460px;
`;

const placeholder = css`
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  padding: 24px;
  color: #6b7280;
  font-size: 13px;
  text-align: center;
`;

const footer = css`
  margin: 16px 0 0;
  color: #9ca3af;
  font-size: 12px;
  line-height: 1.7;

  code {
    padding: 2px 5px;
    border-radius: 5px;
    background: #f3f4f6;
    color: #4f46e5;
    font-size: 11px;
  }
`;

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

function App() {
  const slotRef = useRef<HTMLDivElement>(null);
  const microAppRef = useRef<MicroApp | null>(null);
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [childMessage, setChildMessage] = useState('还没有收到子应用消息');

  useEffect(() => {
    const container = slotRef.current;
    if (!container) {
      return;
    }

    let cancelled = false;

    const instance = loadMicroApp(
      {
        name: 'micro-vue',
        entry: ENTRY,
        container,
        props: {
          hostName: 'React 主应用',
          onSayHello: (message: string) => setChildMessage(message),
        } satisfies MicroVueProps,
      },
      // 保留 JS 沙箱；样式隔离交给 Emotion CSS-in-JS
      { sandbox: { styleIsolation: false }, loadTimeout: 15_000 },
    );

    microAppRef.current = instance;

    instance.mountPromise
      .then(() => {
        if (!cancelled) {
          setMounted(true);
          setLoading(false);
        }
      })
      .catch((mountError: unknown) => {
        if (cancelled) {
          return;
        }
        console.error('[main-app] Vue 子应用加载失败:', mountError);
        setLoading(false);
        setError(getErrorMessage(mountError));
      });

    return () => {
      cancelled = true;
      microAppRef.current = null;
      void instance.unmount().catch((unmountError: unknown) => {
        console.warn('[main-app] Vue 子应用卸载失败:', unmountError);
      });
    };
  }, []);

  const handleToggle = async () => {
    const instance = microAppRef.current;
    if (!instance || loading) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      if (mounted) {
        await instance.unmount();
        setMounted(false);
      } else {
        await instance.mount();
        setMounted(true);
      }
    } catch (toggleError) {
      console.error('[main-app] 切换子应用状态失败:', toggleError);
      setError(getErrorMessage(toggleError));
    } finally {
      setLoading(false);
    }
  };

  const statusText = loading
    ? '加载中…'
    : error
      ? '加载失败'
      : mounted
        ? '已挂载'
        : '已卸载';
  const statusColor = loading
    ? '#f59e0b'
    : error
      ? '#ef4444'
      : mounted
        ? '#10b981'
        : '#9ca3af';

  return (
    <main className={page}>
      <header className={header}>
        <span className={eyebrow}>qiankun 3.1.0 · Micro Frontends</span>
        <h1 className={title}>React 主应用 + Vue 3 子应用</h1>
        <p className={lead}>
          主应用用 <code>loadMicroApp</code> 加载独立的 Vue
          子应用；子应用入口、生命周期和样式都来自 micro-vue 自己。两边的样式全部由
          Emotion CSS-in-JS 生成唯一类名。
        </p>
      </header>

      <section className={panel}>
        <div className={toolbar}>
          <div>
            <h2 className={panelTitle}>Vue 3 子应用</h2>
            <p className={panelSubtitle}>
              通过 HTML Entry 加载，运行在 qiankun 的 JS 沙箱中
            </p>
          </div>
          <div className={actions}>
            <span className={status(statusColor)} data-testid="status">
              {statusText}
            </span>
            <button
              type="button"
              className={toggleButton}
              data-testid="toggle"
              disabled={loading}
              onClick={() => void handleToggle()}
            >
              {loading ? '处理中…' : mounted ? '卸载子应用' : '挂载子应用'}
            </button>
          </div>
        </div>

        <p className={messageBar} data-testid="message">
          来自子应用的消息：{childMessage}
        </p>

        <div className={frame}>
          <div
            ref={slotRef}
            className={slot}
            data-testid="micro-slot"
          />
          {!mounted && (
            <div className={placeholder} data-testid="placeholder">
              {loading
                ? '正在加载 Vue 子应用…'
                : error
                  ? `加载失败：${error}`
                  : '子应用已卸载，点击「挂载子应用」重新加载'}
            </div>
          )}
        </div>

        <p className={footer}>
          试试：<code>卸载子应用</code> /{' '}
          <code>挂载子应用</code> 查看 qiankun 生命周期；在子应用里点{' '}
          <code>+1</code> 和 <code>向主应用问好</code>。运行时配置为{' '}
          <code>sandbox: {'{ styleIsolation: false }'}</code>，JS 沙箱保持开启。
        </p>
      </section>
    </main>
  );
}

export default App;
