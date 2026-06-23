---
name: build-config
description: >
  构建配置优化执行参考。用于处理 bundle 体积、首屏 JS、代码分割、压缩和缓存友好产物等构建层问题。
metadata:
  type: reference
  parent: perf-optimizer
  version: "4.0"
---

# 构建配置优化执行参考

构建层问题通常影响多个页面。只有当 Lighthouse/trace/bundle analyzer 提供证据时才修改构建配置；不要为了“看起来更优化”而盲目改拆包策略。

## Bundle 体积过大或重复依赖

### 适用问题

- `total-byte-weight`、`unused-javascript`、`bootup-time`、`mainthread-work-breakdown` 指向大型 JS。
- bundle analyzer 显示巨型库、重复依赖或 vendor chunk 过大。
- 微前端场景下主应用和子应用重复打包框架、组件库、图表库。

### 判断证据

- Lighthouse 给出 JS URL、未使用字节、执行时间或总传输体积。
- 构建产物中某个 chunk 明显过大，或多个 chunk 重复包含同一依赖。
- `package.json` 和源码导入方式能解释该依赖来源。

### 修改位置

- `vite.config.*`、`webpack.config.*`、`vue.config.*`、`next.config.*`
- `package.json`
- 入口导入文件或共享依赖配置

### 实施方向

- Webpack 项目检查 `optimization.splitChunks`、`cacheGroups`、`runtimeChunk`。
- Vite/Rollup 项目检查 `build.rollupOptions.output.manualChunks`。
- 大库改为按需引入或替换轻量库，例如 lodash 单函数/ESM、moment 替换为 dayjs。
- 统一重复依赖版本，必要时使用 alias、resolutions、pnpm overrides。
- 微前端重复依赖优先参考 [microfrontend.md](microfrontend.md)。

### 验证方式

- 运行构建，确认产物可用且无运行时错误。
- 对比构建产物体积和 bundle analyzer。
- 复测受影响页面的 TBT、LCP、SI 和 Performance 分数。

### 风险

- 过度拆包会增加请求数和路由切换等待。
- alias/resolutions 可能引入依赖兼容问题。
- CommonJS 依赖不一定能 tree-shake。
- vendor chunk 变更会影响缓存命中策略。

## 首屏 JS 过多

### 适用问题

- `unused-javascript` 显示首屏加载大量非首屏代码。
- LCP/TBT/SI 未达标，且首屏 JS 下载、解析或执行占比高。
- 页面加载了图表、编辑器、弹窗、管理后台模块等非首屏组件。

### 判断证据

- Lighthouse 输出首屏 JS URL 和可节省字节。
- trace 显示 JS 解析/执行占用主线程。
- 路由或组件结构能区分首屏必需和非首屏功能。

### 修改位置

- 路由配置：`src/router/**`、`src/routes/**`、`pages/**`、`app/**`
- 组件入口和重型组件导入位置
- 构建配置中的 chunk 策略

### 实施方向

- 非首屏路由使用动态导入。
- 首屏不需要的重型组件延迟到用户操作或进入视口时加载。
- 第三方脚本按关键性使用 `defer`、`async` 或交互后注入。
- 保持 chunk 粒度可控，避免大量极小文件。

### 验证方式

- 对比首屏 JS 请求数、传输体积和执行时间。
- 复测 FCP、LCP、TBT。
- 手动验证路由切换、异步组件 loading 状态和错误边界。

### 风险

- 懒加载会把等待转移到路由切换或交互时。
- 动态导入过多会让缓存和预加载策略复杂化。
- 延迟统计脚本可能丢失首访或实验数据，需要业务确认。

## 文本资源未压缩

### 适用问题

- Lighthouse 报告 `uses-text-compression` 或类似压缩问题。
- JS/CSS/HTML/JSON/SVG 传输体积明显大于压缩后预期。
- 服务器/CDN 响应头缺少 `content-encoding: gzip` 或 `br`。

### 判断证据

- Lighthouse 或网络请求显示未压缩文本资源 URL。
- 响应头缺少压缩编码。
- 资源类型适合压缩，且体积超过合理阈值。

### 修改位置

- 构建压缩插件配置。
- Nginx/Apache/CDN 配置。
- 部署脚本或静态资源发布流程。

### 实施方向

- 静态资源优先构建时生成 `.br`/`.gz` 并由服务器静态发送。
- 服务端或 CDN 启用 gzip/brotli，覆盖 JS/CSS/HTML/JSON/SVG。
- 已压缩资源如 JPEG、PNG、WebP、AVIF、WOFF2 不重复压缩。

### 验证方式

- 检查响应头 `content-encoding`。
- 对比传输体积。
- 复测相关页面的 LCP/SI 和总传输体积。

### 风险

- Brotli 动态压缩可能增加服务器 CPU。
- 构建时预压缩需要部署服务器正确识别 `.br`/`.gz`。
- CDN 和源站压缩策略可能冲突。

## 缓存友好产物

### 适用问题

- `uses-long-cache-ttl` 指向项目静态资源。
- 产物文件名没有 content hash，导致不能安全长期缓存。
- chunk 拆分后缓存命中率差。

### 判断证据

- Lighthouse 列出缓存 TTL 短的 JS/CSS/图片/字体。
- 构建产物文件名无 hash 或 hash 不稳定。
- HTML 和静态资源缓存策略混用。

### 修改位置

- 构建输出文件名配置。
- 静态资源路径和 publicPath/base 配置。
- CDN/服务器缓存头。

### 实施方向

- JS/CSS/静态资源使用 content hash 文件名。
- HTML 保持短缓存或 `no-cache`，静态 hash 资源使用长期缓存。
- 稳定 vendor chunk，减少业务代码改动导致三方依赖缓存失效。

### 验证方式

- 构建两次对比未变依赖 chunk hash 是否稳定。
- 检查缓存响应头。
- 复测 Lighthouse 缓存相关 audit。

### 风险

- hash 配置错误可能导致用户拿不到新版本或缓存失效过频。
- publicPath/base 错误会导致资源 404。
