# qiankun 微前端项目：React 主应用 + Vue 3 子应用

当前进度：**用户体系与权限（登录、角色、用户管理、token 刷新）+ React 路由壳 + 两个 Vue 子应用（订单 / 客户）+ FastAPI/PostgreSQL + bridge 通信 + 数据库浏览器 + 生产构建预览、Nginx 部署验证 + E2E 冒烟脚本 + qiankun 生命周期与实例缓存验证**。

## 当前功能

1. React 主应用使用 React Router，提供首页、订单管理、客户管理、数据库四个入口；
2. 进入 `/orders` 时用 `loadMicroApp` 加载 Vue 3 订单子应用，离开时卸载；加载中显示骨架屏，加载失败显示错误和「重试」；
3. Vue 子应用有独立 Vue Router：订单列表、订单详情，可独立运行在 7101；
4. 订单接口由 FastAPI 提供，数据存储在 PostgreSQL；
5. React 主应用通过 bridge 向 Vue 子应用传用户和主题，并支持子应用通知主应用；
6. `/database` 是 React 主应用里的 PostgreSQL 数据库浏览器：
   - 表列表、行数据、分页、排序、按列筛选；
   - 查看表结构、主键、默认值、自增列；
   - 表格行的新增、编辑、删除；
   - SQL 控制台，默认只读，取消只读后可执行写操作和 DDL；
7. 样式全部由 Emotion CSS-in-JS 维护；JS 沙箱开启，`styleIsolation: false`。
8. 加载超时 15 秒，全局用 `addErrorHandler` 记录子应用错误。
9. 第二个 Vue 子应用「客户管理」运行在 7102，从 `/customers` 加载，可与订单子应用来回切换，也能独立访问。
10. 主应用提供演示登录页、退出登录和路由守卫：登录调用后端 `/api/auth/login` 校验数据库用户并获取 token 和 refreshToken，会话保存在 `localStorage`；未登录访问业务路由会跳到 `/login`，登录后回到原地址。演示用户有管理员 `admin / 123456` 和只读账号 `reader / 123456`，密码以 PBKDF2 哈希保存在 `users` 表。
11. 订单子应用使用 `loadMicroApp` 手动加载；客户子应用使用 `registerMicroApps + start` 自动激活，并保留加载失败重试。
12. 退出登录时订单子应用用 `unloadMicroApp`、客户子应用用 `unloadApplication` 清理缓存实例；启动时用 `isRuntimeCompatible` 检查运行环境。
13. `deploy/nginx.conf` 提供主应用和两个子应用的静态部署示例：history fallback、入口 HTML 不缓存、子应用入口跨域和静态资源长缓存。
14. 通过 qiankun 自定义 `fetch` 给子应用入口和模块请求附加 `Authorization: Bearer <token>`；演示登录 token 存在主应用 store 中，Nginx 示例已允许 Authorization 预检。
15. 后端 `/api/orders` 和 `/api/db/*` 都需要登录后的 Bearer token；主应用登录后把 token 同步到共享 cookie，独立打开 7101 的订单子应用也会带 token 请求订单接口。
16. 管理员在 `/users` 用户管理页可以查看用户列表、新增用户、重置密码和分配管理员/只读角色；只读账号看不到该入口，接口也要求管理员 token。
17. access token 有效期 1 小时，refresh token 有效期 7 天；主应用的数据库/用户接口遇到 401 会自动用 refresh token 换新 token 后重试，刷新失败则退出登录。
18. 管理员可以修改用户姓名、禁用/启用和删除用户，且不允许移除最后一个启用的管理员；登录、登录失败和用户管理操作会写入 `audit_logs` 表，并在用户管理页展示最近日志。
19. 两个子应用的 qiankun 配置已统一：`sandbox.styleIsolation: false`、通过 `sandbox.globals` 注入 `__QIANKUN_LAB__`、`loadTimeout: 15_000`、自定义 `fetch`；客户子应用通过 `registerMicroApps` 生命周期钩子记录加载/挂载/卸载，`start` 使用 `urlRerouteOnly: true`。
20. 主应用通过 `sandbox.globals` 向两个子应用注入共享的 `window.__QK_LIFECYCLE__` 记录；子应用在 `bootstrap` / `mount` / `unmount` 中写入，客户子应用的 `registerMicroApps` 钩子也会记录 `beforeLoad` / `afterMount` 等阶段。E2E 断言首次挂载只 `bootstrap` 一次、切换页面会 `unmount`、再次挂载复用缓存实例（`mount` 次数增加但 `bootstrap` 不增加），退出登录 `unloadApplication` 清理缓存后重新登录会再次 `bootstrap`。

