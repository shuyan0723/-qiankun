# 技术方案：qiankun 微前端管理后台

> 技术栈：React 19 主应用 + Vue 3.5 子应用 + qiankun 3.1.0 + Vite + TypeScript + Emotion CSS-in-JS。
> 当前仓库已经有一个最小可运行 demo；本方案说明如何把它升级成一个“能实际使用、能展示微前端价值”的项目。
>
> 配套 Obsidian 知识库：用 Obsidian 打开 `obsidian-vault` 文件夹，从 `00-开始这里.md` 开始阅读。

## 1. 先给结论

建议做一个**运营管理后台**：

- **React 主应用**负责登录、侧边栏、顶栏、路由、权限、主题、全局错误处理、微应用加载容器；
- **Vue 3 子应用**负责一个完整业务模块，例如“订单管理”（订单列表 + 订单详情）；
- **加载方式**：React 路由驱动 + `loadMicroApp`，由业务代码控制加载、卸载、加载中、失败重试；
- **样式**：两个应用都用 Emotion CSS-in-JS，qiankun 的 `styleIsolation` 关闭，JS 沙箱保持开启；
- **第一阶段只做一个 Vue 子应用**，把业务模块做完整；第二阶段再拆第二个 Vue 子应用，用来验证多子应用和独立部署。

第一版不要做：真实后端、复杂权限、多个子应用、大量 UI 组件库、可配置化微应用注册中心。这些会掩盖 qiankun 本身要解决的问题。

## 2. 项目定位与页面规划

### 2.1 架构

```text
浏览器
└─ React 主应用 shell（localhost:7099）
   ├─ 登录页、布局、菜单、路由守卫、主题、用户状态
   ├─ /            React 首页
   ├─ /orders/*    通过 loadMicroApp 挂载 Vue 子应用
   │  └─ Vue 3 子应用（localhost:7101）
   │     ├─ /        订单列表
   │     └─ /detail/:id  订单详情
   └─ /login、/404   React 页面
```

### 2.2 页面与功能

| 地址 | 所属应用 | 功能 |
| --- | --- | --- |
| `/login` | React 主应用 | 模拟登录，保存 token 和用户信息 |
| `/` | React 主应用 | 首页/工作台 |
| `/orders`、`/orders/detail/:id` | Vue 订单子应用 | 订单列表、订单详情，独立 Vue Router |
| `/404`、无权限页 | React 主应用 | 兜底页面 |
| 第二阶段：`/customers/*` | 第二个 Vue 子应用 | 演示多个微应用、独立构建与部署 |

### 2.3 技术栈

| 范围 | 技术 |
| --- | --- |
| 主应用 | React 19、React Router 7、Emotion、TypeScript、Vite 8、qiankun 3.1.0 |
| 子应用 | Vue 3.5、Vue Router 4、Pinia、Emotion、TypeScript、Vite 8、`@qiankunjs/bundler-plugin` |
| 工程 | pnpm workspace、concurrently、原生 ESM |
| 开发端口 | 主应用 7099；订单子应用 7101；第二阶段客户子应用 7102 |

## 3. qiankun 3 特点清单

下面列的是能力清单，不代表每个都必须使用；最后一列是在本项目中的取舍。

### 3.1 接入与运行

