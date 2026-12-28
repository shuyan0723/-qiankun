---
tags:
  - qiankun
  - 特点
---

# qiankun 特点全景

> [!tip] 先记住
> qiankun 的定位是「**应用级运行时组合**」：把独立应用按需加载到同一个页面里，并处理生命周期、隔离、通信和加载细节。
>
> 下面列的是完整能力清单，不代表每个功能第一版都要用。

## 能力地图

```mermaid
flowchart TB
  QK["qiankun 3.1.0"] --> A["接入与运行"]
  QK --> B["隔离与健壮性"]
  QK --> C["通信"]
  QK --> D["性能与加载控制"]
  QK --> E["扩展能力"]
  A --> A1["HTML Entry / 原生 ESM / 构建插件"]
  B --> B1["JS 沙箱 / 样式隔离 / 错误与超时"]
  C --> C1["props / 回调 / update"]
  D --> D1["流式加载 / 自动预加载 / 请求缓存"]
  E --> E1["globals / plugins / 模块钩子"]

  classDef qk fill:#f5f3ff,stroke:#7c3aed,color:#3b0764
  classDef group fill:#eef0ff,stroke:#4f46e5,color:#1e1b4b
  classDef leaf fill:#f8fafc,stroke:#64748b,color:#0f172a
  class QK qk
  class A,B,C,D,E group
  class A1,B1,C1,D1,E1 leaf
```

## 接入与运行

| 特点 | 一句话理解 | 本项目 |
| --- | --- | --- |
| HTML Entry | 主应用只配置子应用 HTML 地址，不 import 子应用源码 | 用，入口 `//localhost:7101/` |
| 技术栈无关 | React 主应用可以加载 Vue、jQuery 等子应用 | 用，React + Vue 3 |
| 生命周期 | 子应用导出 `bootstrap`、`mount`、`unmount`，可选 `update` | 用，Vue 入口导出 |
| 原生 ESM | Vite 子应用直接导出 ESM 生命周期，不需要 UMD 包装 | 用 |
| Classic 脚本模式 | Webpack 4/5 子应用可走浏览器全局库模式 | 暂不用 |
| 构建插件 | 官方插件支持 Vite 5+ 和 Webpack 4/5 | 用 Vite 版 |
| `loadMicroApp` | 手动创建实例、控制挂载/卸载，返回实例句柄 | 用 |
| `registerMicroApps` + `start` | 按 URL 自动激活和卸载 | 可选用；纯路由场景更省代码 |
| 局部嵌入 | 子应用可挂到页面任意容器，不必占满整页 | 目标是订单页内容区域 |
| 多实例 | 同一页面可以同时运行多个应用实例 | 第二阶段拆第二个子应用时用 |
| 实例缓存 | 卸载后的实例会保留一段时间，再挂载时复用 | 用默认行为 |
| 独立开发/构建/部署 | 每个应用有自己的 dev server 和构建产物 | 用 |
| 子应用独立运行 | 直接访问子应用地址也能正常工作 | 用，7101 可直接打开 |
| React / Vue 绑定 | `@qiankunjs/react`、`@qiankunjs/vue` 封装 `<MicroApp>` | 暂不用，先用核心 API |

## 隔离与健壮性

| 特点 | 一句话理解 | 本项目 |
| --- | --- | --- |
| JS 沙箱 | 给子应用独立的 window 视图，隔离全局变量 | 用，默认开启 |
| CSS 隔离 | `styleIsolation: true` 时用 CSS `@scope` 限制子应用样式外泄 | 关闭，CSS-in-JS 代替 |
| 全局错误处理 | `addErrorHandler`、`removeErrorHandler` | 目标项目接入 |
| 加载超时 | 每个应用单独配置 `loadTimeout` | 目标项目设置 15 秒 |
| 实例销毁 | `unload()`、`unloadMicroApp()` 销毁缓存实例 | 退出登录等场景 |
| 兼容性检查 | `isRuntimeCompatible()` 检查浏览器能力 | 上线前可选 |
| 错误类型 | `QiankunError`、`LoadAppTimeoutError` 等可按错误码处理 | 可选 |

