---
name: record-template
description: >
  可追踪的轻量性能优化记录模板。Markdown 记录每一步的关键动作、决策、核心指标和结论；
  原始 Lighthouse JSON 作为 artifacts 附件按规则保留，避免 round 记录膨胀。
metadata:
  type: reference
  parent: perf-optimizer
  version: "4.0"
---

# 可追踪的轻量性能优化记录模板

记录目标是回答四件事：**每一步做了什么、为什么改、改了什么、有没有变好**。

Markdown 记录步骤、决策和结论；原始 Lighthouse JSON 和其他大体量证据放入
`perf-record/artifacts/`。不要把完整 Lighthouse Opportunities、Diagnostics、Best Practices 明细复制进 Markdown。

## 记录原则

- 每个阶段都要有痕迹：PRECHECK、PROFILE、MEASURE、ANALYZE、SUGGEST、EXECUTE、VERIFY、RECORD 至少各一行。
- 每行只记录关键动作、产出、状态和证据位置，不写长篇过程。
- 具体审计明细、完整 URL 列表、完整 trace 数据放 artifacts 或原始工具输出，不贴进 Markdown。
- 决策必须可追溯：每个 Top 问题要能追到 Lighthouse audit、MCP trace insight、资源 URL 或源码位置。
- 改动必须能回看：记录改了哪些文件、对应哪个问题、验证是否通过。

## 目录结构

```text
perf-record/
├── summary.md
├── round-1.md
├── round-2.md
├── final-report.md
└── artifacts/
    ├── round-1-home-baseline-lighthouse.json
    ├── round-1-home-verify-lighthouse.json
    └── round-2-home-verify-lighthouse.json
```

## 原始 JSON 保留规则

- 默认保存原始 Lighthouse JSON，但只作为附件，不贴入 Markdown。
- 每个页面每轮最多保存 2 个 JSON：`baseline` 和 `verify`。
- 临时试跑、失败测量、重复测量不进入 `artifacts/`；需要排查时放临时目录。
- 文件名使用：`round-{N}-{page-slug}-{baseline|verify}-lighthouse.json`。
- 最终归档时至少保留首轮 baseline 和最终 verify；中间轮次 JSON 可按需清理。

## summary.md

```markdown
# 性能优化摘要

## 项目

- 名称：{name}
- 技术栈：{Vue/React/Angular/其他}
- 构建工具：{Webpack/Vite/其他}
- 包管理器：{npm/yarn/pnpm}
- 类型：{单体/微前端}
- Dev server：{URL 或端口}
- 认证方式：{无/表单登录/SSO/token/其他}

## 工具状态

- Node/npm：{可用/不可用，版本}
- Lighthouse CLI：{可用/不可用，版本或处理方式}
- Chrome DevTools MCP：{可用/不可用/降级}
- 降级影响：{无/缺少 trace insight/缺少 browser navigation/其他}
- 用户选择：{继续/先配置工具/降级继续/停止}

## 测量范围

| 页面 | URL | 类型 | 备注 |
|------|-----|------|------|
| 首页 | / | 入口页 | baseline 页面 |
| 仪表盘 | /dashboard | 数据密集页 | 登录后 |

## 当前状态

| 轮次 | 日期 | 页面数 | Performance | Best Practices | 结论 |
|------|------|--------|-------------|----------------|------|
| 初始 | {date} | {n} | {最差/平均} | {最差/平均} | {主要瓶颈} |
| 第 1 轮 | {date} | {n} | {before -> after} | {before -> after} | {继续/达标} |

## 轮次索引

| 轮次 | 文件 | 状态 | 主要问题 | 主要改动 |
|------|------|------|----------|----------|
| 第 1 轮 | round-1.md | {进行中/完成/停止} | {Top 1 摘要} | {改动摘要} |

## artifacts

| 文件 | 用途 |
|------|------|
| artifacts/round-1-home-baseline-lighthouse.json | 首页首轮基线 |
| artifacts/round-1-home-verify-lighthouse.json | 首页首轮复测 |
```

## round-N.md

