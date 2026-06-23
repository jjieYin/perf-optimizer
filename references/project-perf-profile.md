---
name: project-perf-profile
description: >
  性能优化前的轻量项目画像参考流程。用于确认项目根目录、启动方式、测量页面、
  登录/状态前置条件、构建工具和微前端信号。
metadata:
  type: reference
  parent: perf-optimizer
  version: "1.0"
---

# 项目性能画像

创建一份只服务于后续性能优化的轻量项目画像。不要做通用代码审计，不跑 Lighthouse，不修改项目代码。

## 目标

用本地文件证据回答这些问题：

- 应用如何启动，或本地如何访问？
- 哪些页面值得测量？
- Lighthouse 测量是否需要登录、cookie、token 或特定状态？
- 框架、构建工具、包管理器是什么？
- 是否是微前端应用，属于 host、child 还是不明确？
- 后续性能问题追源码时，哪些文件最相关？

## 工具原则

使用当前环境可用的本地文件搜索工具。优先选择快速搜索：

- 文件列表：`rg --files`；fallback：`find`、`Get-ChildItem -Recurse` 或等价工具。
- 文本搜索：`rg "pattern"`；fallback：`grep`、`Select-String` 或等价工具。
- 文件读取：只读取能支撑画像结论的文件。

不要依赖特定 agent 工具名，例如 `Explore`、`Glob`、`Grep`。如果工具不可用，使用当前环境最接近的本地能力。

## 探测步骤

### 1. 定位应用根目录

从当前目录开始，除非用户指定其他路径。通过以下信号定位最可能被测量的应用根目录：

- `package.json`
- 锁文件：`package-lock.json`、`pnpm-lock.yaml`、`yarn.lock`
- 配置文件：`vite.config.*`、`webpack.config.*`、`vue.config.*`、`next.config.*`、`angular.json`
- 源码目录：`src/`、`app/`、`pages/`

如果存在多个应用，列出候选并选择最可能需要测量的那个。优先选择有可运行 dev 脚本和用户可访问路由的应用。

### 2. 读取 package 和构建信号

读取 `package.json` 和必要的构建配置，提取：

- 包管理器：从锁文件判断
- `dev` / `start` / `build` 脚本
- 框架依赖：`vue`、`react`、`@angular/core`、`next`、`nuxt`、`svelte`
- 构建工具：`vite`、`webpack`、`@vue/cli-service`、`next`、`angular`
- 和性能相关的构建信号：bundle analyzer、gzip/brotli 插件、terser、splitChunks/manualChunks

### 3. 找候选测量页面

识别 1-5 个值得测量的页面：

- 入口/首页
- 核心业务页
- 数据密集页：表格、图表、长列表
- 资源重型页：图片、媒体、复杂首屏
- 登录页：如果认证阻断测量

优先从路由和页面文件中找证据：

- `src/router/**`、`src/routes/**`
- `src/pages/**`、`pages/**`、`app/**`
- `src/views/**`
- `src/App.*`、`src/main.*`、`src/index.*`

不要编造路由。无法确认精确 URL 时，输出 route candidate 和证据文件。

### 4. 判断认证和状态前置条件

只搜索足够判断 Lighthouse 是否能到达目标页面的信息：

- 文件名或路由：`login`、`auth`、`signin`、`callback`
- 关键词：`token`、`jwt`、`localStorage`、`sessionStorage`、`cookie`、`Authorization`、`oauth`、`sso`
- 路由守卫：`beforeEach`、`PrivateRoute`、`ProtectedRoute`、`canActivate`、`middleware`

输出置信度：`none`、`likely required`、`confirmed required` 或 `unknown`，并给出证据。

### 5. 判断微前端信号

检查 `package.json`、源码和构建配置：

- 依赖：`qiankun`、`single-spa`、`@module-federation`、`micro-app`、`wujie`
- 源码关键词：`registerMicroApps`、`loadMicroApp`、`registerApplication`、`start`、`preloadApp`
- 构建关键词：`ModuleFederationPlugin`、`federation`、`remoteEntry`、`exposes`、`remotes`

分类为：`none`、`host`、`child`、`unclear`，并引用证据。

## 输出模板

保持简洁，可直接写入 `perf-record/summary.md`。

```markdown
# Project Performance Profile

## App

- Root: {path}
- Framework: {framework or unknown}
- Build tool: {tool or unknown}
- Package manager: {npm/yarn/pnpm/unknown}
- Dev command: `{command or unknown}`
- Build command: `{command or unknown}`
- Dev URL/port: {known/inferred/unknown}

## Measurement Scope

| Page | URL or Route Candidate | Why Measure | Evidence |
|------|------------------------|-------------|----------|
| {name} | {url/route} | {entry/core/data-heavy/asset-heavy/login} | {file/path/keyword} |

## Measurement Preconditions

- Auth: {none/likely required/confirmed required/unknown}
- State/setup needed: {none/describe/unknown}
- Notes for Lighthouse CLI: {login/cookies/local env/mobile-desktop caveat}

## Performance-Relevant Code Map

| Area | File/Path | Why It Matters |
|------|-----------|----------------|
| Entry | {path} | startup and initial bundle |
| Routes | {path} | page selection |
| Build config | {path} | code splitting/compression/assets |
| Auth | {path or unknown} | measurement access |

## Microfrontend

- Status: {none/host/child/unclear}
- Evidence: {dependency/config/source keyword or none}

## Open Questions

- {Only list blockers that affect performance measurement. Use "None" if clear.}
```

## 规则

- 保持画像足够短，能直接放进性能优化记录。
- 优先写证据，不确定就标为 `unknown` 或 `unclear`。
- 不读取大型生成目录，除非确实需要：`node_modules`、`dist`、`build`、`.next`、`coverage`。
- 不提出性能优化方案。这里只准备测量上下文。
