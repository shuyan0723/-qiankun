import { createApp } from 'vue';
import type { App as VueApp } from 'vue';
import { injectGlobal } from '@emotion/css';
import App from './App.vue';
import type { MicroVueProps } from './types';

type MountProps = MicroVueProps & { container?: HTMLElement };

let app: VueApp<Element> | undefined;

function render(scope: ParentNode, props: MicroVueProps) {
  const mountNode = scope.querySelector('#app');
  if (!mountNode) {
    throw new Error('[micro-vue] #app not found inside props.container');
  }

  app = createApp(App, props);
  app.mount(mountNode);
}

export async function bootstrap() {
  console.info('[micro-vue] bootstrap');
}

export async function mount(props: MountProps) {
  console.info('[micro-vue] mount');
  if (!props.container) {
    throw new Error('[micro-vue] mount 缺少 props.container');
  }

  render(props.container, {
    hostName: props.hostName ?? '主应用',
    onSayHello: props.onSayHello,
  });
}

export async function unmount() {
  console.info('[micro-vue] unmount');
  app?.unmount();
  app = undefined;
}

if (!window.__POWERED_BY_QIANKUN__) {
  // 独立运行时才注入页面级 reset；被 qiankun 加载时由主应用负责。
  injectGlobal`
    *,
    *::before,
    *::after {
      box-sizing: border-box;
    }

    body {
      margin: 0;
      background: #edf4f1;
    }
  `;

  console.info('[micro-vue] standalone mode');
  render(document, { hostName: 'Vue 独立运行' });
}
