# qiankun 微前端项目：React 主应用 + Vue 3 子应用

当前进度：**React 路由壳 + Vue Router 订单子应用 + FastAPI/PostgreSQL + bridge 通信 + 数据库浏览器**。

## 当前功能

1. React 主应用使用 React Router，提供首页、订单管理、数据库三个入口；
2. 进入 `/orders` 时用 `loadMicroApp` 加载 Vue 3 订单子应用，离开时卸载；
3. Vue 子应用有独立 Vue Router：订单列表、订单详情，可独立运行在 7101；
4. 订单接口由 FastAPI 提供，数据存储在 PostgreSQL；
5. React 主应用通过 bridge 向 Vue 子应用传用户和主题，并支持子应用通知主应用；
6. `/database` 是 React 主应用里的 PostgreSQL 数据库浏览器：
   - 表列表、行数据、分页、排序、按列筛选；
   - 查看表结构、主键、默认值、自增列；
   - 表格行的新增、编辑、删除；
   - SQL 控制台，默认只读，取消只读后可执行写操作和 DDL；
7. 样式全部由 Emotion CSS-in-JS 维护；JS 沙箱开启，`styleIsolation: false`。

> 数据库浏览器目前没有登录鉴权，支持写操作和任意 SQL，仅用于本地开发，不要暴露到公网。

## 环境要求

- Node.js >= 20.19
- pnpm >= 10
- Python >= 3.11
- PostgreSQL（推荐使用项目里的 Docker Compose 启动）

## 首次启动

### 1. 启动 PostgreSQL

如果本机没有 PostgreSQL，使用 Docker：

```bash
docker compose up -d db
```

默认连接串：

```text
postgresql://postgres:postgres@localhost:5432/qiankun_demo
```

如果你已经有 PostgreSQL，请创建数据库 `qiankun_demo`，并通过环境变量 `DATABASE_URL` 指向它。

### 2. 安装后端依赖

```powershell
cd backend
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
cd ..
```

macOS / Linux 把安装命令换成 `.venv/bin/python -m pip install -r requirements.txt`。

### 3. 启动所有服务

```bash
pnpm install
pnpm dev
```

`pnpm dev` 会同时启动 React、Vue 和 FastAPI；后端启动时自动建表并写入演示数据。

| 服务 | 地址 |
| --- | --- |
| React 主应用 | http://localhost:7099 |
| 数据库浏览器 | http://localhost:7099/database |
| Vue 子应用独立访问 | http://localhost:7101 |
| FastAPI | http://localhost:8000 |
| FastAPI 接口文档 | http://localhost:8000/docs |

只启动后端可以用 `pnpm dev:api`。

## 怎么操作

### 订单子应用

- 打开 http://localhost:7099，点击「订单管理」进入 `/orders`；
- 列表和详情都通过 FastAPI 从 PostgreSQL 读取；
- 主题按钮会通过 qiankun `update` 推给 Vue 子应用；
- 子应用里的「通知主应用」「回主应用首页」通过 bridge 回调主应用。

### 数据库浏览器

- 打开左侧「数据库」或 http://localhost:7099/database；
- 左侧选择 `customers`、`orders`、`products`；
- 「数据」页支持分页、按列筛选、排序、新增、编辑、删除；
- 「结构」页显示列类型、可空、默认值、主键和自增信息；
- 「SQL」页默认只读；取消「只读模式」后可以执行写操作；
- 每次增删改或执行写 SQL 后，表列表和结构会刷新。

目前数据库里有三张表：

| 表 | 说明 |
| --- | --- |
| `orders` | 订单，供 Vue 子应用的订单接口使用 |
| `customers` | 客户示例数据 |
| `products` | 商品示例数据 |

## 配置说明

| 环境变量 | 默认值 | 说明 |
| --- | --- | --- |
| `DATABASE_URL` | `postgresql://postgres:postgres@localhost:5432/qiankun_demo` | PostgreSQL 连接串 |
| `CORS_ORIGINS` | `http://localhost:7099,http://localhost:7101` 及对应 `127.0.0.1` 地址 | 允许跨域的前端地址，逗号分隔 |
| `VITE_API_BASE` | `http://localhost:8000` | React / Vue 调用的后端地址 |
| `VITE_MICRO_VUE_ENTRY` | `//localhost:7101/` | 主应用加载 Vue 子应用的入口 |

注意：

- 主应用和 Vue 子应用分别使用自己的 `VITE_API_BASE`（默认都是 `http://localhost:8000`）；
- 交给 `loadMicroApp` 的容器只由 qiankun 管理，React 不要在里面渲染其他节点；
- React 开发环境不使用 StrictMode，避免 effect 双执行导致子应用重复加载；
- qiankun 3 已移除 `initGlobalState` 等 2.x 全局状态 API，本项目使用 bridge 通信。

## 目录

```text
backend/
  app/main.py               FastAPI 应用、订单接口、CORS
  app/db.py                 PostgreSQL 连接、建表、演示数据
  app/db_admin.py           数据库浏览器 API（元数据、行、SQL）
  requirements.txt
  .pgdata/                  本地开发数据库数据（已忽略，使用 Docker 时不需要）

main-app/src/
  App.tsx                   壳、侧边栏、路由、主题、通知
  pages/HomePage.tsx
  pages/DatabasePage.tsx    数据库浏览器主体
  pages/database/           行数据、结构、SQL、编辑弹窗
  micro/MicroAppHost.tsx    加载 Vue 子应用、bridge/update
  micro/bridge.ts           主应用 bridge 协议
  stores/appStore.ts        用户、主题、通知
  api/database.ts           数据库浏览器 API 封装

micro-vue/src/
  main.ts                   bootstrap / mount / update / unmount
  App.vue                   Vue 子应用外壳、主题、bridge 操作
  router/index.ts           Vue Router
  api/orders.ts             订单 fetch 封装
  views/OrderList.vue
  views/OrderDetail.vue
  components/OrderStatusBadge.vue
  components/RequestState.vue
  bridge.ts                 子应用 bridge 客户端

scripts/dev-api.mjs         启动 FastAPI（自动查找 backend/.venv）
docker-compose.yml          PostgreSQL 开发数据库
```

## 接口

| 方法 | 路径 | 作用 |
| --- | --- | --- |
| GET | `/api/health` | 健康检查 |
| GET | `/api/orders` | 订单列表（来自 PostgreSQL） |
| GET | `/api/orders/{order_id}` | 订单详情 |
| GET | `/api/db/tables` | 表列表和行数 |
| GET | `/api/db/tables/{table}/structure` | 表结构 |
| GET | `/api/db/tables/{table}/rows` | 行数据，支持分页、排序、筛选 |
| POST | `/api/db/tables/{table}/rows` | 新增行 |
| PATCH | `/api/db/tables/{table}/rows` | 按主键更新行 |
| DELETE | `/api/db/tables/{table}/rows` | 按主键删除行 |
| POST | `/api/db/query` | 执行 SQL，`readOnly` 默认 true |

## 下一步

给数据库管理页和订单页增加登录鉴权与路由守卫，再考虑拆分第二个 Vue 子应用。

## 知识库

- Obsidian 知识库：用 Obsidian 打开 `obsidian-vault` 文件夹，从 `00-开始这里.md` 开始。
- 文字版技术方案：`TECHNICAL_PLAN.md`。
