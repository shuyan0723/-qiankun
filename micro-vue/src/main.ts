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
  // 数组由主应用通过 sandbox.globals 注入，E2E 用它断言实例缓存命中时
  // bootstrap 不会重复执行。
  window.__QK_LIFECYCLE__?.push({ app: 'micro-vue', phase, at: Date.now() });
}

function render(scope: ParentNode) {
  // qiankun 每次重新挂载都会换一个容器 head，Emotion 的样式容器要跟着指过去，
  // 否则重新挂载后才首次挂载的组件样式会写进已经被移除的旧 head。
  sheet.container = document.head;

  const mountNode = scope.querySelector('#app');
  if (!mountNode) {
    throw new Error('[micro-vue] #app not found');
  }

  app = createApp(App);
  app.use(createAppRouter());
  app.mount(mountNode);
}

export async function bootstrap() {
  recordLifecycle('bootstrap');
  console.info('[micro-vue] bootstrap');
}

export async function mount(
  props: HostProps & { container?: HTMLElement },
) {
  recordLifecycle('mount');
  console.info('[micro-vue] mount');
  applyHostProps(props);
  if (!props.container) {
    throw new Error('[micro-vue] mount 缺少 props.container');
  }
  render(props.container);
}

// 主应用切换主题、用户信息变化时调用，不重新挂载。
export async function update(props: HostProps) {
  console.info('[micro-vue] update');
  applyHostProps(props);
}

export async function unmount() {
  recordLifecycle('unmount');
  console.info('[micro-vue] unmount');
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
      background: #edf4f1;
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
        theme === 'dark' ? '#0b1511' : '#edf4f1';
    },
    { immediate: true },
  );
}