> 数据库浏览器支持写操作和任意 SQL，仅用于本地开发，不要暴露到公网；它的后端接口已要求演示登录 token，但不是生产级权限系统。
>
> 演示用户由初始化脚本写入 `users` 表（`admin / 123456` 管理员、`reader / 123456` 只读），后端用 `AUTH_SECRET` 签发 HMAC token；没有自助注册入口，管理员可以在用户管理页重置密码和调整角色。不要把这种演示权限当作生产环境的权限边界。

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

`pnpm dev` 会同时启动 React、两个 Vue 子应用和 FastAPI；后端启动时自动建表并写入演示数据。

| 服务 | 地址 |
| --- | --- |
| React 主应用 | http://localhost:7099 |
| 数据库浏览器 | http://localhost:7099/database |
| Vue 子应用独立访问 | http://localhost:7101 |
| 客户子应用独立访问 | http://localhost:7102 |
| FastAPI | http://localhost:8000 |
| FastAPI 接口文档 | http://localhost:8000/docs |

只启动后端可以用 `pnpm dev:api`。

## 怎么操作

### 登录与路由守卫

- 打开 http://localhost:7099 会先进入登录页；
- 演示账号 `admin`，密码 `123456`（表单已预填）；
- 登录后进入首页，可访问订单、客户和数据库浏览器；
- 未登录直接访问 `/orders`，登录后会自动回到订单页；
- 登录态保存在浏览器 `localStorage`，刷新不会掉线；
- 顶栏「退出」会清除会话并卸载当前子应用，再回到登录页。

### 订单子应用

- 打开 http://localhost:7099，点击「订单管理」进入 `/orders`；
- 列表和详情都通过 FastAPI 从 PostgreSQL 读取；
- 主题按钮会通过 qiankun `update` 推给 Vue 子应用；
- 主题会写入浏览器 cookie（`localhost` 不同端口共用），单独打开 7101 时子应用也会跟随当前主题；
- `Vue +1` 计数也保存在 cookie 里，7099 内嵌页和 7101 独立页切换时会同步；
- 直接访问 http://localhost:7101 时，需要先在主应用登录（token 通过 `qiankun-auth-token` cookie 共享），否则订单接口会返回 401；
- 子应用里的「通知主应用」通过 bridge 回调主应用。
- 停掉 7101 后进入订单页会显示加载失败和「重试」，恢复后点重试即可重新加载。

### 数据库浏览器

- 打开左侧「数据库」或 http://localhost:7099/database；
- 左侧选择 `customers`、`orders`、`products`；
- 「数据」页支持分页、按列筛选、排序、新增、编辑、删除；
- 「结构」页显示列类型、可空、默认值、主键和自增信息；
- 「SQL」页默认只读；取消「只读模式」后可以执行写操作；
- 每次增删改或执行写 SQL 后，表列表和结构会刷新。
- 管理员可以新增/编辑/删除行和使用 SQL 控制台；只读账号只能浏览表数据和结构，写接口返回 403。

目前数据库里有四张表：

| 表 | 说明 |
| --- | --- |
| `orders` | 订单，供 Vue 子应用的订单接口使用 |
| `customers` | 客户示例数据 |
| `products` | 商品示例数据 |
| `users` | 演示登录用户、PBKDF2 密码哈希和角色 |
| `audit_logs` | 登录和用户操作审计日志 |

### 客户子应用

- 点击左侧「客户管理」进入 `/customers`，展示第二个独立构建的 Vue 子应用；
- 客户子应用通过 `registerMicroApps + start` 自动激活，加载、主题和通知与订单子应用一致；
- 在「订单管理」和「客户管理」之间切换时，前一个子应用会被卸载；
- 直接访问 http://localhost:7102 也能独立运行；
- 客户子应用同样接入 bridge：显示当前用户和主题，切主题走 `update`，并可通过「通知主应用」回调主应用；
- 生产构建后运行 `pnpm preview`，同样可以加载两个子应用。

## 配置说明

| 环境变量 | 默认值 | 说明 |
| --- | --- | --- |
| `DATABASE_URL` | `postgresql://postgres:postgres@localhost:5432/qiankun_demo` | PostgreSQL 连接串 |
| `CORS_ORIGINS` | `http://localhost:7099,http://localhost:7101,http://localhost:7102` 及对应 `127.0.0.1` 地址 | 允许跨域的前端地址，逗号分隔 |
| `AUTH_SECRET` | `qiankun-demo-secret` | 演示 token 的 HMAC 签名密钥，生产环境必须替换 |
| `VITE_API_BASE` | `http://localhost:8000` | React / Vue 调用的后端地址 |
| `VITE_MICRO_VUE_ENTRY` | `//localhost:7101/` | 主应用加载 Vue 子应用的入口 |
| `VITE_MICRO_CUSTOMERS_ENTRY` | `//localhost:7102/` | 主应用加载客户子应用的入口 |

