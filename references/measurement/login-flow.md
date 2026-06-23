---
name: login-flow
description: >
  登录处理流程。测量需要认证页面时的标准化登录步骤和错误处理。
metadata:
  type: reference
  parent: perf-optimizer
  version: "2.0"
---

# 登录处理流程

当目标页面需要认证时，按以下流程处理。

## 前置条件

- 已通过 EXPLORE 阶段确认登录 URL 和登录方式
- 浏览器 MCP 连接正常

## 登录步骤

```
1. navigate_page(loginUrl)     → 导航到登录页
2. take_snapshot                → 获取页面元素，找到表单字段
3. fill_form                    → 填写用户名和密码
4. click                        → 点击登录按钮
5. wait_for                     → 等待登录完成（如跳转到首页）
6. navigate_page(targetUrl)     → 导航到目标页面
```

## 错误处理

| 情况 | 处理 |
|------|------|
| 登录页加载失败 | 重试 1 次，仍失败则提示用户手动登录 |
| 表单元素找不到 | 用 `take_screenshot` 查看页面状态，提示用户确认登录 URL |
| 登录后未跳转 | 用 `wait_for` 等待特定内容出现，超时后提示用户 |
| 验证码/二次验证 | 提示用户手动完成验证，然后继续 |
| 3 次重试均失败 | 停止登录流程，提示用户手动登录后告知继续 |

## 常见登录模式

### 标准表单登录

```
navigate_page("https://app.example.com/login")
take_snapshot → 找到 username/password input
fill_form([{uid: "username-input", value: "admin"}, {uid: "password-input", value: "xxx"}])
click("login-button")
wait_for(["Dashboard", "首页"], timeout: 10000)
```

### SSO/OAuth 登录

通常需要手动完成。提示用户：
> "请在浏览器中手动完成 SSO 登录，完成后告知我继续。"

### Token 注入（高级）

如果已有 token，可以用 `evaluate_script` 直接注入：
```javascript
() => {
  localStorage.setItem('token', 'xxx');
  location.reload();
}
```
