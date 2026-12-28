# qiankun 逐步迭代 demo：React 主应用 + Vue 3 子应用

这个仓库按“小步迭代”的方式搭建微前端，目前完成到第二步：**Vue 子应用的订单列表 / 详情页**。

当前已有：

1. React 主应用接入 React Router，提供首页和「订单管理」菜单；
2. 进入 `/orders` 时，用 `loadMicroApp` 加载 Vue 3 子应用；离开时卸载；
3. Vue 子应用接入 Vue Router，提供订单列表和订单详情，目前用 mock 数据；
4. 子应用独立运行时 base 是 `/`，被主应用加载时 base 是 `/orders`；
5. Vue 子应用导出 `bootstrap`、`mount`、`unmount`，并带一个本地计数器；
6. 两边样式都用 Emotion CSS-in-JS 写，没有 `.css` 文件；
7. JS 沙箱开启，`styleIsolation: false`。

## 运行

需要 Node.js >= 20.19 和 pnpm >= 10。

```bash
pnpm install
pnpm dev
```

- 主应用：http://localhost:7099
- Vue 子应用独立访问：http://localhost:7101

主应用里的操作：

- 打开 `/` 是首页；
- 点击左侧「订单管理」或首页按钮进入 `/orders`，Vue 子应用会自动挂载；
- 点击表格里的「详情 →」进入 `/orders/detail/ORD-1001`，可以刷新深链接；
- 子应用内部可返回订单列表；
- 回到首页，Vue 子应用卸载；
- 直接刷新 `/orders` 也能正常加载；
- 点子应用里的「Vue +1」可以增加它自己的 Vue 计数。

## 当前目录

```text
main-app/src/main.tsx             入口 + BrowserRouter
main-app/src/App.tsx              侧边栏、顶部栏、路由
main-app/src/pages/HomePage.tsx   首页
main-app/src/micro/MicroAppHost.tsx  /orders 路由下加载 Vue 子应用
micro-vue/src/main.ts             bootstrap / mount / unmount
micro-vue/src/router/index.ts     Vue Router（base 按运行环境切换）
micro-vue/src/views/OrderList.vue 订单列表
micro-vue/src/views/OrderDetail.vue 订单详情
micro-vue/src/components/OrderStatusBadge.vue  列表与详情共用的订单状态徽章
micro-vue/src/mock/orders.ts      订单 mock 数据
micro-vue/src/App.vue             Vue 子应用外壳 + 计数器 + 样式
micro-vue/vite.config.ts          @qiankunjs/bundler-plugin/vite
```

## 说明

- 使用 `qiankun@3.1.0`；qiankun 3 已移除 `initGlobalState` 等 2.x 的全局状态 API，目前还没有业务通信。
- 主应用入口默认为 `//localhost:7101/`，可以用环境变量 `VITE_MICRO_VUE_ENTRY` 覆盖后重新构建。
- 交给 `loadMicroApp` 的容器只由 qiankun 管理，React 不要在里面渲染其他节点，否则子应用挂载后可能触发 DOM 删除冲突。
- 子应用入口文件末尾通过 `window.__POWERED_BY_QIANKUN__` 判断是否独立运行。
- React 开发环境不使用 StrictMode，避免 effect 双执行导致子应用重复加载。

## 下一步

接订单接口（FastAPI），把 mock 数据替换成真实请求；然后再加 bridge 通信。

## 知识库

- Obsidian 知识库：用 Obsidian 打开 `obsidian-vault` 文件夹，从 `00-开始这里.md` 开始。
- 文字版技术方案：`TECHNICAL_PLAN.md`。