注意：

- 主应用和 Vue 子应用分别使用自己的 `VITE_API_BASE`（默认都是 `http://localhost:8000`）；
- 子应用入口和模块由 qiankun 的 `fetch` 配置加载，会实时读取当前登录 token 并带 `Authorization` 头；跨域子应用服务器需要允许 `Authorization` 请求头（见 `deploy/nginx.conf`）；
- 登录后主应用把 token 写入 `qiankun-auth-token` cookie，退出时清除；独立运行的订单子应用从该 cookie 读取 token 请求业务接口；
- 交给 `loadMicroApp` 的容器只由 qiankun 管理，React 不要在里面渲染其他节点；
- React 开发环境不使用 StrictMode，避免 effect 双执行导致子应用重复加载；
- qiankun 3 已移除 `initGlobalState` 等 2.x 全局状态 API，本项目使用 bridge 通信。

## 关键实现说明

- **JS 沙箱**：两个子应用都保留 qiankun 默认沙箱，只通过 `sandbox.globals` 注入只读配置和生命周期数组；不要把主应用 React store 塞进全局变量，子应用只拿 `bridge`。
- **Emotion 样式容器**：qiankun 每次重新挂载都会创建新的容器 `<head>`；子应用在 `render` 里把 `sheet.container` 指到当前 `document.head`，否则重新挂载后首次出现的组件样式会写进已被移除的旧 head。
- **两种加载方式的主题同步**：`loadMicroApp` 加载的订单子应用通过 `instance.update` 和导出的 `update` 更新；`registerMicroApps` 激活的客户子应用没有实例句柄，所以通过 `bridge.onThemeChange` 订阅，卸载时注销订阅。
- **跨端口共享**：`localhost` 不同端口的 `localStorage` 不共享，主题、计数和订单接口 token 使用 cookie 共享；token cookie 让独立打开的 7101 也能请求受保护接口。
- **401 刷新**：接口层遇到 401 调用 `refreshAuth`，并发请求共享同一个刷新 Promise，成功后重发原请求一次；刷新失败清空会话并回到登录页。
- **退出清理**：手动加载的订单子应用用 `unloadMicroApp`，注册式客户子应用用 `unloadApplication`；先卸载子应用再清理会话，避免子应用仍挂载时主应用已跳转。
- **开发模式注意**：Vue devtools 在开发模式会注册 3 秒探测定时器，沙箱撤销后写 `window` 会报 `proxy has been revoked`；两个子应用的 `index.html` 提前提供轻量 hook 避免这个开发期噪音。

## 目录

```text
backend/
  app/main.py               FastAPI 应用、订单接口、CORS
  app/auth.py               演示登录、HMAC token 签发与校验
  app/security.py           密码 PBKDF2 哈希与校验
  app/users.py              管理员用户管理 API
  app/audit.py              审计日志写入与查询 API
  app/db.py                 PostgreSQL 连接、建表、演示数据
  app/db_admin.py           数据库浏览器 API（元数据、行、SQL）
  requirements.txt
  .pgdata/                  本地开发数据库数据（已忽略，使用 Docker 时不需要）

main-app/src/
  App.tsx                   壳、侧边栏、路由、主题、通知
  pages/HomePage.tsx
  pages/LoginPage.tsx       登录页（后端校验、localStorage 会话）
  pages/UsersPage.tsx       管理员用户管理页
  pages/DatabasePage.tsx    数据库浏览器主体
  pages/database/           行数据、结构、SQL、编辑弹窗
  micro/MicroAppHost.tsx    加载 Vue 子应用、bridge/update
  micro/AutoCustomersHost.tsx  registerMicroApps + start 自动激活客户子应用
  micro/hostStyles.ts       子应用加载框、骨架屏、错误重试样式
  micro/authFetch.ts        qiankun 自定义 fetch（附带登录 token）
  micro/appRegistry.ts      子应用入口配置（订单、客户）
  micro/bridge.ts           主应用 bridge 协议
  stores/appStore.ts        用户、主题、通知
  api/auth.ts               登录接口封装
  api/users.ts              用户管理接口封装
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

micro-customers/src/
  main.ts                   bootstrap / mount / update / unmount
  App.vue                   客户子应用外壳、主题、bridge 操作
  bridge.ts                 子应用 bridge 客户端
  router/index.ts           Vue Router（被主应用加载时 base 为 /customers）
  views/CustomerList.vue    客户列表

scripts/dev-api.mjs         启动 FastAPI（自动查找 backend/.venv）
docker-compose.yml          PostgreSQL 开发数据库
```

