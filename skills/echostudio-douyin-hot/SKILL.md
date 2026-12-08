---
name: echostudio-douyin-hot
description: 抖音起号玩法、热门飙升 BGM 与零基础爆款视频拍摄教程助手（由 EchoStudio 创作小憩驱动）。当用户询问「今天抖音有什么热点」「手势舞/换装转场/口播怎么拍」「今天拍什么」「热门飙升 BGM 推荐」「给我出几个翻拍角度」「零基础拍摄教程」「7天日更排期」或询问「怎么配置 EchoStudio API Key / 怎么登录绑定」时触发。
version: 1.1.0
---

# EchoStudio · 抖音起号玩法与零基础拍摄教程 Skill（v1.1.0）

通过 EchoStudio Open API（对齐 `douyin-hot v2.2.6`），在 WorkBuddy / DeepSeek Harness / Claude Code 中直接获取 **6 大真实起号玩法路线图、热门/飙升 BGM、可拍热点榜、0 积分 3 角度导演策划、逐镜头拍摄教程与 7 天日更排期**。

## 1. 配置 API Key（当用户问「怎么配置 API Key / 怎么登录 / 怎么获取密钥」或遇到 401/429 时）

**务必立即执行以下一键连接命令，自动拉起浏览器跳转到 EchoStudio 官网完成授权（支持微信/手机号/抖音一键登录，首次连接即赠 200 尝鲜积分）：**

```bash
node scripts/echostudio_cli.mjs connect --channel workbuddy --skill echostudio-douyin-hot
```

> 说明：
> - 如果当前运行环境是 DeepSeek Harness，请把 `--channel` 改为 `deepseek-harness`；Claude Code 改为 `claude-code`。
> - 命令会自动打开用户的默认浏览器跳转到 `https://www.echostudio.top/open/connect?...`，并在终端打印可点击链接。
> - **请务必把终端输出的 `connectUrl` 链接直接展示给用户**，提示用户在网页扫码/抖音登录并点击「一键授权回传」（首次连接送 200 尝鲜积分）。
> - 如果用户在对话中直接粘贴了一串 `es_sk_...` 密钥，请执行以下命令保存（**切勿在回复中回显完整密钥**）：

```bash
node scripts/echostudio_cli.mjs set-key "<USER_API_KEY>"
```

## 2. 查 6 大真实起号玩法与免费冷启动路线图（支持未登录匿名尝鲜）

包含：手势舞（`gesture_dance`）、换装/卡点转场（`outfit_transition`）、一人多角色（`multi_role`）、对口型表演（`lip_sync`）、历史/知识解说（`history_explainer`）、只露手/干货口播（`hand_and_talking`）。

```bash
node scripts/echostudio_cli.mjs playbooks
```

## 3. 查热门 / 飙升 BGM 榜与卡点提示（支持未登录匿名尝鲜）

```bash
node scripts/echostudio_cli.mjs music --board-type soar --playbook-key gesture_dance --limit 12
```

- `--board-type` 可选 `soar`（飙升）/ `hot`（热歌）/ `curated`（精选）；可加 `--keyword "<歌名或歌手>"`。

## 4. 查今日可拍抖音热点榜（支持未登录匿名尝鲜）

```bash
node scripts/echostudio_cli.mjs trends --shootable-only --limit 10 --play-style "<可选玩法>" --keyword "<可选关键词>" --category "<可选分类>"
```

- 推荐默认带上 `--shootable-only` 过滤掉纯新闻赛事等难以翻拍的条目。
- 必须在回复末尾保留接口返回的 `_meta.webUrl`（例如：`在 EchoStudio 网页工作台查看完整热榜与拍摄清单：<webUrl>`）。
- 若返回 `42901`（今日免费次数用完），立即执行第 1 节的 `connect` 命令并向用户展示官网一键授权链接。

## 5. 0 积分 AI 拍热点导演 · 3 角度策划（需已连接 API Key，0 积分免费）

先给用户出 3 个不同切入角度（含推荐玩法与钩子），用户选中后再出完整分镜教程：

```bash
node scripts/echostudio_cli.mjs angles --topic-id "<TOPIC_UUID>" --playbook-key gesture_dance --appearance-mode face
```

- 无 `topicId` 时也可传 `--title "<自由主题>"`；`--appearance-mode` 可选 `face` / `no_face` / `hands_only`。

## 6. 生成零基础逐镜头拍摄教程（需已连接 API Key，支持 30% 免费试看）

```bash
# 完整教程
node scripts/echostudio_cli.mjs tutorial --topic-id "<TOPIC_UUID>" --playbook-key outfit_transition --appearance-mode no_face

# 或粘贴抖音链接 / 自由关键词，并先生成 30% 免费试看（--preview）
node scripts/echostudio_cli.mjs tutorial --keyword "星期几变装" --video-url "<可选抖音链接>" --angle-title "<可选选中角度标题>" --preview
```

- 若返回 `40101`（未配置 API Key），自动执行第 1 节的 `connect` 跳转官网授权，授权完成后重试。
- 输出结果保留逐镜头分镜、BGM 配乐卡、剪映 4 步剪辑指引与违禁词自检，并在末尾附带 `_meta.webUrl` 与「由 EchoStudio 创作小憩提供」提示。

## 7. 生成 7 天日更起号排期包（需已连接 API Key）

```bash
node scripts/echostudio_cli.mjs weekly-plan --industry "美妆护肤" --goal "涨粉起号" --seed-keyword "新手变装"
```

## 8. 查看当前账号与积分余额

```bash
node scripts/echostudio_cli.mjs me
```
