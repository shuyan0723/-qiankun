---
tags:
  - qiankun
  - 总览
aliases:
  - 一图看懂
---

# 一图看懂 qiankun

> [!tip] 一句话
> React 主应用负责「壳」和调度，Vue 子应用负责自己的业务页面，qiankun 在运行时把子应用加载并挂载到主应用的容器里。

## 原理全景图

```mermaid
flowchart LR
  subgraph HOST["React 主应用 · 7099"]
    direction TB
    H1["路由 /orders/*"] --> H2["MicroAppHost<br/>容器 div"]
    H3["登录 · 菜单 · 布局"]
  end

  subgraph QK["qiankun 3 运行时"]
    direction TB
    Q1["loadMicroApp"] --> Q2["加载 HTML Entry"]
    Q2 --> Q3["创建 JS 沙箱"]
    Q3 --> Q4["调度生命周期"]
  end

  subgraph CHILD["Vue 3 子应用 · 7101"]
    direction TB
    V1["bootstrap / mount"] --> V2["订单列表 / 订单详情"]
  end

  H2 --> Q1
  Q4 -->|"mount(props)"| V1
  V2 -->|"渲染到 container"| H2

  style HOST fill:#f8faff,stroke:#c7d2fe,color:#1e1b4b
  style QK fill:#faf5ff,stroke:#ddd6fe,color:#3b0764
  style CHILD fill:#f0fdf7,stroke:#bbf7d0,color:#10231b

  classDef host fill:#eef0ff,stroke:#4f46e5,color:#1e1b4b
  classDef runtime fill:#f5f3ff,stroke:#7c3aed,color:#3b0764
  classDef child fill:#e8f7ef,stroke:#0f9f6e,color:#10231b
  class H1,H2,H3 host
  class Q1,Q2,Q3,Q4 runtime
  class V1,V2 child
```

## 图中的角色

| 图中的部分 | 技术世界里的角色 | 负责什么 |
| --- | --- | --- |
| H1、H2、H3 | React 主应用（壳） | 登录、菜单、布局、路由、权限、决定何时加载子应用 |
| Q1 ～ Q4 | qiankun 运行时 | 请求子应用入口、创建沙箱、执行生命周期 |
| V1、V2 | Vue 子应用 | 自己的页面、路由、状态、接口和样式 |
| container | 主应用提供的 DOM 容器 | 子应用界面最终显示的位置 |

> [!note] 当前最小 demo 对应哪里
> - 还没有 H1 路由，主应用在页面打开时直接调用 `loadMicroApp`
> - Q1 ～ Q4 就是 `main-app/src/App.tsx` 里的 `loadMicroApp + mountPromise`
> - V1、V2 是 `micro-vue`：标题、计数器按钮和生命周期
> - 目标项目的路由、订单页在 [[08-技术方案|技术方案]] 里

## 生命周期只记 4 个动作

| 动作 | 什么时候发生 | 在本项目里做什么 |
| --- | --- | --- |
| `bootstrap` | 子应用代码第一次加载后，只执行一次 | 可以做与用户无关的初始化 |
| `mount` | 每次挂载到页面时 | 创建 Vue 实例，渲染到 `props.container` |
| `update` | 主应用调用 `instance.update(props)` 时 | 用新的 props 更新页面，不重新 mount |
| `unmount` | 离开页面或手动卸载时 | 销毁 Vue 实例，清理定时器、订阅和 DOM |

详细的时序和状态见 [[04-加载与生命周期|加载与生命周期]]。

> [!warning] 三个容易混淆的点
> 1. **目录平级 ≠ 不是微前端**：`main-app` 和 `micro-vue` 在仓库里是同级目录，但页面运行时是嵌套关系。
> 2. **用了 Vue 子应用 ≠ 有业务通信**：当前只传了 `container`，Vue 的计数器不会传回 React。
> 3. **CSS-in-JS ≠ 完全样式隔离**：它解决类名冲突，不隔离全局 CSS。

[[00-开始这里|← 返回首页]] · 下一篇：[[02-微前端与qiankun|微前端与 qiankun]]
