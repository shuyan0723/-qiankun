# qiankun 逐步迭代 demo：React 主应用 + Vue 3 子应用

这个仓库按“小步迭代”的方式搭建微前端，目前完成到第三步：**FastAPI 订单接口 + 前端真实请求**。

## 当前已有

1. React 主应用接入 React Router，提供首页和「订单管理」菜单；
2. 进入 `/orders` 时，用 `loadMicroApp` 加载 Vue 3 子应用；离开时卸载；
3. Vue 子应用接入 Vue Router，提供订单列表和订单详情；
4. 订单数据来自 FastAPI，包含加载中、加载失败重试、详情 404 处理；
5. 子应用独立运行时 base 是 `/`，被主应用加载时 base 是 `/orders`；
6. Vue 子应用导出 `bootstrap`、`mount`、`unmount`，并带一个本地计数器；
7. 样式全部用 Emotion CSS-in-JS 写；JS 沙箱开启，`styleIsolation: false`。

## 运行

需要 Node.js >= 20.19、pnpm >= 10、Python >= 3.11。

首次准备后端虚拟环境：

```powershell
cd backend
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
cd ..
```

macOS / Linux 把安装命令换成 `.venv/bin/python -m pip install -r requirements.txt`。

然后启动：

```bash
pnpm install
pnpm dev
```

`pnpm dev` 会同时启动：

| 服务 | 地址 |
| --- | --- |
| React 主应用 | http://localhost:7099 |
| Vue 子应用独立访问 | http://localhost:7101 |
| FastAPI | http://localhost:8000 |
| FastAPI 接口文档 | http://localhost:8000/docs |

只启动后端可以用 `pnpm dev:api`。

## 怎么操作

- 打开 http://localhost:7099；
- 点击左侧「订单管理」进入 `/orders`，Vue 子应用加载，列表数据来自 `GET /api/orders`；
- 点击订单「详情 →」进入 `/orders/detail/ORD-1001`，数据来自 `GET /api/orders/:id`；
- 刷新详情深链接正常，返回列表正常；
- 停掉 FastAPI 后页面显示错误信息和「重试」，恢复后点重试即可重新加载；
- 访问不存在的订单号，后端返回 404，页面显示「订单不存在」；
- 直接访问 http://localhost:7101 也能独立运行子应用并读取 FastAPI。

## 接口

| 方法 | 路径 | 作用 |
| --- | --- | --- |
| GET | `/api/health` | 健康检查 |
| GET | `/api/orders` | 订单列表 |
| GET | `/api/orders/{order_id}` | 订单详情，不存在返回 404 |

数据目前放在 `backend/app/main.py` 的内存列表中，服务重启后会恢复初始 4 条；还没有数据库和写接口。

## 当前目录

```text
backend/app/main.py                FastAPI 应用、订单模型、接口、CORS
backend/requirements.txt           后端依赖版本
scripts/dev-api.mjs                用后端虚拟环境启动 uvicorn

main-app/src/main.tsx              入口 + BrowserRouter
main-app/src/App.tsx               侧边栏、顶部栏、路由
main-app/src/pages/HomePage.tsx    首页
main-app/src/micro/MicroAppHost.tsx  /orders 路由下加载 Vue 子应用

micro-vue/src/main.ts              bootstrap / mount / unmount
micro-vue/src/router/index.ts      Vue Router（base 按运行环境切换）
micro-vue/src/api/orders.ts        fetch 封装和订单类型
micro-vue/src/views/OrderList.vue  订单列表
micro-vue/src/views/OrderDetail.vue  订单详情
micro-vue/src/components/OrderStatusBadge.vue  共用订单状态徽章
micro-vue/src/components/RequestState.vue      共用加载/错误状态
micro-vue/src/App.vue              Vue 子应用外壳 + 计数器 + 样式
```

## 配置说明

- 前端 API 地址默认是 `http://localhost:8000`，可用环境变量 `VITE_API_BASE` 覆盖后重新启动；
- 后端默认允许 `localhost:7099`、`localhost:7101` 及其 `127.0.0.1` 版本跨域，可用 `CORS_ORIGINS` 覆盖（逗号分隔）；
- 主应用入口默认是 `//localhost:7101/`，可用 `VITE_MICRO_VUE_ENTRY` 覆盖后重新构建；
- 使用 `qiankun@3.1.0`，目前还没有业务通信；qiankun 3 已移除 `initGlobalState` 等 2.x 全局状态 API；
- 交给 `loadMicroApp` 的容器只由 qiankun 管理，React 不要在里面渲染其他节点；
- 子应用通过 `window.__POWERED_BY_QIANKUN__` 判断是否独立运行；
- React 开发环境不使用 StrictMode，避免 effect 双执行导致子应用重复加载。

## 下一步

加 bridge 通信（用户、通知、主题 update），保持主应用 store 为唯一数据源。

## 知识库

- Obsidian 知识库：用 Obsidian 打开 `obsidian-vault` 文件夹，从 `00-开始这里.md` 开始。
- 文字版技术方案：`TECHNICAL_PLAN.md`。