## 接口

| 方法 | 路径 | 作用 |
| --- | --- | --- |
| GET | `/api/health` | 健康检查 |
| POST | `/api/auth/login` | 演示登录，校验数据库 `users` 表并返回 token |
| POST | `/api/auth/refresh` | 用 refresh token 换取新的 access token 和 refresh token |
| GET | `/api/auth/me` | 携带 Bearer token 获取当前演示用户 |
| GET | `/api/users` | 用户列表（需要管理员 token） |
| POST | `/api/users` | 新增用户（需要管理员 token） |
| PATCH | `/api/users/{id}/role` | 修改用户角色（需要管理员 token） |
| PATCH | `/api/users/{id}/password` | 重置用户密码（需要管理员 token） |
| PATCH | `/api/users/{id}/name` | 修改用户姓名（需要管理员 token） |
| PATCH | `/api/users/{id}/active` | 禁用/启用用户（需要管理员 token，保留最后一个启用的管理员） |
| DELETE | `/api/users/{id}` | 删除用户（需要管理员 token，保留最后一个启用的管理员） |
| GET | `/api/audit-logs` | 查询最近审计日志（需要管理员 token） |
| GET | `/api/orders` | 订单列表（来自 PostgreSQL，需要 Bearer token） |
| GET | `/api/orders/{order_id}` | 订单详情（需要 Bearer token） |
| GET | `/api/db/tables` | 表列表和行数（需要 Bearer token） |
| GET | `/api/db/tables/{table}/structure` | 表结构（需要 Bearer token） |
| GET | `/api/db/tables/{table}/rows` | 行数据，支持分页、排序、筛选（需要 Bearer token） |
| POST | `/api/db/tables/{table}/rows` | 新增行（需要管理员 token） |
| PATCH | `/api/db/tables/{table}/rows` | 按主键更新行（需要管理员 token） |
| DELETE | `/api/db/tables/{table}/rows` | 按主键删除行（需要管理员 token） |
| POST | `/api/db/query` | 执行 SQL，`readOnly` 默认 true（需要管理员 token） |

## E2E 检查

先运行 `pnpm dev` 启动完整环境，再执行：

```bash
pnpm e2e
```

脚本会自动寻找本机 Chrome/Edge，用无头浏览器检查登录守卫、订单/数据库接口鉴权、只读角色限制、用户管理页、refresh token 刷新、用户改名/禁用/删除及审计日志、最后管理员保护、订单子应用、主题 `update`、bridge 通知、自定义 `fetch` 的 Authorization 头、`registerMicroApps` 自动激活的客户子应用、独立运行、主题/计数跨页同步、加载失败重试、退出清理，以及基于 `window.__QK_LIFECYCLE__` 的生命周期与实例缓存断言（bootstrap 只执行一次、切页 unmount、再次挂载跳过 bootstrap、退出清理后重新 bootstrap）。需要时可用 `CHROME_PATH`、`E2E_MAIN_URL`、`E2E_ORDERS_URL`、`E2E_CUSTOMERS_URL` 覆盖默认值。

## 生产部署

先构建三个应用：

```bash
pnpm build
```

产物分别是 `main-app/dist`、`micro-vue/dist` 和 `micro-customers/dist`。把三个目录放到 Nginx 的静态目录，参考 [deploy/nginx.conf](deploy/nginx.conf) 配置：

- 主应用需要 `try_files $uri $uri/ /index.html;`，否则刷新 `/orders/detail/ORD-1001` 这类深链接会 404；
- 两个子应用的服务器都要允许主应用域名跨域，并允许 `Authorization` 请求头（示例里是 `http://localhost:7099`，上线时替换成实际域名）；
- 子应用入口 HTML 建议 `no-cache`，带 hash 的静态资源可以长期缓存；
- 如果子应用部署到其他地址，构建前用 `VITE_MICRO_VUE_ENTRY`、`VITE_MICRO_CUSTOMERS_ENTRY` 覆盖入口；
- 本地也可用 `pnpm preview` 验证三个生产构建产物；
- 已用本机 Nginx 1.28.0 加载三个 `dist` 并按 `deploy/nginx.conf` 运行过 E2E，登录鉴权、子应用加载、Authorization 预检、主题/计数跨页同步和深链接 fallback 均通过。

## 下一步

验证 qiankun 预加载（prefetch）与资源请求复用：记录子应用入口和 ESM 模块的请求次数，确认自动预加载、缓存命中和重复切换时的请求去重行为。

## 知识库

- Obsidian 知识库：用 Obsidian 打开 `obsidian-vault` 文件夹，从 `00-开始这里.md` 开始。
- 文字版技术方案：`TECHNICAL_PLAN.md`。