| 特点 | 说明 | 本项目怎么用 |
| --- | --- | --- |
| HTML Entry | 主应用只保存子应用 HTML 地址，运行时加载其 JS/CSS，不 import 子应用源码 | 主应用配置 `//localhost:7101/` |
| 技术栈无关 | 主应用 React，子应用 Vue 3；老项目 jQuery 也可以按 HTML Entry 接入 | React + Vue 3 |
| 原生 ESM 生命周期 | 子应用直接导出 `bootstrap`、`mount`、`unmount`，Vue 入口不挂到 window | Vue 子应用导出生命周期 |
| UMD / CommonJS 等传统接入 | 通过 Webpack 插件走 Classic 脚本模式，适合老项目 | 第一阶段不用 |
| Vite / Webpack 构建支持 | 官方 `@qiankunjs/bundler-plugin` 同时提供 Vite 和 Webpack 插件 | 两个应用都用 Vite 插件 |
| `loadMicroApp` | 手动创建、挂载、卸载微应用实例，返回实例句柄 | React 路由页面中使用 |
| `registerMicroApps` + `start` | 按 URL 自动激活/卸载，`activeRule` 驱动 | 可选；纯 URL 路由场景可用 |
| 局部嵌入 | 子应用可以挂到页面任意容器，不必占满整个页面 | 挂到订单页面的内容容器 |
| 多实例 | 同一页面可挂载多个应用；不同容器可用不同实例 | 第二阶段做两个子应用时使用 |
| 已卸载实例缓存复用 | 再次挂载同名应用会复用已卸载实例，不会重复执行 `bootstrap` | 离开订单页再进入时复用 |
| 独立开发、独立构建、独立部署 | 子应用有自己的 dev server、构建配置、发布产物 | 保留两个独立应用 |
| 子应用独立运行 | 直接访问子应用地址也能工作 | `http://localhost:7101` |
| React / Vue 官方绑定 | `@qiankunjs/react`、`@qiankunjs/vue` 提供 `<MicroApp>` 封装 | 可选；核心模式仍直接用 `loadMicroApp` |

### 3.2 隔离与健壮性

| 特点 | 说明 | 本项目怎么用 |
| --- | --- | --- |
| JS 沙箱 | qiankun 3 基于 Proxy 隔离膜 / Compartment，给子应用独立 window 视图，隔离全局变量 | 默认开启，不设 `sandbox: false` |
| CSS 样式隔离 | 通过 `sandbox.styleIsolation: true` 使用浏览器原生 CSS `@scope`，是单向隔离 | 关闭；样式隔离用 Emotion 唯一类名 |
| 全局错误处理 | `addErrorHandler`、`removeErrorHandler` 监听加载/挂载/资源错误 | 主应用做日志、兜底页 |
| 加载超时 | 每个应用单独配置 `loadTimeout` | 订单子应用设置 15 秒 |
| 实例销毁 | `microApp.unload()`、`unloadMicroApp(name)` 可销毁缓存实例 | 退出登录或需要强制刷新时使用 |
| 兼容性检查 | `isRuntimeCompatible()` 检查运行环境 | 上线前可选检查 |

### 3.3 通信

| 特点 | 说明 | 本项目怎么用 |
| --- | --- | --- |
| props | 主应用通过 `loadMicroApp` 的 `props` 传数据、回调、接口 | 传 `bridge`（鉴权、通知等） |
| 回调 | 子应用调用主应用传入的函数上报事件 | 订单提交成功后通知主应用 |
| `update` | 子应用导出 `update` 后，主应用可以无重新挂载地更新 props | 主题、用户信息变化时使用 |
| 主应用状态容器 | 多个应用共享的状态放在主应用，通过精简接口传给子应用 | 登录用户、主题、token |
| 注意 | qiankun 3 **移除了** `initGlobalState`、`onGlobalStateChange`、`setGlobalState` | 不照抄 2.x 全局状态写法 |

qiankun 不负责“自动共享 store”。状态归属和数据流需要项目自己设计，推荐主应用持有唯一数据源。

### 3.4 加载性能与资源控制

| 特点 | 说明 | 本项目怎么用 |
| --- | --- | --- |
| 流式 HTML Entry | 入口 HTML 按块到达时逐步渲染，不必等整份 HTML 下载完 | 使用默认流式加载 |
| 自动预加载 | qiankun 3 官方说明改为自动预加载，旧 `prefetchApps` 已标记 deprecated | 使用默认机制，不手动配置 |
| 自定义 `fetch` | 给入口请求、模块请求加鉴权头、Cookie 或代理 | 接入真实后端时按需使用 |
| 请求去重、缓存、有限重试 | 加载器会处理资源请求，减少重复加载 | 使用默认行为 |
| `loadTimeout` | 控制 HTML 加载阶段的最长等待时间 | 设置 15 秒 |
| `streamTransformer` / `nodeTransformer` | 流式 HTML 转换、节点级转换，属于高级扩展 | 第一阶段不用 |

### 3.5 扩展能力

