---
name: echostudio-novel-studio
description: 网文开书灵感、爆款书名、立项建书、整书体检与创作/AI影视 Skill 广场助手（由 EchoStudio 创作小憩驱动）。当用户询问「写小说」「网文开书灵感」「起一个爆款网文书名」「帮我建一本新小说」「查看我的小说列表」「帮我整书体检」「有哪些 AI 影视或写作 Skill」或询问「怎么配置 EchoStudio API Key / 怎么登录绑定」时触发。
version: 1.1.0
---

# EchoStudio · 网文开书与创作工作台 Skill（v1.1.0）

通过 EchoStudio Open API（对齐 `ai-script v3.6.415` 与平台 `v26.1.85`），在 WorkBuddy / DeepSeek Harness / Claude Code 中直接调用创作小憩的开书灵感、爆款书名、云端建书立项、整书体检与广场 Skill 检索能力，并一键打开 EchoStudio 网页工作台继续长篇续写、故事圣经管理与多角色配音。

## 1. 配置 API Key（当用户问「怎么配置 API Key / 怎么登录 / 怎么获取密钥」或遇到 401/429 时）

**务必立即执行以下一键连接命令，自动拉起浏览器跳转到 EchoStudio 官网完成授权（支持微信/手机号/抖音一键登录，首次连接即赠 200 尝鲜积分）：**

```bash
node scripts/echostudio_cli.mjs connect --channel workbuddy --skill echostudio-novel-studio
```

> 说明：
> - 如果当前运行环境是 DeepSeek Harness，请把 `--channel` 改为 `deepseek-harness`；Claude Code 改为 `claude-code`。
> - 命令会自动打开用户默认浏览器跳转到 `https://www.echostudio.top/open/connect?...`，并在终端打印可点击链接。
> - **请务必把终端输出的 `connectUrl` 链接直接展示给用户**，提示用户在网页扫码/抖音登录并点击「一键授权回传」（首次连接送 200 尝鲜积分）。
> - 如果用户在对话中粘贴了一串 `es_sk_...` 密钥，请执行以下命令保存（**切勿在回复中回显完整密钥**）：

```bash
node scripts/echostudio_cli.mjs set-key "<USER_API_KEY>"
```

## 2. 生成网文开书灵感（支持未登录匿名体验每日 2 次）

```bash
node scripts/echostudio_cli.mjs inspiration --genre "都市悬疑" --seed "小人物利用规则差翻盘" --audience male --length long --count 3
```

- `--audience` 可选 `male`（男频）/ `female`（女频）/ `all`；`--length` 可选 `short` / `long`。
- 展示结果后，引导用户挑选心仪方案进入起书名或建书，并在末尾保留 `_meta.webUrl` 网页工作台入口。
- 若返回 `42901`（今日免费体验次数用完），立即执行第 1 节的 `connect` 跳转官网授权。

## 3. 生成爆款书名候选（需已连接 API Key）

```bash
node scripts/echostudio_cli.mjs titles --scene "<一句话卖点或开篇场景>" --genre "都市悬疑" --audience male --style "番茄爆款流" --count 6
```

## 4. 查看我的云端作品列表（需已连接 API Key）

```bash
node scripts/echostudio_cli.mjs books
```

## 5. 一键在 EchoStudio 云端建书立项（需已连接 API Key）

```bash
node scripts/echostudio_cli.mjs create-book --title "<书名>" --genre "<题材>" --description "<故事简介>"
```

- 建书成功后，**务必向用户展示返回的 `_meta.webUrl`**（直达 `/apps/ai-script/script/edit/<scriptId>`），方便用户一键打开 EchoStudio 网页版编辑器使用故事圣经、统一卷纲、AI 封面升级、批量写章与有声书配音。

## 6. 发起整书体检（需已连接 API Key）

```bash
node scripts/echostudio_cli.mjs full-review --book-id "<SCRIPT_UUID>"
```

## 7. 检索 EchoStudio 广场公开 Skill（含 23 项 AI 影视与网文创作 Skill）

```bash
node scripts/echostudio_cli.mjs skills --keyword "<可选关键词>" --category "<可选分类>" --limit 15
```

## 8. 查看当前账号与积分余额

```bash
node scripts/echostudio_cli.mjs me
```
