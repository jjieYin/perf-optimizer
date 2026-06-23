---
name: mcp-tools
description: >
  测量和定位工具参考。说明 Chrome DevTools MCP 工具来源、降级方案、Lighthouse CLI 命令、
  trace 洞察和从测量结果追溯源码的方法。
metadata:
  type: reference
  parent: perf-optimizer
  version: "3.0"
---

# 测量和定位工具参考

本文件服务两个阶段：

- **MEASURE / VERIFY**：打开页面、运行 trace、执行 Lighthouse CLI。
- **ANALYZE**：从 Lighthouse/trace/network/DOM 证据追溯到资源和源码位置。

这些工具来自外部 **Chrome DevTools MCP**，不是 `perf-optimizer` skill 自带脚本。不同环境可能没有这些工具，或工具名/参数略有差异。使用前先确认当前工具列表；不可用时按降级方案执行并记录。

## 工具来源与降级方案

| 能力 | Chrome DevTools MCP 工具 | 来源 | 降级方案 |
|------|--------------------------|------|----------|
| 检查浏览器连接 | `list_pages` | 外部 Chrome DevTools MCP | 使用当前浏览器控制工具确认页面列表；或让用户手动确认浏览器已打开 |
| 打开目标页面 | `navigate_page` | 外部 Chrome DevTools MCP | 使用 in-app browser、Chrome 插件、Playwright 或手动打开；命令行可用 `curl`/`Invoke-WebRequest` 只做连通性检查 |
| 录制性能 trace | `performance_start_trace` / `performance_stop_trace` | 外部 Chrome DevTools MCP | 跳过 MCP trace，仅运行 Lighthouse CLI；记录“未采集 MCP trace” |
| 分析 trace 洞察 | `performance_analyze_insight` | 外部 Chrome DevTools MCP | 从 Lighthouse JSON 的 audits/opportunities/diagnostics 中提取线索 |
| 网络/DOM/截图定位 | `list_network_requests`、`take_snapshot`、`take_screenshot` 等 | 外部 Chrome DevTools MCP | 使用 Lighthouse JSON、浏览器 DevTools 手动检查，或项目源码搜索辅助定位 |

降级时不要假装 MCP 工具已成功执行。必须在 `perf-record/summary.md` 或当前 `round-N.md` 记录实际检查方式和缺失能力。

## Measurement Tools

### Chrome DevTools MCP 核心工具

| 工具 | 用途 | 关键参数 |
|------|------|---------|
| `list_pages` | 获取浏览器中打开的页面列表 | — |
| `navigate_page` | 导航到目标页面 | `type: "url"`, `url` |
| `performance_start_trace` | 启动性能追踪 | `reload: true` |
| `performance_stop_trace` | 停止活跃追踪 | — |
| `performance_analyze_insight` | 分析指定 trace 洞察 | `insightSetId`, `insightName` |

### Lighthouse CLI

MCP 的 `lighthouse_audit` 因 CDP 会话冲突不可靠，统一改用 Lighthouse CLI。CLI 会启动独立 Chrome 实例，不与 MCP 冲突。

```bash
npx lighthouse {url} \
  --output=json \
  --output-path=./perf-record/artifacts/round-{N}-{page-slug}-{baseline|verify}-lighthouse.json \
  --chrome-flags="--headless=new --no-sandbox --disable-gpu" \
  --only-categories=performance,best-practices \
  --quiet
```

JSON 重点字段：

- `categories.performance.score`：Performance 分数
- `categories["best-practices"].score`：Best Practices 分数
- `audits["first-contentful-paint"]`：FCP
- `audits["largest-contentful-paint"]`：LCP
- `audits["total-blocking-time"]`：TBT
- `audits["speed-index"]`：SI
- `audits["cumulative-layout-shift"]`：CLS
- `audits` 中 `details.type === "opportunity"` 的项：优化建议、预估收益、资源 URL
- `categories["best-practices"].auditRefs` 中 score < 1 的项：Best Practices 扣分项

保存规则：

- 原始 JSON 只作为 artifacts 附件保存，不复制完整内容到 Markdown。
- 每个页面每轮最多保存 `baseline` 和 `verify` 两个 JSON。
- 临时试跑、失败测量、重复测量不进入 `perf-record/artifacts/`。