- 沙箱 `globals`：给单个子应用注入专用全局变量，不污染真实 `window`；
- 沙箱 `plugins`：自定义隔离插件，参与加载、挂载、卸载和销毁生命周期；
- 模块钩子：`resolveHook`、`importHook`、`loadHook`，用于自定义 ESM 解析/加载；
- `streamTransformer`、`nodeTransformer`：定制入口 HTML/资源节点处理；
- `cspNonce`：CSP 场景下给动态插入的资源加 nonce。

这些能力大多属于高级用法，第一版保持简单，等实际遇到兼容或安全需求时再引入。

### 3.6 必须知道的边界

- 沙箱主要隔离 JS 全局变量，不隔离 DOM、`localStorage`、Cookie、IndexedDB、网络请求和主线程；
- 子应用卡死主线程，主应用也会卡；
- `styleIsolation` 不阻止主应用全局样式影响子应用，Portal、字体、CSS 变量也有边界；
- CSS-in-JS 只解决类名冲突，不隔离 `body`、`html`、第三方全局 CSS 和 Portal；
- 多个子应用可能重复打包 Vue/React 等依赖，体积和控制台复杂度会上升；
- 组件库、公共组件库、接口协议仍需要团队间约定，独立部署不等于完全独立。

### 3.7 2.x 与 3.x 的关键区别

| 场景 | 2.x 常见写法 | 3.1.0 |
| --- | --- | --- |
| 全局状态 | `initGlobalState` 等 | 已移除，改用主应用 store + props/回调 |
| 推荐加载方式 | `registerMicroApps` 较常见 | 优先 `loadMicroApp`，路由自动激活仍可用 `registerMicroApps` |
| Vite 子应用 | 社区插件，UMD 方案较常见 | 官方 Vite/Webpack 构建插件，原生 ESM |
| 样式隔离 | `experimentalStyleIsolation` / `strictStyleIsolation` | `sandbox.styleIsolation`，基于 CSS `@scope` |
| 预加载 | `start({ prefetch })` | 自动预加载，旧 API 标记 deprecated |

## 4. 工程结构

```text
main-app/
  src/
    main.tsx
    App.tsx
    router/index.tsx
    layout/AppLayout.tsx
    pages/LoginPage.tsx
    pages/DashboardPage.tsx
    pages/NotFoundPage.tsx
    micro/appRegistry.ts
    micro/MicroAppHost.tsx
    micro/bridge.ts
    stores/authStore.ts
    styles/tokens.ts
  vite.config.ts

micro-vue/
  src/
    main.ts
    App.vue
    router/index.ts
    views/OrderList.vue
    views/OrderDetail.vue
    stores/order.ts
    api/orders.ts
    styles/tokens.ts
    env.d.ts
  vite.config.ts
```

`micro-vue` 是业务子应用的初始目录。后续如果做第二个子应用，可以复制这一套结构，命名例如 `micro-customers`，并分配独立的端口和构建配置。

接口类型（例如 `MicroBridge`）第一阶段可以两边各写一份；项目稳定后，建议抽成一个只包含 TypeScript 类型和常量的 workspace 包，作为通信契约，避免两边字段漂移。

## 5. 关键实现设计

### 5.1 主应用路由与 MicroAppHost

主应用只负责壳和调度，业务页面由子应用渲染。

```tsx
<Route
  path="/orders/*"
  element={
    <RequireAuth>
      <MicroAppHost appKey="orders" />
    </RequireAuth>
  }
/>
```

`main-app/src/micro/appRegistry.ts` 维护子应用入口：

```ts
export const microApps = {
  orders: {
    name: 'vue-orders',
    entry: import.meta.env.VITE_ORDERS_ENTRY ?? '//localhost:7101/',
  },
};
```

`MicroAppHost` 的核心逻辑：

```tsx
function MicroAppHost({ appKey }: { appKey: keyof typeof microApps }) {
  const app = microApps[appKey];
  const containerRef = useRef<HTMLDivElement>(null);
  const instanceRef = useRef<MicroApp | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const instance = loadMicroApp(
      {
        name: app.name,
        entry: app.entry,
        container,
        props: { bridge: currentBridge },
      },
      { sandbox: { styleIsolation: false }, loadTimeout: 15_000 },
    );
    instanceRef.current = instance;
    instance.mountPromise.catch(handleLoadError);

    return () => {
      void instance.unmount().catch(handleUnmountError);
    };
  }, [app.name, app.entry]);

  return <div ref={containerRef} />;
}
```

