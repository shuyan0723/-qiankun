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

// qiankun 的 registerMicroApps 要求注册时就拿到稳定容器元素（不是选择器）；
// 用模块级元素，退出登录再登录时可以重新挂回 React 的占位节点，同时保持
// 同一个元素身份，避免再次注册同名应用被忽略。
const customersContainer = document.createElement('div');
customersContainer.dataset.testid = 'auto-customers-container';

const bridge = createBridge();
let setLoadingHandler: ((loading: boolean) => void) | null = null;

// 客户子应用走自动激活：URL 命中 activeRule 时由 qiankun 自动 mount，
// 离开时自动 unmount；加载配置与 loadMicroApp 的订单子应用保持同一套约定。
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
// registerMicroApps 的生命周期钩子只记录客户子应用，主应用用
// window.__QK_LIFECYCLE__（通过 sandbox.globals 共享）在 E2E 中断言顺序。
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
    // 容器元素可以跨 React 渲染复用，但必须挂回当前 DOM 节点，
    // qiankun 才不会把子应用挂载到已经脱离文档的旧节点上。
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
    // 只处理属于客户子应用的错误，避免把订单子应用的错误显示到客户页。
    addErrorHandler(handleError);

    // start 只会真正启动一次，重复调用是幂等的；这里放在路由页挂载后，
    // 确保容器已经插入文档再触发首次路由匹配。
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
    // 卸载已注册应用后 single-spa 会重新 reroute，activeRule 仍匹配就会
    // 重新加载入口，从而完成失败重试。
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
