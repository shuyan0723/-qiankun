import { useEffect, useRef, useState } from 'react';
import {
  addErrorHandler,
  registerMicroApps,
  removeErrorHandler,
  start,
  unloadApplication,
} from 'qiankun';
import { createBridge } from './bridge';
import { authFetch } from './authFetch';
import { microApps } from './appRegistry';
import { lifecycleLog, type LifecycleEntry } from './lifecycle';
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
import { getAppState } from '../stores/appStore';

// qiankun 的 registerMicroApps 需要稳定的容器元素；用模块级元素，
// 这样退出登录再登录时仍然复用同一个容器。
const customersContainer = document.createElement('div');
customersContainer.dataset.testid = 'auto-customers-container';

const bridge = createBridge();
let setLoadingHandler: ((loading: boolean) => void) | null = null;

registerMicroApps([
  {
    name: microApps.customers.name,
    entry: microApps.customers.entry,
    container: customersContainer,
    activeRule: (location) => location.pathname.startsWith('/customers'),
    configuration: {
      fetch: authFetch,
      loadTimeout: 15_000,
      sandbox: {
        styleIsolation: false,
        globals: {
          __QIANKUN_LAB__: 'qiankun-lab',
          __QK_LIFECYCLE__: lifecycleLog,
        },
      },
    },
    props: {
      bridge,
      theme: getAppState().theme,
      user: getAppState().user,
    },
    loader: (loading) => setLoadingHandler?.(loading),
  },
],
{
  beforeLoad: [async () => recordHook('beforeLoad')],
  beforeMount: [async () => recordHook('beforeMount')],
  afterMount: [async () => recordHook('afterMount')],
  beforeUnmount: [async () => recordHook('beforeUnmount')],
  afterUnmount: [async () => recordHook('afterUnmount')],
});

function recordHook(phase: LifecycleEntry['phase']) {
  console.info(`[qiankun] 客户子应用 ${phase}`);
  lifecycleLog.push({ app: microApps.customers.name, phase, at: Date.now() });
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

function AutoCustomersHost({ visible }: { visible: boolean }) {
  const placeholderRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const placeholder = placeholderRef.current;
    if (!placeholder) {
      return;
    }
    placeholder.appendChild(customersContainer);

    setLoadingHandler = (loading) => {
      setLoading(loading);
      if (loading) {
        setErrorMessage(null);
      }
    };

    const handleError = (error: Error & { appOrParcelName?: string }) => {
      if (error.appOrParcelName !== microApps.customers.name) {
        return;
      }
      setLoading(false);
      setErrorMessage(getErrorMessage(error));
    };
    addErrorHandler(handleError);

    start({ urlRerouteOnly: true });

    return () => {
      removeErrorHandler(handleError);
      setLoadingHandler = null;
      if (customersContainer.parentNode === placeholder) {
        placeholder.removeChild(customersContainer);
      }
    };
  }, []);

  function retry() {
    setErrorMessage(null);
    setLoading(true);
    void unloadApplication(microApps.customers.name).catch((error: unknown) => {
      setLoading(false);
      setErrorMessage(getErrorMessage(error));
    });
  }

  return (
    <section
      className={page}
      style={visible ? undefined : { display: 'none' }}
      data-testid="auto-customers-page"
    >
      {loading && (
        <p className={notice} data-testid="auto-customers-status">
          正在加载客户子应用…
        </p>
      )}
      {errorMessage && (
        <div className={errorNotice} data-testid="auto-customers-status">
          <div>加载失败：{errorMessage}</div>
          <div className={errorActions}>
            <button
              type="button"
              className={retryButton}
              data-testid="auto-customers-retry"
              onClick={retry}
            >
              重试
            </button>
          </div>
        </div>
      )}
      <div className={frame}>
        {loading && (
          <div className={skeleton} aria-hidden="true">
            <div className={skeletonLine} />
            <div className={skeletonLine} />
            <div className={skeletonLine} style={{ width: '60%' }} />
          </div>
        )}
        <div ref={placeholderRef} className={slot} data-testid="auto-customers-slot" />
      </div>
    </section>
  );
}

export default AutoCustomersHost;