注意事项：

- **容器只交给 qiankun**，不要在同一个元素里再渲染 React 占位内容，否则子应用挂载后可能出现 DOM 删除冲突；
- 加载中、加载失败、重试按钮要渲染在容器**外面**，可以用单独的 overlay 或状态区域；
- `useEffect` 的依赖不要放 `location`，否则子应用内部路由变化可能触发重复加载；
- 关闭加载失败的 Promise 拒绝，不要让未处理异常冒到全局；
- React 开发环境的 `<StrictMode>` 会重复执行 effect，需要显式处理幂等，或者像当前 demo 一样先不使用 StrictMode。

### 5.2 路由与子应用 base

| 应用 | 路由 | 说明 |
| --- | --- | --- |
| React 主应用 | `/orders/*` | 渲染 `MicroAppHost` 容器 |
| Vue 子应用被加载时 | `base = /orders` | 子应用 `/` → `/orders/`；`/detail/1` → `/orders/detail/1` |
| Vue 子应用独立运行时 | `base = /` | 自己开发时访问 `/`、`/detail/1` |

```ts
// micro-vue/src/router/index.ts
const base = window.__POWERED_BY_QIANKUN__ ? '/orders' : '/';

const router = createRouter({
  history: createWebHistory(base),
  routes: [
    { path: '/', component: OrderList },
    { path: '/detail/:id', component: OrderDetail },
  ],
});
```

- 主应用菜单链接到 `/orders`；
- 子应用内部用 Vue Router 的 `router.push` 跳转；
- 刷新 `/orders/detail/1` 时，主应用服务器要返回主应用 `index.html`，主应用路由匹配 `/orders/*` 后再加载 Vue 子应用；
- 子应用生产服务器也要处理自身路由的 `history fallback`。

### 5.3 通信设计：Bridge 接口

不要让子应用直接访问主应用的 React store、组件或路由对象；只传一个精简、稳定的 bridge。

```ts
// 主应用定义，子应用按同样的契约实现类型
export type MicroBridge = {
  getUser: () => { id: string; name: string; roles: string[] } | null;
  getToken: () => string | null;
  notify: (message: string, type?: 'success' | 'error') => void;
  navigate: (path: string) => void;
  emit: (event: { type: string; payload?: unknown }) => void;
};
```

传递方式：

```ts
props: {
  bridge,
  theme, // 初始主题
}
```

主应用行为：

- `bridge` 的方法是读取当前 store 的函数，避免传一个会过期的数据快照；
- 主题、语言等数据变化时，用 `instance.update?.({ bridge, theme })` 传完整新快照；
- 子应用发事件时，主应用用 `notify`、`emit` 做全局提示、日志或刷新菜单；
- 子应用必须在 `unmount` 时取消外部订阅、清理定时器，不留下对主应用对象的引用。

推荐的数据流：

```text
主应用 authStore ──getToken/getUser──> bridge ──props──> Vue 子应用
主应用 theme ──instance.update(props)──> Vue 子应用 update()
Vue 子应用 ──bridge.notify/emit──> 主应用提示、日志、状态更新
```

约定：

- 共享状态只属于主应用，子应用通过接口读写，不复制一份“全局 store”；
- 不要用 `window` 挂变量做通信，开启沙箱后它不可靠，也容易泄漏；
- 接口多了以后，把 `MicroBridge` 抽到共享类型包；
- qiankun 3 不再提供 `initGlobalState`，看到 2.x 教程里的这几个 API 直接忽略。

### 5.4 CSS-in-JS 方案

当前 demo 已有基础：

- 主应用和子应用都使用 `@emotion/css` 的 `css({...})`，生成唯一类名；
- 主应用在 `main.tsx` 通过 `injectGlobal` 注入页面 reset；
- 子应用被 qiankun 加载时不注入页面级 reset，只有独立运行分支注入；
- qiankun 加载配置用 `sandbox: { styleIsolation: false }`，不依赖它的样式作用域；
- 两个应用都没有 `.css` 文件。

