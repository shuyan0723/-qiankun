import { useEffect, useRef, useState } from 'react';
import { css } from '@emotion/css';
import { loadMicroApp, type MicroApp } from 'qiankun';

const ENTRY = import.meta.env.VITE_MICRO_VUE_ENTRY ?? '//localhost:7101/';

const page = css({
  maxWidth: 800,
  margin: '0 auto',
  padding: '48px 24px',
  color: '#1f2937',
  fontFamily:
    "'Inter', 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif",
});

const header = css({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  flexWrap: 'wrap',
  gap: 16,
  marginBottom: 24,
});

const title = css({
  margin: 0,
  color: '#111827',
  fontSize: 'clamp(26px, 4vw, 38px)',
  fontWeight: 800,
  letterSpacing: '-0.02em',
});

const button = css({
  padding: '9px 14px',
  border: 'none',
  borderRadius: 9,
  background: '#4f46e5',
  color: '#ffffff',
  fontSize: 13,
  fontWeight: 600,

  '&:hover:not(:disabled)': {
    filter: 'brightness(1.06)',
  },

  '&:disabled': {
    opacity: 0.6,
    cursor: 'wait',
  },
});

const slot = css({
  minHeight: 240,
  padding: 24,
  border: '1px solid #e4e7f0',
  borderRadius: 16,
  background: '#ffffff',
});

function App() {
  const slotRef = useRef<HTMLDivElement>(null);
  const microAppRef = useRef<MicroApp | null>(null);
  const [mounted, setMounted] = useState(false);
  const [busy, setBusy] = useState(true);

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
      },
      // JS 沙箱保持开启；样式隔离不交给 qiankun，改用 Emotion CSS-in-JS
      { sandbox: { styleIsolation: false } },
    );

    microAppRef.current = instance;

    instance.mountPromise
      .then(() => {
        if (!cancelled) {
          setMounted(true);
          setBusy(false);
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          console.error('[main-app] Vue 子应用加载失败:', error);
          setBusy(false);
        }
      });

    return () => {
      cancelled = true;
      microAppRef.current = null;
      void instance.unmount().catch((error: unknown) => {
        console.warn('[main-app] Vue 子应用卸载失败:', error);
      });
    };
  }, []);

  const handleToggle = async () => {
    const instance = microAppRef.current;
    if (!instance || busy) {
      return;
    }

    setBusy(true);

    try {
      if (mounted) {
        await instance.unmount();
        setMounted(false);
      } else {
        await instance.mount();
        setMounted(true);
      }
    } catch (error) {
      console.error('[main-app] 切换子应用状态失败:', error);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className={page}>
      <header className={header}>
        <h1 className={title}>React 主应用</h1>
        <button
          type="button"
          className={button}
          data-testid="toggle"
          disabled={busy}
          onClick={() => void handleToggle()}
        >
          {busy ? '加载中…' : mounted ? '卸载 Vue 子应用' : '加载 Vue 子应用'}
        </button>
      </header>

      {/* 这个容器只交给 qiankun 使用，React 不要在里面渲染其他子节点 */}
      <div ref={slotRef} className={slot} data-testid="micro-slot" />
    </main>
  );
}

export default App;
