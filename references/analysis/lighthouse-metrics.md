---
name: lighthouse-metrics
description: >
  Lighthouse 性能指标口径。覆盖 Performance 分数构成、5 个核心指标的含义、阈值、
  指标间关系，以及 LCP/CLS 的基础诊断口径。
metadata:
  type: reference
  parent: perf-optimizer
  version: "3.0"
---

# Lighthouse 性能指标口径

本文件用于统一 Lighthouse Performance 指标口径，帮助判断哪个指标异常以及应进入哪类分析。这里可以包含基础诊断口径，但不展开具体修复手册；具体 Top 问题筛选见 [lighthouse-opportunities.md](lighthouse-opportunities.md)，具体改法见 `references/optimization/`。

> 以下阈值和权重来自 [Lighthouse Performance Scoring](https://developer.chrome.com/docs/lighthouse/performance/performance-scoring)，与 Chrome DevTools Lighthouse 面板一致。

---

## Performance 分数构成

Lighthouse Performance 分数由以下指标加权计算：

| 指标 | 权重 | 衡量内容 |
|------|------|---------|
| **TBT**（Total Blocking Time） | 30% | 主线程被长任务阻塞的总时间 |
| **LCP**（Largest Contentful Paint） | 25% | 最大可见内容元素渲染时间 |
| **CLS**（Cumulative Layout Shift） | 25% | 累积布局偏移 |
| **SI**（Speed Index） | 10% | 页面内容可见填充速度 |
| **FCP**（First Contentful Paint） | 10% | 首次内容绘制 |

---

## 评分等级

| 分数 | 等级 | 含义 |
|------|------|------|
| 90–100 | 绿色（Good） | 性能良好 |
| 50–89 | 橙色（Needs Improvement） | 有优化空间 |
| 0–49 | 红色（Poor） | 性能差，需要重点优化 |

---

## 5 个核心指标详解

### 1. FCP（First Contentful Paint）— 首次内容绘制

浏览器渲染出第一个 DOM 内容的时间。

- **Good:** ≤ 1.8s（评分 100–90）
- **Needs Improvement:** 1.8s – 3.0s（评分 89–50）
- **Poor:** > 3.0s（评分 49–0）

**关注点：** FCP 高通常意味着服务器响应慢或渲染阻塞资源多。
**关联优化：** TTFB、渲染阻塞资源、关键 CSS 内联。

### 2. LCP（Largest Contentful Paint）— 最大内容绘制

首屏最大可见元素的渲染完成时间。这是用户感知加载速度的核心指标。

- **Good:** ≤ 2.5s（评分 100–90）
- **Needs Improvement:** 2.5s – 4.0s（评分 89–50）
- **Poor:** > 4.0s（评分 49–0）

**关注点：** Google 按第 75 百分位衡量。

#### LCP 基础诊断口径

LCP 通常可以拆成四个阶段。若 Chrome DevTools MCP trace 可用，优先用 `LCPBreakdown` 验证哪个阶段占比最大。

| 子阶段 | 判断重点 | 典型含义 |
|--------|----------|----------|
| TTFB | 是否 > 800ms | 服务器响应慢、网络链路慢、后端渲染或接口慢 |
| 加载延迟 | LCP 资源是否很晚才开始下载 | 资源发现晚、缺少 preload、被 CSS/JS 阻塞、关键请求链过深 |
| 加载时长 | LCP 资源下载是否慢 | 图片/字体/脚本过大、压缩不足、网络或 CDN 慢 |
| 渲染延迟 | 资源到达后是否迟迟不显示 | JS 解析执行多、CSR 渲染晚、样式计算或布局成本高 |

诊断时只确定瓶颈阶段和证据，不在本文件展开具体改法。具体候选筛选交给 [lighthouse-opportunities.md](lighthouse-opportunities.md)。

### 3. CLS（Cumulative Layout Shift）— 累积布局偏移

页面加载过程中的意外布局偏移总量。公式：影响分数 × 距离分数。

- **Good:** ≤ 0.1（评分 100–90）
- **Needs Improvement:** 0.1 – 0.25（评分 89–50）
- **Poor:** > 0.25（评分 49–0）

**关注点：** 页面元素是否在加载过程中跳动。

#### CLS 基础诊断口径

CLS 异常时先判断布局偏移来源类型，再决定是否进入 Top 问题。若 trace 可用，优先用布局偏移 source；否则用 DOM/snapshot 和页面结构辅助判断。

| 来源类型 | 判断重点 | 典型证据 |
|----------|----------|----------|
| 图片/视频无尺寸 | 加载前是否未预留空间 | `<img>`/媒体元素缺少尺寸或比例约束 |
| 广告/iframe/动态内容 | 是否后插入并挤动已有内容 | 视口上方插入内容、容器无预留高度 |
| Web 字体 | 字体替换是否导致文本尺寸变化 | 自定义字体加载后文字宽高变化 |
| 动画/交互 | 是否改变几何属性触发布局 | `height`、`width`、`top`、`left` 参与过渡 |

诊断时只标注来源类型和证据，不在本文件展开具体修复实现。

### 4. TBT（Total Blocking Time）— 总阻塞时间

FCP 之后，主线程被长任务（> 50ms）阻塞的累计时间。

- **Good:** ≤ 200ms（评分 100–90）
- **Needs Improvement:** 200ms – 600ms（评分 89–50）
- **Poor:** > 600ms（评分 49–0）

**关注点：** TBT 权重最高（30%），反映主线程阻塞程度。很多人只关注 LCP 和 CLS，忽略 TBT。
**关联优化：** JS 执行优化、代码分割、第三方脚本延迟加载。

### 5. SI（Speed Index）— 速度指数

页面内容可见区域被填充的速度（基于视频帧分析）。

- **Good:** ≤ 3.4s（评分 100–90）
- **Needs Improvement:** 3.4s – 5.8s（评分 89–50）
- **Poor:** > 5.8s（评分 49–0）

**关注点：** 综合反映视觉加载体验，受 FCP、LCP、渲染策略共同影响。如果 SI 远差于 FCP/LCP，可能是渐进式渲染不足。
**关联优化：** 关键 CSS 内联、首屏内容优先渲染、减少渲染阻塞。

---

## 指标间的关系

```
用户感知时间线：
FCP → LCP → SI
 ↑      ↑     ↑
首次    最大   视觉
内容    内容   填充
可见    可见   完成

TBT 贯穿 FCP 之后的加载期间，衡量主线程阻塞程度
CLS 贯穿整个加载过程，衡量布局稳定性
```

**快速诊断：**
- FCP 高 + LCP 高 → 服务器/网络问题或渲染阻塞
- FCP 正常 + LCP 高 → 资源加载或渲染问题
- TBT 高 → JS 执行问题
- CLS 高 → 布局稳定性问题
- SI 差但其他指标 OK → 渐进式渲染不足

---

## 分析流程

### Step 1: 看分数，定优先级

```
Performance < 50? → 需要重点优化，先找最大的瓶颈
Performance 50-89? → 有优化空间，按权重排序优化
Performance > 90? → 已经不错，关注细节优化
```

### Step 2: 看 Metrics，定位瓶颈类型

按权重从高到低检查：TBT(30%) → LCP(25%) → CLS(25%) → SI(10%) → FCP(10%)

### Step 3: 交叉验证

Lighthouse 是实验室数据，要和 `performance_start_trace` 的实际追踪数据交叉验证：
- Lighthouse 说 LCP 高 → 看 trace 的 LCPBreakdown 确认是哪个子指标
- Lighthouse 说 TBT 高 → 看 trace 的主线程任务确认阻塞来源
- Lighthouse 说 CLS 高 → 看 trace 的布局偏移源确认

---

## 常见误区

- **不要只看分数：** 一个 90 分的页面可能 LCP 仍然 > 4s（其他指标拉高了分数）
- **不要忽略 TBT：** 权重最高（30%），反映主线程阻塞程度
- **实验室数据 ≠ 真实用户数据：** 优化后要关注 CrUX 的真实数据变化
- **不要盲目优化所有指标：** 根据权重和实际数据决定优先级
