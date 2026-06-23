---
name: lighthouse-best-practices
description: >
  Lighthouse Best Practices 分析决策规则。用于从 Lighthouse CLI 的 Best Practices 扣分项中筛选
  安全、兼容和浏览器最佳实践问题，判断优先级、证据、可控性和是否进入性能优化 Top 问题。
metadata:
  type: reference
  parent: perf-optimizer
  version: "2.0"
---

# Lighthouse Best Practices 分析规则

本文件用于把 Lighthouse CLI 输出的 **Best Practices** 扣分项转成可执行的修复候选。它关注安全、兼容、浏览器行为和用户体验风险。

Performance 的 Opportunities 和 Diagnostics 分析见 [lighthouse-opportunities.md](lighthouse-opportunities.md)。

## 输入来源

只基于实际 Lighthouse 输出分析，不要凭经验编造扣分项。

优先使用：

- `scripts/parse-lighthouse.js` 输出的 `BEST PRACTICES FAILURES`
- Lighthouse JSON 中 `categories["best-practices"].auditRefs`
- 对应 audit 的 `score < 1` 项
- audit 的 `title`、`id`、`details.items`、`description`
- 控制台错误、库名版本、资源 URL、堆栈信息（如果 Lighthouse 输出中存在）

## 输出目标

为主流程提供 BP 候选项，再与 Performance 候选合并进入 Top 3 或优化建议表。

每个 BP 候选项必须包含：

| 字段 | 要求 |
|------|------|
| 指标 | `BP`，如果同时影响性能可写 `BP + TBT`、`BP + LCP` |
| 优先级 | 高 / 中 / 低 |
| 问题 | 一句话描述扣分原因 |
| 证据 | audit id/title、库名版本、错误消息、资源 URL、文件路径或堆栈 |
| 处理方向 | 做什么，不写具体代码 |
| 可控性 | 项目可处理 / 需外部协作 / 暂不可处理 |

用于记录时压缩为：

```markdown
| # | 指标 | 优先级 | 问题 | 证据 | 处理方向 |
|---|------|--------|------|------|----------|
```

## 优先级规则

Best Practices 不按毫秒收益排序，而按风险和影响面排序。

| 优先级 | 判定规则 |
|--------|----------|
| 高 | 安全漏洞、控制台运行时错误、`document.write()`、会阻塞解析或破坏页面功能的问题 |
| 中 | HTTPS/CSP/HTTP 协议/权限请求时机/低分辨率图片等影响安全、兼容或体验的问题 |
| 低 | 信息性检查、source map 策略、当前阶段不影响用户或需要发布策略确认的问题 |

如果一个 BP 问题同时影响 Performance，应提升优先级。例如旧版大库既有漏洞又增加 TBT，标为 `BP + TBT`。

## 可控性规则

| 可控性 | 判断 |
|--------|------|
| 项目可处理 | 依赖版本、源码 API、HTML 模板、图片资源、权限请求时机、构建配置可修改 |
| 需外部协作 | HTTPS、HTTP/2/3、CSP、安全响应头、服务端重定向、CDN 策略需要后端/运维/网关处理 |
| 暂不可处理 | 第三方脚本内部错误、外部资源策略、产品要求保留的权限请求或兼容行为 |

需外部协作的问题可以进入 final-report 遗留建议；不要强行输出前端代码修复。

## 常见 Best Practices Audits

### 已知漏洞库

- 常见 audit id：`no-vulnerable-libraries`
- 常见标题：`Includes front-end JavaScript libraries with known security vulnerabilities`
- 主要影响：`BP`，可能同时影响 `TBT` / `LCP`
- 证据：库名、版本号、漏洞说明、资源 URL
- 处理方向：升级依赖、替换废弃库、移除未使用库、检查 CDN 或 externals 引入
- 可控性：项目依赖可处理；外部 CDN 注入库需协作
- 优先级：高

定位方式：

1. 从 Lighthouse 输出中提取库名和版本。
2. 在 `package.json`、构建配置、HTML 模板、CDN 配置中搜索库名。
3. 使用当前环境可用的本地搜索工具；优先 `rg`/`rg --files`，fallback 到 `grep`、`Select-String`、`Get-ChildItem`。

### 控制台错误

- 常见 audit id：`errors-in-console`
- 常见标题：`No browser errors logged to the console`
- 主要影响：`BP`，可能影响真实可用性和性能测量可信度
- 证据：错误消息、堆栈、文件 URL、行列号
- 处理方向：修复运行时错误、处理未捕获 Promise、修正资源加载失败
- 可控性：项目代码通常可处理；第三方脚本错误可能需隔离或协作
- 优先级：高

控制台错误会污染性能测量。若错误影响页面渲染或核心流程，应先修复再复测。

### `document.write()`

- 常见 audit id：`no-document-write`
- 常见标题：`Avoids document.write()`
- 主要影响：`BP + FCP/LCP`
- 证据：API 名称、文件 URL、堆栈或源码位置
- 处理方向：替换为 DOM API、异步脚本加载、模板渲染或安全插入方式
- 可控性：项目源码可处理；第三方脚本需延迟、隔离或替换
- 优先级：高

### 废弃 API

- 常见 audit id：`deprecations`
- 常见标题：`Avoids deprecated APIs`
- 主要影响：`BP`
- 证据：API 名称、调用位置、控制台警告
- 处理方向：替换为现代 API，如 Clipboard API、`URL`、`encodeURIComponent`
- 可控性：项目源码通常可处理
- 优先级：中；如果导致功能错误则高

