# qiankun 最小示例：React 主应用 + Vue 3 子应用

一个只保留核心流程的 qiankun 3 demo，用来快速熟悉：

- 主应用（React 19）用 `loadMicroApp` 加载、挂载、卸载子应用
- 子应用（Vue 3.5）导出原生 ESM 生命周期
- 主应用通过 `props` 传数据，子应用通过回调把消息传回主应用
- JS 沙箱开启，样式隔离不交给 qiankun，改用 Emotion CSS-in-JS
- Vue 子应用可以独立运行，也可以被主应用加载

## 启动

需要 Node.js >= 20.19 和 pnpm >= 10。

```bash
pnpm install
pnpm dev
```

- 主应用：http://localhost:7099
- Vue 子应用独立访问：http://localhost:7101

打开主应用后会默认挂载 Vue 子应用。页面里可以：

1. 点「卸载子应用 / 挂载子应用」，观察控制台里的 `mount`、`unmount` 日志；
2. 在 Vue 里点 `Vue +1`，这是子应用自己的响应式状态；
3. 在 Vue 里点「向主应用问好」，主应用上方的消息会更新；
4. 直接访问 `http://localhost:7101`，确认子应用可以独立运行，此时「向主应用问好」按钮会被禁用。

其他命令：

```bash
pnpm build    # 类型检查 + 构建
pnpm preview  # 预览构建产物（7099 / 7101）
```

## 目录

```text
main-app/                  React 主应用
  src/main.tsx             页面 reset（Emotion injectGlobal）
  src/App.tsx              loadMicroApp、挂载/卸载、状态与样式
  vite.config.ts

micro-vue/                 Vue 3 子应用
  src/main.ts              bootstrap / mount / unmount
  src/App.vue              子应用界面（Emotion CSS-in-JS）
  src/types.ts             props 类型
  vite.config.ts           @qiankunjs/bundler-plugin/vite
```

## 关键点

### 1. 主应用加载子应用

`main-app/src/App.tsx`：

```ts
const instance = loadMicroApp(
  {
    name: 'micro-vue',
    entry: ENTRY,
    container,
    props: {
      hostName: 'React 主应用',
      onSayHello: (message) => setChildMessage(message),
    },
  },
  // JS 沙箱开启；CSS 隔离交给 Emotion
  { sandbox: { styleIsolation: false }, loadTimeout: 15_000 },
);
```

`loadMicroApp` 返回的句柄保存下来后，可以在「卸载」和「挂载」之间切换。再次挂载会复用已加载的实例，`bootstrap` 不会重复执行。

### 2. Vue 子应用接入

`micro-vue/vite.config.ts` 使用 qiankun 官方 Vite 插件：

```ts
plugins: [vue(), qiankun()],
```

`micro-vue/src/main.ts` 导出生命周期：

```ts
export async function bootstrap() {}

export async function mount(props) {
  render(props.container);
}

export async function unmount() {
  app?.unmount();
  app = undefined;
}
```

子应用只在 `props.container` 内查找 `#app`，不操作主应用的 DOM。入口末尾通过 `window.__POWERED_BY_QIANKUN__` 判断是独立运行还是被 qiankun 加载。

### 3. CSS-in-JS 样式隔离

- 两个应用都没有 `.css` 文件，也没有 Vue 的 `<style>` 块，样式全部用 `@emotion/css` 的 `css` 函数写；
- Emotion 会生成类似 `css-xxxx` 的唯一类名，两边即使写同样结构的规则也不会互相命中；
- 主应用的页面 reset 用 `injectGlobal` 注入；子应用的 `injectGlobal` 只在独立运行分支执行，被加载时不会注入页面级样式；
- `sandbox.styleIsolation` 明确设为 `false`，表示不依赖 qiankun 的 CSS 作用域方案；
- CSS-in-JS 只解决类名冲突，不隔离 `body`、`html`、第三方全局 CSS、Portal 等全局内容；需要更强隔离时可改用 qiankun 3 的 `sandbox: { styleIsolation: true }`（基于 CSS `@scope`）或 Shadow DOM / iframe。

### 4. qiankun 3 和 2.x 教程的差异

- qiankun 3 已移除 `initGlobalState`、`onGlobalStateChange`、`setGlobalState`；本示例用主应用回调和 props 通信；
- 官方推荐用 `loadMicroApp` 手动管理实例；路由自动激活才需要 `registerMicroApps` + `start`；
- Vite 子应用使用 `@qiankunjs/bundler-plugin/vite`，入口直接导出原生 ESM 生命周期，不需要 UMD 包装；
- 沙箱等配置放在单个应用的 `configuration` 中，而不是 `start()` 的全局选项里。

### 5. 修改子应用入口

默认入口是 `//localhost:7101/`。生产或其他环境可以通过环境变量覆盖：

```powershell
$env:VITE_MICRO_VUE_ENTRY = 'https://your-cdn.example.com/micro-vue/'
pnpm build
```

生产部署时，需要保证子应用 HTML、JS、CSS 等资源允许主应用跨域访问，并保留构建产物入口 script 上的 `entry` 属性（Vite 插件会自动添加）。

## 参考

- [qiankun 官方文档](https://qiankun.umijs.org/)
- [loadMicroApp](https://qiankun.umijs.org/zh-CN/api/load-micro-app)
- [接入 Vite 应用](https://qiankun.umijs.org/zh-CN/cookbook/prepare-a-vite-app)
