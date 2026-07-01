# perf-optimizer

前端性能优化全流程 Skill，用于 Lighthouse 性能审计、Core Web Vitals 分析、优化建议、代码修改、复测验证和轻量记录。

Frontend performance optimization skill for Lighthouse audits, Core Web Vitals analysis, fix planning, implementation, verification, and lightweight tracking.

## 适用场景 / Use Cases

- 网站加载慢、白屏时间长、首屏体验差
- Lighthouse Performance 或 Best Practices 分数偏低
- FCP、LCP、TBT、SI、CLS 指标未达标
- 需要分析打包体积、首屏资源、图片、字体、第三方脚本、缓存策略
- 需要微前端项目的性能诊断和优化建议
- 需要把每轮性能优化过程记录清楚，但不希望记录过多冗余内容

## 它会做什么 / What It Does

- 生成轻量项目性能画像，只收集性能优化需要的信息。
- 使用 Lighthouse CLI 测量 Performance 和 Best Practices。
- Chrome DevTools MCP 可用时，用它做页面导航、trace、network、DOM、截图和 insight 辅助定位。
- MCP 不可用时，降级为 Lighthouse CLI + 源码/构建配置分析。
- 从真实测量结果中筛选 Top 问题，而不是套用固定优化清单。
- 默认采用人工参与的分步确认模式：每一步完成后都会展示产物、风险和下一步计划，并询问是否继续。
- 输出用户可选择的优化建议，再执行确认后的修改。
- 复测并对比优化前后结果。
- 在目标项目中生成 `perf-record/`，保存轻量 Markdown 记录和原始 Lighthouse JSON artifacts。
- 正式测量前先执行工具检查，缺少必要工具时先引导用户安装或选择降级。

## v1.0.1 变化 / What Changed in v1.0.1

- 新增 `PRECHECK`：正式测量前先检查 Node/npm、Lighthouse CLI、Chrome DevTools MCP 或等价浏览器控制能力。
- 默认改为分步确认模式：每个 Step 完成后暂停，展示产物、发现、风险和下一步计划，等待用户确认再继续。
- 工具缺失时只做安装引导，不默认自动安装或修改用户环境。
- Chrome DevTools MCP 不可用时，可以选择先配置 MCP，也可以使用 Lighthouse CLI 降级模式继续。
- 记录模板增加 `用户确认` 字段，用于追踪继续、修改、跳过、停止或选择了哪些优化项。

## 依赖 / Requirements

必需：

- Node.js
- Lighthouse CLI，通常通过 `npx lighthouse` 调用
- 一个 Lighthouse 可以访问的本地或线上页面

推荐但非必需：

- Chrome DevTools MCP：用于浏览器导航、trace 采集、network/DOM/截图定位和 trace insight
- 项目已有构建命令，例如 `npm run build`、`pnpm build`、`yarn build`

Chrome DevTools MCP 是增强能力，不是硬依赖。没有 MCP 时，这个 skill 仍然可以用 Lighthouse CLI 做基础审计和分析，但 trace 级诊断和浏览器辅助定位会弱一些。

## 工具安装与检查 / Tool Setup

skill 会在正式流程开始前执行 `PRECHECK`。它只做检查和引导，不会默认替你安装工具。涉及全局安装、MCP 配置或浏览器授权时，会先说明影响并等待你确认。

### 1. Lighthouse CLI

Lighthouse CLI 用来生成性能审计 JSON，是本 skill 的核心测量工具。

先确认 Node.js 可用：

```bash
node -v
npm -v
```

推荐直接用 `npx`，不需要全局安装：

```bash
npx lighthouse --version
```

如果你希望全局安装：

```bash
npm install -g lighthouse
lighthouse --version
```

快速验证一次审计：

```bash
npx lighthouse https://example.com \
  --output=json \
  --output-path=./lighthouse-test.json \
  --chrome-flags="--headless=new --no-sandbox --disable-gpu" \
  --only-categories=performance,best-practices \
  --quiet
```

然后用本 skill 的解析脚本验证报告可读：

```bash
node path/to/perf-optimizer/scripts/parse-lighthouse.js ./lighthouse-test.json
```

### 2. Chrome DevTools MCP

Chrome DevTools MCP 用来增强浏览器侧能力，例如打开页面、登录、采集 trace、分析 trace insight、查看 network/DOM/screenshot。它不是 Lighthouse 的替代品，而是辅助定位问题。

不同 AI 客户端的 MCP 配置方式不同，请以你使用的客户端文档为准。常见 MCP 配置形态类似：

```json
{
  "mcpServers": {
    "chrome-devtools": {
      "command": "npx",
      "args": ["-y", "chrome-devtools-mcp@latest"]
    }
  }
}
```