项目化后保持这些规则：

1. 子应用不要写 `body`、`html`、`:root`、`*` 这种全局选择器；
2. 弹窗、下拉菜单尽量避免挂到 `document.body`，如果必须挂，要单独处理样式；
3. 主应用的全局 reset、字体和主题变量统一由主应用管理；
4. 如果引入 Element Plus、Ant Design 等会注入全局 CSS 的组件库，CSS-in-JS 就不足以隔离，需要重新评估 `styleIsolation` 或选择样式中性的组件方案；
5. 设计 token（颜色、圆角、字号）先在各应用内维护，等稳定后再考虑共享；
6. 要记住 CSS-in-JS 不是强隔离：它解决类名冲突，不解决全局规则和主应用样式穿透。

### 5.5 加载、错误与鉴权

加载过程中的状态建议设计成：

```text
loading → mounted
loading → error → 重试 → loading
```

- loading：在 qiankun 容器外层显示骨架屏或加载提示；
- error：显示错误页和“重试”按钮，`loadTimeout` 默认不超过 15 秒；
- 卸载：调用 `instance.unmount()`，失败时记录日志；
- 全局：注册 `addErrorHandler` 统一上报；页面级还可以加 React Error Boundary；
- 不需要时 `unmount` 即可；退出登录、需要彻底清理时再用 `unload()` 或 `unloadMicroApp()`。

鉴权建议：

- 登录后主应用保存 token 和用户信息；
- `MicroAppHost` 只对已登录用户渲染；
- 通过 bridge 的 `getToken()` 给子应用 API 请求加 Authorization；
- token 变化时，用 `update` 通知子应用，或者让 bridge 方法实时读取；
- 不把真实敏感信息注入 `window` 或全局变量。

### 5.6 部署方案

开发：

- 主应用 `localhost:7099`；
- 订单子应用 `localhost:7101`；
- 可选客户子应用 `localhost:7102`。

构建产物：

```text
main-app/dist/
micro-vue/dist/
```

入口配置：

```ts
const ordersEntry =
  import.meta.env.VITE_ORDERS_ENTRY ?? '//localhost:7101/';
```

生产环境建议：

- 主应用、子应用可以部署到不同域名或不同 CDN；
- 子应用入口配置按环境变量注入，不要写死在代码里；
- 子应用服务器/CDN 必须允许主应用域名跨域请求 HTML、JS、CSS、字体和图片；
- 主应用和子应用都要配置 SPA history fallback；
- 入口 HTML 不建议强缓存，资源文件可以按 hash 长缓存；
- 子应用发布新版本时，先确认入口 HTML 已更新，再清理 CDN 缓存；
- 子应用不可用时，主应用显示重试/降级页，不影响主应用其他区域。

`@qiankunjs/bundler-plugin` 会自动给生产入口 script 加 `entry` 属性并保留生命周期导出；**开发环境 CORS 头不会自动带到生产**，上线前要单独验证。

## 6. 分阶段实施计划

### 阶段 0：当前最小 demo（已完成）

- React 主应用用 `loadMicroApp` 挂载 Vue 子应用；
- 主应用可卸载 / 重新挂载；
- Vue 子应用有本地计数、独立运行模式；
- Emotion CSS-in-JS + JS 沙箱开启。

### 阶段 1：主应用壳

- 接入 React Router；
- 加登录页、布局、侧边栏、用户信息、退出登录；
- 加 `RequireAuth` 路由守卫；
- 加 `/orders/*` 路由和 `MicroAppHost` 骨架；
- 先显示占位，不接真实订单页面。

验收：访问 `/orders` 会走主应用路由和鉴权；刷新不 404；主应用样式正常。

### 阶段 2：Vue 订单模块

- 添加 Vue Router，base 按运行环境切换；
- 订单列表页（表格式列表、查询、分页可先用 mock 数据）；
- 订单详情页（路由参数 `:id`）；
- 独立访问 7101 和主应用内访问都正常；
- 样式全部用 Emotion。

验收：主应用菜单能进入订单页；子应用内部能列表 ↔ 详情跳转；刷新深链接正常；直接打开 7101 正常。

### 阶段 3：通信与状态

