---
name: lighthouse-opportunities
description: >
  Lighthouse Performance 分析决策规则。用于从 Lighthouse CLI 的 Opportunities 和 Diagnostics 中筛选
  Performance Top 问题，判断影响指标、优先级、证据和处理方向。Best Practices 扣分项见
  lighthouse-best-practices.md。
metadata:
  type: reference
  parent: perf-optimizer
  version: "3.0"
---

# Lighthouse Performance 分析规则

本文件用于把 Lighthouse CLI 输出的 **Opportunities** 和 **Diagnostics** 转成性能优化流程里的
Top 问题候选。目标不是解释所有审计项，而是帮助后续步骤判断：**哪个问题最值得处理、证据是什么、是否可由当前项目修复**。

Best Practices 扣分项不要在本文件展开，见 [lighthouse-best-practices.md](lighthouse-best-practices.md)。

## 输入来源

只基于实际测量数据分析，不要凭经验编造问题。

优先使用：

- `scripts/parse-lighthouse.js` 的输出摘要
- Lighthouse JSON 中的 `audits`
- `details.type === "opportunity"` 的 audit
- 关键 Diagnostics audit
- Chrome DevTools MCP trace insight（如果已采集），如 `LCPBreakdown`、`RenderBlocking`、`Cache`、`NetworkDependencyTree`

## 输出目标

为 `round-N.md` 的「Top 问题」和 Step 4 的优化建议表提供候选项。

每个候选项必须包含：

| 字段 | 要求 |
|------|------|
| 指标 | `FCP` / `LCP` / `TBT` / `SI` / `CLS`，必要时可写多个 |
| 优先级 | 高 / 中 / 低 |
| 问题 | 一句话描述真实瓶颈 |
| 证据 | audit id/title、资源 URL、`overallSavingsMs`、trace insight 或节点信息 |
| 处理方向 | 做什么，不写具体代码 |
| 可控性 | 项目可处理 / 需外部协作 / 暂不可处理 |

用于记录时压缩为：

```markdown
| # | 指标 | 优先级 | 问题 | 证据 | 处理方向 |
|---|------|--------|------|------|----------|
```

每轮只进入 Top 问题的前 3 项。其余细节保留在 Lighthouse JSON 或 trace 数据中。

## 优先级规则

先看指标是否未达标，再看预估收益和可控性。

| 优先级 | 判定规则 |
|--------|----------|
| 高 | 影响未达标的 LCP/TBT/CLS，且 `overallSavingsMs >= 500ms`；或阻塞首屏关键资源；或一个问题同时影响多个未达标指标 |
| 中 | `100ms <= overallSavingsMs < 500ms`；或影响未达标指标但收益不明确；或 Diagnostics 指向明确可修的问题 |
| 低 | `overallSavingsMs < 100ms`；或对应指标已达标；或修复成本高但收益小 |

Diagnostics 通常没有稳定的 `overallSavingsMs`。这类问题按影响面排序：

1. LCP 关键路径和渲染阻塞
2. TBT/主线程长任务
3. 总传输体积和缓存浪费
4. DOM 规模和第三方脚本

## 可控性规则

| 可控性 | 判断 |
|--------|------|
| 项目可处理 | 项目源码、构建配置、静态资源、依赖引入方式、懒加载策略可修改 |
| 需外部协作 | CDN 缓存头、服务器压缩、HTTP/2/3、后端 TTFB、第三方资源策略需要后端/运维/供应商处理 |
| 暂不可处理 | 第三方脚本内部实现、不可替换的外部服务、产品策略要求保留的阻塞资源 |

对不可控或需协作的问题，不要强行输出前端代码方案；记录为遗留问题或外部协作项。

## 常见 Performance Audits

### 渲染阻塞资源

- 常见 audit id：`render-blocking-resources`
- 常见标题：`Eliminate render-blocking resources`
- 主要影响：`FCP`、`LCP`
- 证据：阻塞 CSS/JS URL、预估节省时间、`RenderBlocking` insight
- 处理方向：内联关键 CSS、延迟非关键 CSS、脚本使用 `defer`/`async`、减少首屏同步依赖
- 可控性：项目 HTML、入口脚本和构建配置通常可处理；第三方 CDN 注入脚本可能需外部协作

### 未使用 JavaScript

- 常见 audit id：`unused-javascript`
- 常见标题：`Reduce unused JavaScript`
- 主要影响：`TBT`、`LCP`、`SI`
- 证据：JS URL、未使用字节数、预估节省时间
- 处理方向：路由级懒加载、组件级动态导入、大库按需引入、延迟第三方脚本
- 可控性：项目代码和依赖引入方式通常可处理；第三方脚本是否可延迟需看业务约束

### 未使用 CSS

- 常见 audit id：`unused-css-rules`
- 常见标题：`Reduce unused CSS`
- 主要影响：`FCP`、`LCP`
- 证据：CSS URL、未使用字节数、预估节省时间
- 处理方向：UI 库按需引入、拆分首屏/非首屏 CSS、移除长期废弃样式
- 可控性：项目样式和构建配置可处理；第三方 UI 库样式需谨慎，避免误删运行态样式

### 图片格式和编码

