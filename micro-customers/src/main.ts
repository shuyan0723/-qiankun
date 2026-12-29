import { createApp } from 'vue';
import type { App as VueApp } from 'vue';
import { injectGlobal, sheet } from '@emotion/css';
import App from './App.vue';
import { createAppRouter } from './router';

let app: VueApp<Element> | undefined;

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
  console.info('[micro-customers] bootstrap');
}

export async function mount(props: { container?: HTMLElement }) {
  console.info('[micro-customers] mount');
  if (!props.container) {
    throw new Error('[micro-customers] mount 缺少 props.container');
  }
  render(props.container);
}

export async function update() {
  console.info('[micro-customers] update');
}

export async function unmount() {
  console.info('[micro-customers] unmount');
  app?.unmount();
  app = undefined;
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

  render(document);
}