- 定义 `MicroBridge`；
- 页面里显示当前用户、主题；
- 子应用调用 `bridge.notify` 弹提示；
- 主应用切换主题时通过 `update` 更新子应用；
- 子应用卸载时清理订阅。

验收：主应用和子应用双向通信正常；主题切换不重新挂载；子应用卸载后无定时器/监听器残留。

### 阶段 4：加载与错误兜底

- 外层骨架屏；
- 加载失败页 + 重试；
- 配置 `loadTimeout`；
- 接入 `addErrorHandler`（只做日志或统一提示）；
- 写一份 E2E 检查脚本。

验收：停掉 7101 时主应用不白屏，有错误页和重试；恢复后能重新加载。

### 阶段 5：多应用与部署（可选）

- 复制一个 Vue 子应用，例如客户管理，端口 7102；
- `appRegistry` 配置两个入口；
- 两个菜单都能切换；
- 构建后使用 `vite preview` 或 Nginx 验证生产加载；
- 配置跨域、history fallback、入口环境变量。

验收：两个子应用同时被正确加载、卸载和切换；任何一个挂掉不影响另一个；线上入口可按环境替换。

## 7. 开发与使用方式

### 日常开发

```bash
pnpm install
pnpm dev
```

- 主应用：`http://localhost:7099`
- 订单子应用：`http://localhost:7101`

开发子应用时可以单独打开 7101，不依赖主应用；联调时通过主应用菜单进入 `/orders`。

### 新增一个子应用的步骤

1. 新建 pnpm workspace 子包，例如 `micro-customers`；
2. 在 `vite.config.ts` 里加 `qiankun()` 插件，指定独立端口（7102）；
3. 入口导出 `bootstrap`、`mount`、`unmount`，如需更新再导出 `update`；
4. 在 `mount(props)` 的 `props.container` 内挂载 Vue；
5. 在主应用 `appRegistry` 增加入口配置；
6. 主应用加菜单和路由；
7. 生产环境配置 CORS、history fallback 和入口地址。

### 构建

```bash
pnpm build
pnpm preview
```

生产环境通过环境变量覆盖入口：

```powershell
$env:VITE_ORDERS_ENTRY = 'https://orders.example.com/'
pnpm build
```

## 8. 验收清单

- [ ] 主应用登录、退出、路由守卫正常
- [ ] `/orders` 能加载 Vue 子应用，页面出现在 React 主应用布局内
- [ ] Vue 子应用列表/详情路由可跳转，刷新深链接不 404
- [ ] 直接访问 7101，子应用能独立运行
- [ ] 主应用可以卸载并重新挂载子应用
- [ ] 重新挂载后 `bootstrap` 不重复执行
- [ ] 主应用与子应用之间 props/回调/update 通信正常
- [ ] 主题切换不触发子应用重新 mount
- [ ] 样式无串扰，subapp 没有全局 CSS
- [ ] 停掉子应用时主应用显示错误兜底并能重试
- [ ] 生产构建预览下，子应用能从独立地址加载
- [ ] 新增第二个子应用时不需要修改已有子应用的业务代码

## 9. 不建议做的事

- 一开始就上真实后端、复杂 RBAC、很多子应用和完整 UI 库；
- 为共享状态重新引入 2.x 的 `initGlobalState`，或者用 `window` 挂变量；
- 把所有状态都塞进主应用 store，子应用自己的页面状态仍应由子应用管理；
- 在 qiankun 容器里混着渲染 React 内容；
- 认为 JS 沙箱和 CSS-in-JS 能提供 iframe 级别隔离；
- 只在一个仓库里跑两个 dev server，却没有真正验证生产构建、跨域和独立部署。

## 10. 参考

- [qiankun 官方文档](https://qiankun.umijs.org/)
- [loadMicroApp](https://qiankun.umijs.org/zh-CN/api/load-micro-app)
- [应用配置 AppConfiguration](https://qiankun.umijs.org/zh-CN/api/configuration)
- [应用间共享状态与通信](https://qiankun.umijs.org/zh-CN/cookbook/communicate-between-apps)
- [接入 Vite 应用](https://qiankun.umijs.org/zh-CN/cookbook/prepare-a-vite-app)