### Trace Insight 优先级

按问题动态选择 insight，不需要每次全跑。

| 顺序 | insightName | 获取内容 | 何时跳过 |
|------|-------------|----------|----------|
| 1 | `LCPBreakdown` | TTFB、加载延迟、加载时长、渲染延迟 | LCP 已达标 |
| 2 | `RenderBlocking` | 渲染阻塞资源和预估节省 | FCP/LCP 达标且无阻塞资源候选 |
| 3 | `NetworkDependencyTree` | 关键请求链深度 | 无 LCP/FCP 关键链路问题 |
| 4 | `Cache` | 缓存浪费字节 | 缓存 audit 未出现 |
| 5 | `ImageDelivery` | 未优化图片 | 无图片类 LCP/SI 问题 |
| 6 | `ThirdParties` | 第三方脚本影响 | 无第三方脚本问题 |

## Location Tools

分析阶段要把 Lighthouse/trace 的证据追溯到项目可修改的位置。定位过程应复用测量阶段数据，避免无意义重复测量。

### 网络瀑布图定位资源

适用：大体积资源、慢请求、渲染阻塞资源、缓存缺失、关键请求链。

1. `list_network_requests()` 获取请求列表。
2. 按 `size`、`duration`、`resourceType` 找可疑请求。
3. `get_network_request(reqid)` 查看请求/响应头、缓存、压缩、耗时分解。
4. 从 URL 判断来源：
   - `chunk-*.js`：构建产物，追构建配置和源码导入。
   - `vendor*.js`：第三方库，查 `package.json`。
   - CDN 域名：第三方或外部资源，判断是否可控。
   - `/assets/*`：项目静态资源。

### Trace 定位执行问题

适用：LCP 元素、渲染阻塞、长任务、布局偏移。

1. `performance_start_trace(reload: true)` 录制。
2. 用 `LCPBreakdown` 获取 LCP 元素、资源 URL 和子阶段。
3. 用 `RenderBlocking` 获取阻塞资源 URL。
4. 用长任务、主线程或 layout shift insight 辅助判断对应源码区域。

如果 MCP trace 不可用，只能用 Lighthouse JSON 和项目源码搜索进行弱定位，并在记录中说明证据不足。

### Lighthouse JSON 定位审计问题

适用：Opportunities、Diagnostics、Best Practices 扣分项。

- Opportunities：资源 URL、`overallSavingsMs`、优化方向。
- Diagnostics：关键请求链、第三方域名、主线程 JS 文件、DOM 规模。
- Best Practices：漏洞库名和版本、控制台错误堆栈、废弃 API、HTML 模板问题。

提取后再追溯：

1. URL 或文件名 → 搜索项目源文件。
2. 构建产物 → 搜索函数名、变量名、特征字符串或 sourcemap 线索。
3. 第三方库 → 查 `package.json`、CDN 模板、externals/shared 配置。
4. HTML/DOM 元素 → 用 snapshot 或源码模板定位。

### DOM 和页面元素定位

适用：CLS、图片尺寸、LCP 元素、动态插入内容。

可用工具：

- `take_snapshot()`：获取页面元素结构和可访问性树。
- `evaluate_script(fn)`：执行小段 JS 检测 DOM 状态。
- `take_screenshot()`：验证视觉状态。

常用检查：

- 缺少尺寸的图片：查找没有 `width`/`height` 或比例约束的媒体元素。
- LCP 元素：从 performance entries 或 trace insight 获取元素。
- 动态内容：检查通知、广告、iframe、弹窗是否挤动已有内容。

### 源码搜索原则

优先使用当前环境可用的快速搜索工具：

- 文件列表：`rg --files`
- 文本搜索：`rg "pattern"`
- fallback：`grep`、`Select-String`、`Get-ChildItem`

不要搜索大型生成目录，除非明确需要：`node_modules`、`dist`、`build`、`.next`、`coverage`。

当 Lighthouse 给的是构建产物而不是源码：

1. 提取 URL、chunk 名、函数名、类名、字符串特征。
2. 在 `src/` 或相关源码目录搜索。
3. 检查 `splitChunks`、`cacheGroups`、`manualChunks`、Module Federation 等构建配置。
4. 如果无法可靠追溯，记录为“需 sourcemap 或人工定位”，不要猜测具体源文件。