```markdown
# 第 N 轮性能优化

## 步骤日志

每个阶段一行，保持短。`证据/产物` 写文件、命令摘要、artifact 或关键引用。`用户确认` 记录该 Step 完成后的人工决策，不能空缺。

| Step | 动作 | 证据/产物 | 状态 | 用户确认 | 备注 |
|------|------|-----------|------|----------|------|
| PRECHECK | {检查 Node/npm、Lighthouse、MCP} | summary.md/工具输出 | {完成/失败/降级} | {继续/配置工具/降级/停止} | {工具状态和降级影响} |
| PROFILE | {生成/复用项目画像} | summary.md | {完成/跳过} | {继续/修改/跳过/停止} | {关键假设或阻塞} |
| MEASURE | {baseline 测量页面} | artifacts/{baseline json} | {完成/失败/降级} | {继续/修改/跳过/停止} | {MCP/CLI/登录说明} |
| ANALYZE | {筛选候选问题} | Top 问题表 | {完成} | {继续/修改/跳过/停止} | {候选数量/合并规则} |
| SUGGEST | {输出建议并等待选择} | 建议表/用户选择 | {完成/等待} | {选择编号/修改/停止} | {选择编号} |
| EXECUTE | {执行改动} | 文件改动表/构建结果 | {完成/失败/跳过} | {继续/修改/停止} | {失败原因或跳过原因} |
| VERIFY | {复测同页面同条件} | artifacts/{verify json} | {完成/失败/降级} | {继续/修改/停止} | {是否可比} |
| RECORD | {更新总结和下一步} | 本文件/summary.md | {完成} | {下一轮/最终报告/停止} | {继续/停止} |

## 测量条件

- 页面：{页面名和 URL，多个页面用逗号分隔}
- 模式：{desktop/mobile}
- 登录态：{已登录/未登录/不需要}
- 测量方式：{Chrome DevTools MCP + Lighthouse CLI / 仅 Lighthouse CLI / 其他降级方式}
- Lighthouse：`performance,best-practices`
- artifacts：{baseline JSON 路径}，{verify JSON 路径}

## 基线

| 页面 | FCP | LCP | TBT | SI | CLS | Perf | BP |
|------|-----|-----|-----|----|-----|------|----|
| 首页 | {ms} | {ms} | {ms} | {ms} | {value} | {score} | {score} |

## Top 问题

只保留本轮最值得处理的 3 个问题。每一项必须来自 Lighthouse JSON、MCP trace 或明确的源码证据。

| # | 指标 | 优先级 | 问题 | 证据/位置 | 可控性 | 处理方向 |
|---|------|--------|------|-----------|--------|----------|
| 1 | LCP | 高 | {问题摘要} | {audit/资源/节点 + 节省值} | {项目可处理/需外部协作/暂不可处理} | {方向} |
| 2 | TBT | 中 | {问题摘要} | {audit/任务/文件} | {项目可处理/需外部协作/暂不可处理} | {方向} |
| 3 | BP | 中 | {问题摘要} | {失败审计项/库名版本/错误} | {项目可处理/需外部协作/暂不可处理} | {方向} |

## 建议与选择

记录给用户的建议和最终选择，不复制长对话。

| 建议项 | 处理方向 | 用户选择 | 备注 |
|--------|----------|----------|------|
| #1 | {方向摘要} | {选中/跳过} | {原因，可空} |

## 本轮改动

| 文件 | 改动 | 对应问题 | 验证点 |
|------|------|----------|--------|
| {path} | {简述改动} | #{编号} | {构建/页面/指标} |

构建验证：{通过/失败/未运行，原因}

## 复测

| 页面 | 指标 | 优化前 | 优化后 | 变化 | 状态 |
|------|------|--------|--------|------|------|
| 首页 | LCP | {ms} | {ms} | {-x%} | {达标/未达标/恶化} |
| 首页 | TBT | {ms} | {ms} | {-x%} | {达标/未达标/恶化} |
| 首页 | Performance | {score} | {score} | {+x} | {达标/未达标/恶化} |
| 首页 | Best Practices | {score} | {score} | {+x} | {达标/未达标/恶化} |

## 结论

- 结果：{达标/继续优化/需要外部或架构处理}
- 最大收益：{一句话}
- 遗留问题：{最多 3 条}
- 下一步：{下一轮优先处理什么，或停止原因}
```

## final-report.md

```markdown
# 性能优化最终报告

## 总体结果

| 指标 | 初始 | 最终 | 变化 |
|------|------|------|------|
| FCP（最差页面） | {ms} | {ms} | {-x%} |
| LCP（最差页面） | {ms} | {ms} | {-x%} |
| TBT（最差页面） | {ms} | {ms} | {-x%} |
| SI（最差页面） | {ms} | {ms} | {-x%} |
| CLS（最差页面） | {value} | {value} | {-x%} |
| Performance | {score} | {score} | {+x} |
| Best Practices | {score} | {score} | {+x} |

## 完成的改动

| 轮次 | 选中问题 | 主要改动 | 影响指标 | 结果 |
|------|----------|----------|----------|------|
| 第 1 轮 | #{编号} {问题摘要} | {改动摘要} | {LCP/TBT/BP} | {改善摘要} |

## 遗留问题

- {问题}：{为什么未处理/需要谁处理/建议方案}

## artifacts 索引

| 文件 | 说明 |
|------|------|
| artifacts/{file}.json | {首轮基线/最终复测/关键中间结果} |
```
