import { createApp, watch } from 'vue';
import type { App as VueApp } from 'vue';
import { injectGlobal, sheet } from '@emotion/css';
import App from './App.vue';
import { createAppRouter } from './router';
import {
  applyHostProps,
  hostState,
  resetHostProps,
  watchThemeCookie,
  type HostProps,
} from './bridge';

let app: VueApp<Element> | undefined;

function recordLifecycle(phase: 'bootstrap' | 'mount' | 'unmount') {
  // 与订单子应用共用主应用注入的生命周期日志，供 E2E 验证注册式应用的
  // bootstrap/mount/unmount 顺序。
  window.__QK_LIFECYCLE__?.push({ app: 'micro-customers', phase, at: Date.now() });
}

function render(scope: ParentNode) {
  // qiankun 重新挂载会换容器 head，Emotion 容器要同步过去。
  sheet.container = document.head;

  const mountNode = scope.querySelector('#app');
  if (!mountNode) {
    throw new Error('[micro-customers] #app not found');
  }

  app = createApp(App);
  app.use(createAppRouter());
  app.mount(mountNode);
}

export async function bootstrap() {
  recordLifecycle('bootstrap');
  console.info('[micro-customers] bootstrap');
}

export async function mount(
  props: HostProps & { container?: HTMLElement },
) {
  recordLifecycle('mount');
  console.info('[micro-customers] mount');
  applyHostProps(props);
  if (!props.container) {
    throw new Error('[micro-customers] mount 缺少 props.container');
  }
  render(props.container);
}

// 主应用切换主题、用户信息变化时调用，不重新挂载。
export async function update(props: HostProps) {
  console.info('[micro-customers] update');
  applyHostProps(props);
}

export async function unmount() {
  recordLifecycle('unmount');
  console.info('[micro-customers] unmount');
  app?.unmount();
  app = undefined;
  resetHostProps();
}

if (!window.__POWERED_BY_QIANKUN__) {
  // 独立运行时才注入页面 reset；被 qiankun 加载时由主应用负责。
  injectGlobal`
    * {
      box-sizing: border-box;
    }

    body {
      margin: 0;
      background: #eef4fb;
    }

    button {
      font: inherit;
      cursor: pointer;
    }
  `;

  watchThemeCookie();
  render(document);
  watch(
    () => hostState.theme,
    (theme) => {
      document.body.style.background =
        theme === 'dark' ? '#0b1624' : '#eef4fb';
    },
    { immediate: true },
  );
}