- 常见 audit id：`modern-image-formats`、`uses-optimized-images`
- 常见标题：`Serve images in next-gen formats`、`Efficiently encode images`
- 主要影响：`LCP`、`SI`
- 证据：图片 URL、可节省字节数、是否为 LCP 图片
- 处理方向：照片类转 WebP/AVIF、压缩图片、通过 CDN 或构建链路生成优化版本
- 可控性：项目静态图片可处理；外部图片源需要 CDN 或内容系统协作

### 图片尺寸不匹配

- 常见 audit id：`uses-responsive-images`
- 常见标题：`Properly size images`
- 主要影响：`LCP`、`SI`
- 证据：图片 URL、显示尺寸、实际尺寸、可节省字节数
- 处理方向：生成合适尺寸图片，使用 `srcset`/`sizes`，避免移动端下载桌面大图
- 可控性：项目图片组件和资源生成链路通常可处理

### 缓存策略不高效

- 常见 audit id：`uses-long-cache-ttl`
- 常见标题：`Serve static assets with an efficient cache policy`
- 主要影响：重复访问体验、`SI`
- 证据：资源 URL、当前缓存 TTL、浪费字节数
- 处理方向：hash 资源使用长期缓存，HTML 使用短缓存或 no-cache，配置 `stale-while-revalidate`
- 可控性：通常需要服务器/CDN 配置；前端只能配合产物 hash 和资源路径

### 网络负载过大

- 常见 audit id：`total-byte-weight`
- 常见标题：`Avoid enormous network payloads`
- 主要影响：`LCP`、`SI`
- 证据：总传输大小、最大资源列表
- 处理方向：压缩、图片优化、代码分割、延迟非首屏资源
- 可控性：项目资源和构建配置可处理；压缩和 CDN 需要服务端/运维协作

### DOM 过大

- 常见 audit id：`dom-size`
- 常见标题：`Avoid an excessive DOM size`
- 主要影响：`TBT`、`CLS`、运行时交互
- 证据：节点数量、最大深度、复杂区域
- 处理方向：虚拟列表、分页/分块渲染、减少嵌套、延迟渲染非首屏区域
- 可控性：项目组件结构通常可处理

### 主线程工作过多

- 常见 audit id：`mainthread-work-breakdown`
- 常见标题：`Minimize main-thread work`
- 主要影响：`TBT`
- 证据：脚本/样式/布局/渲染各阶段耗时
- 处理方向：减少 JS 解析和执行、拆分长任务、减少强制同步布局、优化复杂渲染
- 可控性：项目代码可处理；框架运行时成本需通过拆包和渲染策略降低

### JavaScript 执行时间过长

- 常见 audit id：`bootup-time`
- 常见标题：`Reduce JavaScript execution time`
- 主要影响：`TBT`
- 证据：JS 文件执行耗时、脚本 URL
- 处理方向：按需加载、tree-shaking、减少初始化副作用、Web Worker 承担重计算
- 可控性：项目代码和依赖选择通常可处理

### 长任务

- 常见 audit id：`long-tasks`
- 常见标题：`Avoid long main-thread tasks`
- 主要影响：`TBT`
- 证据：任务耗时、任务类型、关联 JS 文件
- 处理方向：拆分任务、延迟非关键计算、避免同步 DOM 批量读写
- 可控性：项目代码通常可处理；第三方脚本长任务需延迟、隔离或替换

### 第三方代码影响

- 常见 audit id：`third-party-summary`
- 常见标题：`Reduce the impact of third-party code`
- 主要影响：`TBT`、`LCP`
- 证据：第三方域名、脚本 URL、阻塞时间或传输体积
- 处理方向：延迟加载、facade 模式、按需加载、移除低价值第三方服务
- 可控性：能否处理取决于业务；通常需要产品或运营确认

### 关键请求链

- 常见 audit id：`critical-request-chains`
- 常见标题：`Avoid chaining critical requests`
- 主要影响：`FCP`、`LCP`
- 证据：请求链层级、每层 URL、关键资源发现时间
- 处理方向：减少链路深度，预加载关键资源，避免 CSS/JS 再发现关键资源
- 可控性：项目 HTML、入口、构建配置可处理；后端模板和 CDN 注入资源需协作

## 分析流程

1. 读取核心指标，先标出未达标指标。
2. 从 Opportunities 中按 `overallSavingsMs` 排序，保留与未达标指标相关的问题。
3. 从 Diagnostics 中补充解释性线索，尤其是关键请求链、主线程、第三方脚本。
4. 用可控性规则过滤：项目可处理的问题优先进入 Top 3；需协作的问题进入遗留或外部协作。
5. 合并重复根因。例如同一个大 JS 文件同时出现在 `unused-javascript`、`bootup-time`、`long-tasks` 中，应合并为一个问题。
6. 输出最多 3 个 Performance 候选项给主流程，与 Best Practices 候选合并排序。

## 不要做什么

- 不要把所有 Opportunities 或 Diagnostics 全量贴进 Markdown。
- 不要仅凭标题输出建议，必须引用真实 evidence。
- 不要把已经达标且收益很小的问题排到高优先级。
- 不要把需要后端/CDN/第三方处理的问题包装成纯前端修复。
- 不要在本文件处理 Best Practices 扣分项。