如果你的客户端提供内置 Chrome / Browser / DevTools 插件，也可以使用内置能力，不一定需要手动配置 MCP server。

配置后，重启 AI 客户端，并确认工具列表中存在类似能力：

```text
list_pages
navigate_page
performance_start_trace
performance_stop_trace
performance_analyze_insight
```

如果工具名不同，也可以继续使用，只要它能完成对应能力：页面导航、trace 采集、trace 分析、network/DOM/截图定位。

安全提示：Chrome DevTools MCP 能访问浏览器页面内容。只在可信项目和可信页面上启用，并避免在包含敏感账号、隐私数据或生产后台的页面上随意授权。

## 快速开始 / How to Use

### 1. 安装 Skill

将整个 `perf-optimizer/` 文件夹放到你的 Skill 目录中，确保入口文件名是 `SKILL.md`。

常见目录示例：

```text
~/.claude/skills/perf-optimizer/
```

安装后，确认目录至少包含：

```text
SKILL.md
README.md
scripts/
references/
```

### 2. 准备目标项目

打开你要优化的前端项目，并确保页面可以被 Lighthouse 访问。

本地项目通常需要先启动 dev server：

```bash
npm run dev
```

或使用项目实际命令：

```bash
pnpm dev
yarn dev
npm run preview
```

如果是线上页面，直接提供 URL 即可。

### 3. 触发 Skill

在支持 Skills 的 AI 编程环境中，直接描述你的性能优化目标即可。示例：

```text
请用 perf-optimizer 检查 http://localhost:3000 首页性能，并生成优化建议。
```

```text
这个项目页面加载很慢，请按 perf-optimizer 的流程做 Lighthouse 审计、分析 Top 问题并记录结果。
```

```text
请优化这个微前端项目的首屏性能，重点关注 LCP、TBT 和重复依赖。
```

### 4. 分步确认模式

skill 默认不会一条指令跑完整个流程。它会先检查 Node/npm、Lighthouse CLI 和 Chrome DevTools MCP 能力；工具状态确认后，才生成项目性能画像。每个阶段都会重复这个节奏：

```text
完成当前 Step -> 展示产物/发现/风险 -> 询问是否继续 -> 用户确认后进入下一步
```

你可以回复：

- `继续`：进入下一步
- `修改`：修正当前阶段产物
- `跳过`：记录原因并跳到指定步骤
- `停止`：保留当前记录并生成阶段性总结

如果你确实想让它连续执行，需要在初始指令中明确说明“全自动执行”或“不需要逐步确认”。即便如此，选择优化项、修改代码、复测恶化、进入第 4/5 轮前仍会暂停确认。

### 5. 典型执行结果

用户逐步确认后，目标项目中会生成：

```text
perf-record/
├── summary.md
├── round-1.md
├── final-report.md
└── artifacts/
```

### 6. 只分析已有 Lighthouse JSON

如果你已经有 Lighthouse JSON 报告，也可以只做分析：

```text
请用 perf-optimizer 分析这个 Lighthouse JSON，输出 Performance 和 Best Practices 的 Top 问题。
```

也可以手动运行解析脚本：

```bash
node path/to/perf-optimizer/scripts/parse-lighthouse.js path/to/report.json
```

需要结构化结果时：

```bash
node path/to/perf-optimizer/scripts/parse-lighthouse.js path/to/report.json --json
```

### 7. 没有 Chrome DevTools MCP 时

如果当前环境没有 Chrome DevTools MCP，也可以继续使用：

```text
当前没有 Chrome DevTools MCP，请只用 Lighthouse CLI 和源码分析继续做性能审计，并在记录中说明降级原因。
```

这种模式下仍能得到 Lighthouse 分析和优化建议，但 trace insight、network、DOM、截图等浏览器辅助定位能力会缺失。

## 目录结构 / Files

```text
perf-optimizer/
├── SKILL.md
├── README.md
├── scripts/
│   └── parse-lighthouse.js
└── references/
    ├── README.md
    ├── project-perf-profile.md
    ├── record-template.md
    ├── analysis/
    │   ├── lighthouse-metrics.md
    │   ├── lighthouse-opportunities.md
    │   └── lighthouse-best-practices.md
    ├── measurement/
    │   ├── mcp-tools.md
    │   └── login-flow.md
    └── optimization/
        ├── build-config.md
        ├── resource-optimization.md
        ├── code-level.md
        └── microfrontend.md
```

## 主流程 / Workflow

```text
PRECHECK -> PROFILE -> MEASURE -> ANALYZE -> SUGGEST -> EXECUTE -> VERIFY -> RECORD
```