## 通信

| 特点 | 一句话理解 | 本项目 |
| --- | --- | --- |
| props | 主应用挂载时传数据、回调、接口给子应用 | 目标项目传 bridge |
| 回调 | 子应用调用主应用传下来的函数上报事件 | 目标项目用 notify/emit |
| update | 子应用导出 update 后，主应用可以更新 props 而不重新挂载 | 目标项目用于主题/用户变化 |
| 主应用 store | 共享状态由主应用管理，再通过精简接口交给子应用 | 推荐做法 |
| 不再提供 | qiankun 3 移除 `initGlobalState`、`onGlobalStateChange`、`setGlobalState` | 不照抄 2.x 写法 |

> [!warning] 当前最小 demo
> 没有传任何业务 props，也没有回调。主应用和子应用之间只有 qiankun 必需的 `container`，**不是业务通信**。
> 详见 [[07-通信机制|通信机制]]。

## 性能与加载控制

| 特点 | 一句话理解 |
| --- | --- |
| 流式 HTML Entry | 入口 HTML 边下载边渲染，不必等整份 HTML 完成 |
| 自动预加载 | qiankun 3 自动预加载微应用资源，旧的 `prefetchApps` 标记 deprecated |
| 自定义 fetch | 可给入口和模块请求加鉴权头、Cookie 或代理 |
| 请求去重、缓存、有限重试 | 加载器内置的资源请求处理 |
| `loadTimeout` | 控制加载阶段最长等待时间 |
| `streamTransformer` | 高级：转换 HTML 流 |
| `nodeTransformer` | 高级：处理进入 DOM 前的 script/link/style 节点 |

## 扩展能力

| 能力 | 用途 |
| --- | --- |
| `sandbox.globals` | 给单个子应用注入专属全局变量，不污染真实 window |
| `sandbox.plugins` | 注册自定义隔离插件，参与加载、挂载、卸载、销毁 |
| 模块钩子 `resolveHook` / `importHook` / `loadHook` | 自定义 ESM 模块解析与加载 |
| `cspNonce` | CSP 场景下给动态资源加 nonce |
| `sandbox: false` | 兼容无法在代理 window 中运行的老应用，但会失去 JS 隔离 |

## 边界

- 隔离是 JS 全局环境级别的，不是 iframe 级别；
- DOM、`localStorage`、Cookie、IndexedDB、网络请求和主线程仍然共享；
- `styleIsolation` 是单向隔离，主应用的全局样式仍可能命中子应用元素；
- CSS-in-JS 只防类名冲突，不防全局选择器和第三方全局 CSS；
- 多个子应用可能重复打包公共依赖；
- 独立部署不等于不用协作，接口协议和公共规范仍要统一；
- 小程序、iframe、Module Federation 解决的是不同问题，不能简单互相替代。

## 写到技术方案里的取舍

- **加载 API**：用 `loadMicroApp`，因为要在 React 路由里控制登录、加载态、错误处理和重试；
- **JS 沙箱**：保持开启，不设 `sandbox: false`；
- **CSS**：用 Emotion CSS-in-JS，设置 `styleIsolation: false`；
- **通信**：先定义 bridge，后续按需引入；不使用已移除的全局状态 API；
- **性能**：流式加载、自动预加载、请求缓存先用默认；`loadTimeout` 和错误处理主动接入；
- **扩展**：`plugins`、模块钩子、Node/Stream Transformer 暂时不用。

接着看 [[04-加载与生命周期|加载与生命周期]]；2.x 教程差异见 [[11-2.x与3.x区别|2.x 与 3.x 区别]]。

[[00-开始这里|← 返回首页]]
