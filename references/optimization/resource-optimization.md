---
name: resource-optimization
description: >
  资源优化执行参考。用于处理图片、字体、第三方脚本和缓存策略等资源层性能问题。
metadata:
  type: reference
  parent: perf-optimizer
  version: "4.0"
---

# 资源优化执行参考

资源层优化只在 Lighthouse 或 trace 指向具体资源时执行。优先处理影响 LCP/SI/TBT 且项目可控的资源，不把全部资源建议都塞进本轮改动。

## 图片格式和编码

### 适用问题

- `modern-image-formats`、`uses-optimized-images` 指向图片资源。
- LCP 图片或首屏大图体积过大。
- `total-byte-weight` 中图片占比最高。

### 判断证据

- Lighthouse 给出图片 URL、可节省字节或预估收益。
- 该图片位于首屏、LCP 元素或资源重型页面。
- 项目中能定位到图片源文件、图片组件或 CDN 配置。

### 修改位置

- 静态图片目录。
- 图片组件或资源引用处。
- 构建图片处理插件。
- CDN/图片服务配置。

### 实施方向

- 照片类图片优先生成 WebP/AVIF，并保留 JPEG/PNG fallback。
- 透明图优先评估 WebP/AVIF 替代 PNG。
- 图标类优先 SVG 或图标组件。
- 使用 `<picture>` 或图片服务做格式协商。

### 验证方式

- 对比图片传输体积和格式。
- 复测 LCP/SI 和 `total-byte-weight`。
- 检查旧浏览器或 fallback 是否正常。

### 风险

- AVIF 编码慢，构建或 CDN 成本更高。
- 复杂 SVG 内联过多会增大 HTML。
- 图片服务或 CDN 配置错误会导致格式协商失败。

## 图片尺寸和加载策略

### 适用问题

- `uses-responsive-images` 或 `Properly size images` 指向图片。
- 移动端下载了桌面大图。
- LCP 图片加载晚或错误使用 lazy loading。
- CLS 与图片加载前未预留空间相关。

### 判断证据

- Lighthouse 给出实际显示尺寸、资源尺寸和可节省字节。
- trace 或 DOM 证据显示 LCP 图片晚发现、晚下载或缺少尺寸。
- 页面源码能定位到图片组件或模板。

### 修改位置

- 图片组件。
- 页面模板。
- 响应式图片生成配置。
- CDN 裁剪/缩放参数。

### 实施方向

- 为不同视口提供合适尺寸，使用 `srcset`/`sizes`。
- LCP 图片不要使用 `loading="lazy"`，必要时设置 `fetchpriority="high"`。
- 非首屏图片使用 lazy loading。
- 图片元素或容器预留宽高/比例，避免 CLS。

### 验证方式

- 检查不同视口实际下载图片尺寸。
- 复测 LCP、SI、CLS。
- 手动验证图片清晰度和响应式布局。

### 风险

- 响应式图片增加资源管理复杂度。
- `fetchpriority` 支持度有限。
- 尺寸规则错误可能导致图片模糊或裁切异常。

## 字体资源

### 适用问题

- 字体文件体积大，影响 LCP/SI。
- 文字渲染被字体阻塞。
- CLS 与字体替换有关。
- Lighthouse 或 trace 指向字体加载慢。

### 判断证据

- 字体 URL、文件大小、加载时间。
- 页面是否依赖首屏关键字体。
- 字体替换是否引发布局偏移。

### 修改位置

- `@font-face` 声明。
- 字体文件和子集化流程。
- HTML head 中的 preload。
- 字体托管/CDN 配置。

### 实施方向

- 使用 `font-display: swap` 或 `optional`，按场景平衡可见性和稳定性。
- 中文或大字符集字体优先子集化。
- 首屏关键字体少量 preload，并正确设置 `crossorigin`。
- 调整后备字体 metrics，降低字体替换位移。

### 验证方式

- 检查字体请求数量、体积和加载时间。
- 复测 LCP/SI/CLS。
- 慢网络下手动观察文字是否不可见、闪动或位移。

### 风险

- `swap` 可能产生明显 FOUT。
- `optional` 可能让慢网络用户始终看到后备字体。
- 子集化不完整会导致动态内容缺字。
- preload 过多会抢占关键资源带宽。

## 第三方脚本

### 适用问题

- `third-party-summary`、`Reduce the impact of third-party code` 指向第三方脚本。
- TBT 偏高且长任务来自第三方域名。
- 首屏加载统计、客服、广告、视频、评论、A/B 测试等脚本。

### 判断证据

- 第三方域名、脚本 URL、执行耗时、阻塞时间。
- 该脚本是否首屏必需。
- 是否有产品、合规或实验依赖。

### 修改位置

- HTML 模板。
- 第三方脚本注入逻辑。
- 标签管理器配置。
- 业务组件中嵌入的第三方 SDK。

### 实施方向

- 非关键第三方延迟到用户交互或空闲时加载。
- 可视化嵌入使用 facade，占位尺寸与真实组件一致。
- 对有依赖顺序的脚本使用 `defer`，独立脚本可评估 `async`。
- 移除低价值或重复的第三方脚本。

### 验证方式

- 对比第三方脚本下载和执行时间。
- 复测 TBT/LCP。
- 验证统计、实验、客服、支付、合规脚本业务功能。

### 风险

- 延迟统计可能丢失首访或首交互数据。
- A/B 测试延迟可能导致闪烁或分组不一致。
- 第三方脚本移除需要业务确认。
- facade 切换尺寸不一致会触发 CLS。

## 缓存策略

### 适用问题

- `uses-long-cache-ttl` 指向静态资源。
- 重复访问时资源仍然重新下载。
- 项目静态资源和 HTML 使用了同一缓存策略。

### 判断证据

- Lighthouse 给出资源 URL 和当前 TTL。
- 响应头缺少 `Cache-Control` 或策略不合理。
- 资源文件名是否带 content hash。

### 修改位置

- 服务器/CDN 缓存配置。
- 构建输出文件名配置。
- 静态资源路径和部署规则。

### 实施方向

- 带 content hash 的 JS/CSS/图片/字体使用长期缓存和 immutable。
- HTML 使用短缓存、no-cache 或 must-revalidate。
- API 缓存按业务数据新鲜度单独设计。
- CDN 缓存和浏览器缓存分别确认。

### 验证方式

- 检查响应头和缓存命中。
- 复测 Lighthouse 缓存 audit。
- 发布新版本后验证用户能拿到新 HTML 和新资源。

### 风险

- 无 hash 资源使用长期缓存会导致用户长期拿不到更新。
- CDN 与源站策略冲突会让缓存行为不可预测。
- API 缓存不当会造成数据陈旧。
