---
name: references-index
description: >
  perf-optimizer references 目录索引。说明每个参考文件在性能优化流程中的职责和读取时机。
metadata:
  type: reference
  parent: perf-optimizer
  version: "1.0"
---

# References Index

`references/` 是 `perf-optimizer` 的内部参考流程和决策资料。主流程在 `skill.md`，这里的文件按阶段提供证据收集、分析、执行和记录规则。

## Flow Map

| 阶段 | 读取文件 | 作用 |
|------|----------|------|
| Step 1 PROFILE | [project-perf-profile.md](project-perf-profile.md) | 生成性能优化所需的轻量项目画像 |
| Step 2/6 MEASURE/VERIFY | [measurement/mcp-tools.md](measurement/mcp-tools.md) | 浏览器测量、Lighthouse CLI、trace 和代码定位工具 |
| 登录页面 | [measurement/login-flow.md](measurement/login-flow.md) | 登录态和认证页面处理 |
| Step 3 ANALYZE | [analysis/lighthouse-metrics.md](analysis/lighthouse-metrics.md) | 指标口径、权重、阈值、LCP/CLS 基础诊断 |
| Step 3 ANALYZE | [analysis/lighthouse-opportunities.md](analysis/lighthouse-opportunities.md) | 从 Opportunities/Diagnostics 筛选 Performance 候选问题 |
| Step 3 ANALYZE | [analysis/lighthouse-best-practices.md](analysis/lighthouse-best-practices.md) | 从 Best Practices 扣分项筛选 BP 候选问题 |
| Step 5 EXECUTE | [optimization/build-config.md](optimization/build-config.md) | 构建配置类修复方案 |
| Step 5 EXECUTE | [optimization/resource-optimization.md](optimization/resource-optimization.md) | 图片、字体、第三方脚本、缓存类修复方案 |
| Step 5 EXECUTE | [optimization/code-level.md](optimization/code-level.md) | LCP/TBT/CLS 相关代码层修复方案 |
| Step 5 EXECUTE | [optimization/microfrontend.md](optimization/microfrontend.md) | 微前端特有性能问题修复方案 |
| Step 7 RECORD | [record-template.md](record-template.md) | 可追踪步骤日志、轻量结果模板和 artifacts 保留规则 |

## File Roles

- `project-perf-profile.md`：准备测量上下文，只输出对性能优化有用的项目画像。
- `measurement/`：回答“怎么测、怎么定位证据”。
- `analysis/`：回答“哪些问题值得进入 Top 问题”。
- `optimization/`：回答“用户选择问题后，方案应怎么落到代码/配置/资源”。
- `record-template.md`：回答“如何让每一步可追踪，同时少而准地记录过程和结果”。

## Reading Rule

不要一次性读取所有参考文件。按当前阶段和问题类型读取：

- 还没测量：只读 `project-perf-profile.md` 和必要的 `measurement/*`。
- 已有 Lighthouse 结果：读 `analysis/*`。
- 用户确认要改：只读对应的 `optimization/*`。
- 需要产出记录：读 `record-template.md`。
