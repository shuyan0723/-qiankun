---
tags:
  - qiankun
  - 样式
  - CSS-in-JS
---

# 样式隔离与 CSS-in-JS

> [!tip] 先说结论
> CSS-in-JS 解决的是**类名冲突**；qiankun 的 `styleIsolation` 解决的是**微应用样式不要外泄**；iframe / Shadow DOM 解决的是**更强的隔离**。三者不是一回事。

## 样式方案怎么选

```mermaid
flowchart TD
  Q1{"主要是组件类名冲突？"}
  Q1 -->|"是"| A["CSS-in-JS / CSS Modules"]
  Q1 -->|"不是，还有全局 CSS"| Q2{"需要多强的隔离？"}
  Q2 -->|"中：只防子应用样式外泄"| B["qiankun styleIsolation<br/>CSS @scope（单向）"]
  Q2 -->|"强：主应用样式也不能影响子应用"| C["Shadow DOM / iframe"]

  classDef css fill:#e8f7ef,stroke:#0f9f6e,color:#10231b
  classDef qk fill:#f5f3ff,stroke:#7c3aed,color:#3b0764
  classDef strong fill:#fff7e6,stroke:#d97706,color:#78350f
  class A css
  class B qk
  class C strong
```

## 几种方案对比

| 方案 | 隔离能力 | 主要代价 | 适用场景 |
| --- | --- | --- | --- |
| CSS-in-JS（Emotion） | 只避免类名冲突 | 全局 CSS 仍共享；有运行时成本 | 组件样式为主、团队愿意用 JS 写样式 |
| CSS Modules | 只避免类名冲突 | 需要 CSS 文件;全局样式同样共享 | 传统 CSS 写法但按模块命名 |
| qiankun `styleIsolation` | 中：限制子应用样式影响外部（使用 CSS `@scope`，单向） | 需要浏览器支持 `@scope`；外链 CSS 需 CORS；Portal、字体、主应用样式仍有边界 | 已有大量普通 CSS 的子应用，防止样式外泄 |
| Shadow DOM | 中到强 | 弹窗/下拉 Portal、UI 库兼容、主题继承较麻烦 | 组件级强隔离 |
| iframe | 强 | 集成体验差、路由/弹窗/尺寸/通信复杂 | 第三方不可信页面、强隔离场景 |

## 当前 demo 的方案

```ts
// 加载配置
{
  sandbox: { styleIsolation: false },
}
```

```ts
// 两个应用中的样式写法
const card = css({
  padding: 18,
  borderRadius: 16,
  background: '#ffffff',
});
```

- 主应用和子应用都用 `@emotion/css` 的 `css()`；
- 两个应用都没有 `.css` 文件；
- qiankun 的 `styleIsolation` 明确关闭；
- Emotion 为每段样式生成独立类名，例如主应用 `css-xxxx`、子应用 `css-yyyy`；
- 主应用在 `main.tsx` 里用 `injectGlobal` 注入页面 reset；
- 子应用的 `injectGlobal` 只在自己的独立运行分支执行。

## CSS-in-JS 能隔离什么

| 能 | 不能 |
| --- | --- |
| 避免两个应用类名重名 | 阻止主应用的全局样式命中子应用元素 |
| 样式和组件代码放在一起 | 隔离 `body`、`html`、`:root`、`*` 等全局选择器 |
| 卸载组件时减少无用样式依赖 | 隔离第三方组件库注入的全局 CSS |
| 用 theme token 动态切换样式 | 隔离 Portal、弹窗、Toast 到 body 后的样式 |
| 让样式来源更容易追踪 | 隔离字体、CSS 变量被继承带来的影响 |

## 项目里要遵守的规则

1. 子应用不写 `body`、`html`、`:root`、`*` 等全局选择器；
2. 主应用的 reset、字体、主题变量统一由主应用管理；
3. 弹窗、下拉层尽量挂载到子应用容器内，不直接挂 `document.body`；
4. 使用第三方 UI 库前，先确认它会不会注入全局 CSS；如果会，CSS-in-JS 方案就不够；
5. 需要更强隔离时，再评估 `sandbox: { styleIsolation: true }`、Shadow DOM 或 iframe；
6. 不要用“类名唯一”当作“样式不会互相影响”的保证。

> [!warning] 一个常见误解
> `styleIsolation: false` 不代表「没有隔离思路」。当前项目是靠 CSS-in-JS + 约定来避免类名冲突；
> 但它确实不是完整样式沙箱。如果子应用需要接入已有全局样式库，那就要重新评估方案。

旧版本 qiankun 2.x 的 `experimentalStyleIsolation` / `strictStyleIsolation` 在 3.x 不再这样配置，见 [[11-2.x与3.x区别|2.x 与 3.x 区别]]。

[[00-开始这里|← 返回首页]]