`PRECHECK` 和 `PROFILE` 各执行一次。`PRECHECK` 检查工具和降级选择，`PROFILE` 建立性能优化所需的最小项目上下文。其余步骤按轮次循环。

默认优化 3 轮，最多 5 轮。第 3 轮后如果还未达标，只在剩余问题同时满足“高收益、项目可控、低风险”时继续第 4/5 轮。

## 输出内容 / Output

skill 会在被优化项目中生成：

```text
perf-record/
├── summary.md
├── round-1.md
├── round-2.md
├── final-report.md
└── artifacts/
```

- `summary.md`：项目画像摘要、测量范围、轮次索引、关键 artifacts 索引
- `round-N.md`：每轮步骤日志、基线、Top 问题、建议与选择、改动、复测、结论
- `final-report.md`：最终汇总、总体改善、完成的改动、遗留问题
- `artifacts/`：原始 Lighthouse JSON，不复制进 Markdown

## 测量方式 / Measurement

典型 Lighthouse 命令：

```bash
npx lighthouse {url} \
  --output=json \
  --output-path=./perf-record/artifacts/round-N-{page-slug}-baseline-lighthouse.json \
  --chrome-flags="--headless=new --no-sandbox --disable-gpu" \
  --only-categories=performance,best-practices \
  --quiet
```

解析 Lighthouse JSON：

```bash
node {skill-path}/scripts/parse-lighthouse.js <lighthouse-report.json>
```

输出机器可读 JSON：

```bash
node {skill-path}/scripts/parse-lighthouse.js <lighthouse-report.json> --json
```

## Reference 设计 / Reference Design

`SKILL.md` 是总控流程，只负责调度。具体测量、分析、修复和记录规则放在 `references/` 中，按当前阶段读取。

| 阶段 | 读取文件 | 作用 |
|------|----------|------|
| Step 1 PROFILE | `references/project-perf-profile.md` | 生成性能优化所需的轻量项目画像 |
| Step 2/6 MEASURE/VERIFY | `references/measurement/mcp-tools.md` | 浏览器测量、Lighthouse CLI、trace 和代码定位工具 |
| 登录页面 | `references/measurement/login-flow.md` | 登录态和认证页面处理 |
| Step 3 ANALYZE | `references/analysis/lighthouse-metrics.md` | 指标口径、权重、阈值、LCP/CLS 基础诊断 |
| Step 3 ANALYZE | `references/analysis/lighthouse-opportunities.md` | 从 Opportunities/Diagnostics 筛选 Performance 候选问题 |
| Step 3 ANALYZE | `references/analysis/lighthouse-best-practices.md` | 从 Best Practices 扣分项筛选 BP 候选问题 |
| Step 5 EXECUTE | `references/optimization/build-config.md` | 构建配置类修复方案 |
| Step 5 EXECUTE | `references/optimization/resource-optimization.md` | 图片、字体、第三方脚本、缓存类修复方案 |
| Step 5 EXECUTE | `references/optimization/code-level.md` | LCP/TBT/CLS 相关代码层修复方案 |
| Step 5 EXECUTE | `references/optimization/microfrontend.md` | 微前端特有性能问题修复方案 |
| Step 7 RECORD | `references/record-template.md` | 可追踪步骤日志、轻量结果模板和 artifacts 保留规则 |

### Reference 文件职责 / File Roles

- `project-perf-profile.md`：准备测量上下文，只输出对性能优化有用的项目画像。
- `measurement/`：回答“怎么测、怎么定位证据”。
- `analysis/`：回答“哪些问题值得进入 Top 问题”。
- `optimization/`：回答“用户选择问题后，方案应怎么落到代码、配置或资源”。
- `record-template.md`：回答“如何让每一步可追踪，同时少而准地记录过程和结果”。

### 读取规则 / Reading Rule

不要一次性读取所有参考文件。按当前阶段和问题类型读取：

- 还没测量：只读 `project-perf-profile.md` 和必要的 `measurement/*`。
- 已有 Lighthouse 结果：读 `analysis/*`。
- 用户确认要改：只读对应的 `optimization/*`。
- 需要产出记录：读 `record-template.md`。

## 注意事项 / Notes

- 不要把 Lighthouse 当作唯一真相；可用时应结合 trace、源码和构建配置交叉验证。
- 不要强行修复第三方、后端、CDN、业务策略或架构限制导致的问题；这类问题应记录为外部协作或架构后续项。
- 不要把完整 Lighthouse JSON、完整 trace 或大段审计明细贴进 Markdown；保留 artifacts，只写决策摘要。
- 每轮只保留最值得处理的 Top 3 问题，避免优化记录变成审计报告仓库。
