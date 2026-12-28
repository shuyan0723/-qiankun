# qiankun 最小 demo：React 主应用 + Vue 3 子应用

只保留最基本的三件事：

1. React 主应用用 `loadMicroApp` 加载 / 卸载 Vue 3 子应用；
2. Vue 子应用导出一个 `bootstrap`、`mount`、`unmount` 生命周期，并带一个本地计数器；
3. 两边的样式都用 Emotion CSS-in-JS 写，不使用 `.css` 文件。

## 运行

需要 Node.js >= 20.19 和 pnpm >= 10。

```bash
pnpm install
pnpm dev
```

- 主应用：http://localhost:7099
- Vue 子应用独立访问：http://localhost:7101

打开主应用后，Vue 子应用会自动挂载。点右上角按钮可以卸载 / 重新挂载；点子应用里的按钮可以增加 Vue 自己的计数。

## 文件

```text
main-app/src/App.tsx         loadMicroApp、加载/卸载按钮、主应用样式
main-app/src/main.tsx        页面 reset（Emotion injectGlobal）
micro-vue/src/main.ts        bootstrap / mount / unmount
micro-vue/src/App.vue        Vue 子应用界面 + 计数器 + 样式
micro-vue/vite.config.ts     @qiankunjs/bundler-plugin/vite
```

## 说明

- 使用 `qiankun@3.1.0`；qiankun 3 已移除 `initGlobalState` 等 2.x 的全局状态 API，这里不需要通信。
- 主应用样式隔离配置为 `sandbox: { styleIsolation: false }`：JS 沙箱仍开启，CSS 类名冲突由 Emotion 生成的唯一类名避免。
- 主应用入口默认为 `//localhost:7101/`，可以用环境变量 `VITE_MICRO_VUE_ENTRY` 覆盖后重新构建。
- 子应用入口文件末尾通过 `window.__POWERED_BY_QIANKUN__` 判断是否独立运行。
- 交给 `loadMicroApp` 的容器只由 qiankun 管理，React 不要在里面渲染其他节点，否则子应用挂载后可能触发 DOM 删除冲突。

## 知识库

- Obsidian 知识库：用 Obsidian 打开 `obsidian-vault` 文件夹，从 `00-开始这里.md` 开始。
- 文字版技术方案：`TECHNICAL_PLAN.md`。