### HTTPS

- 常见 audit id：`is-on-https`
- 常见标题：`Does not use HTTPS`
- 主要影响：`BP`
- 证据：页面 URL、非 HTTPS 资源
- 处理方向：配置证书、HTTP 到 HTTPS 重定向、修复混合内容
- 可控性：通常需后端/网关/部署协作；前端可修正硬编码 HTTP 资源
- 优先级：高（生产环境）；本地开发环境可记录为低或不处理

### CSP

- 常见 audit id：`csp-xss`
- 常见标题：`CSP: Content Security Policy`
- 主要影响：`BP`
- 证据：缺失或不安全的 CSP 策略
- 处理方向：配置合理 CSP，减少 `unsafe-inline`，为必要资源声明来源
- 可控性：通常需后端/网关协作；前端需配合去除不安全内联脚本
- 优先级：中到高，取决于生产暴露面

### HTTP/2 或协议能力

- 常见 audit id：`uses-http2`
- 常见标题：`Uses HTTP/2 for its own resources`
- 主要影响：`BP`，也可能影响资源加载效率
- 证据：资源协议、服务器响应
- 处理方向：启用 HTTP/2/3 或通过 CDN 提供资源
- 可控性：需后端/运维/CDN 协作
- 优先级：中；如果资源数量多且加载慢，可标为外部协作

### 预连接提示

- 常见 audit id：`uses-rel-preconnect`
- 常见标题：`Use rel="preconnect" or rel="dns-prefetch"`
- 主要影响：`BP + LCP`
- 证据：关键跨域资源域名
- 处理方向：为关键第三方源添加 `preconnect` 或 `dns-prefetch`
- 可控性：HTML 模板或 head 管理可处理
- 优先级：中；若影响 LCP 资源可升高

### 低分辨率图片

- 常见 audit id：`image-aspect-ratio`、`image-size-responsive` 或低分辨率相关 audit
- 常见标题：`Serves images with low resolution`
- 主要影响：`BP`，可能影响感知质量
- 证据：图片 URL、显示尺寸、实际分辨率
- 处理方向：提供匹配显示尺寸的图片，使用 `srcset`，为高 DPI 屏提供 2x 图
- 可控性：项目资源和图片组件可处理；外部内容源需协作
- 优先级：中；若是首屏主图可升高

### DOCTYPE 和 charset

- 常见 audit id：`doctype`、`charset`
- 常见标题：`Doctype`、`Properly defines charset`
- 主要影响：`BP`、兼容性
- 证据：HTML 文档缺失声明
- 处理方向：在 HTML 模板中添加 `<!DOCTYPE html>` 和 `<meta charset="utf-8">`
- 可控性：项目 HTML 模板可处理
- 优先级：中

### 权限请求时机

- 常见 audit id：`geolocation-on-start`、`notification-on-start`
- 常见标题：`Avoids requesting the geolocation permission on page load`、`Avoids requesting the notification permission on page load`
- 主要影响：`BP`、用户体验
- 证据：页面加载时触发权限请求
- 处理方向：延迟到用户明确交互后请求，并说明用途
- 可控性：项目交互逻辑可处理；产品策略需确认
- 优先级：中

### Source map

- 常见 audit id：`valid-source-maps`
- 常见标题：`Missing source maps for large first-party JavaScript`
- 主要影响：`BP`、可调试性
- 证据：缺失 source map 的 first-party JS
- 处理方向：按发布策略决定是否开启 `hidden-source-map` 或内部可访问 source map
- 可控性：构建配置可处理，但需安全和发布策略确认
- 优先级：低到中；不要为了得分盲目公开生产 sourcemap

## 分析流程

1. 从 `categories["best-practices"].auditRefs` 找出 `score < 1` 的 audit。
2. 对每个失败项提取 audit id/title、details、资源 URL、库名版本或错误消息。
3. 按优先级规则分级，优先安全和运行时错误。
4. 判断可控性：项目可处理的问题进入修复候选；需外部协作的问题进入遗留或协作清单。
5. 和 Performance 候选交叉检查：如果同一根因同时影响 BP 和 LCP/TBT/CLS，合并为一个高优先级问题。
6. 输出最多 2 个 BP 候选给主流程，与 Performance 候选合并排序。

## 与 Performance 交叉分析

| BP 问题 | 可能影响的性能指标 | 合并方式 |
|---------|--------------------|----------|
| 漏洞或废弃的大型 JS 库 | `TBT`、`LCP` | 与 `unused-javascript`、`bootup-time` 合并 |
| `document.write()` | `FCP`、`LCP` | 与渲染阻塞或关键请求链合并 |
| 控制台错误导致渲染失败 | `LCP`、`CLS`、测量可信度 | 先修错误再复测 |
| 预连接缺失 | `LCP` | 与关键第三方资源加载问题合并 |
| 低分辨率首屏图片 | `LCP` 感知质量 | 与图片优化问题合并 |

## 不要做什么

- 不要把全部 Best Practices 明细复制进 Markdown。
- 不要为了 Lighthouse 得分盲目公开生产 source map。
- 不要把 HTTPS、CSP、HTTP/2 等基础设施问题包装成纯前端改动。
- 不要忽略控制台错误；它会影响页面可用性和性能测量可信度。
- 不要在本文件处理 Performance Opportunities 的排序逻辑。
