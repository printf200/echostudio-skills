---
name: echostudio-douyin-hot
description: 抖音起号玩法、热门飙升 BGM、链接/口令拆解、OAuth 个人作品同步与零基础爆款视频拍摄教程助手（由 EchoStudio 创作小憩驱动）。当用户询问「今天抖音有什么热点」「手势舞/换装转场/口播怎么拍」「今天拍什么」「解析这个抖音视频链接怎么拍」「热门飙升 BGM 推荐」「给我出几个翻拍角度」「零基础拍摄教程」「解锁完整教程 / 导演微调 / 导出脚本」「7天日更排期」「我绑定的抖音账号有哪些作品」或询问「怎么配置 EchoStudio API Key / 怎么登录绑定」时触发。
version: 1.2.0
---

# EchoStudio · 抖音起号玩法与零基础拍摄教程 Skill（v1.2.0）

通过 EchoStudio Open API（对齐 `douyin-hot v2.2.6` 与平台 `v26.1.86`），在 WorkBuddy / DeepSeek Harness / Claude Code 中严格按照 EchoStudio 线上工作台完整流程，获取 **6 大真实起号玩法、玩法分类标签、热门/飙升 BGM、关键词/玩法检索、抖音链接/口令解析、0 积分 3 角度导演策划、异步等待完成的逐镜头跟拍教程、30% 试看付费解锁、0 积分导演现场微调、Markdown 脚本导出、7 天日更排期与已绑定抖音账号作品读取**。

## 1. 配置 API Key（当用户问「怎么配置 API Key / 怎么登录 / 怎么获取密钥」或遇到 401/429 时）

**务必立即执行以下一键连接命令，自动拉起浏览器跳转到 EchoStudio 官网完成授权（支持微信/手机号/抖音一键登录，首次连接即赠 200 尝鲜积分）：**

```bash
node scripts/echostudio_cli.mjs connect --channel workbuddy --skill echostudio-douyin-hot
```

> 说明：
> - DeepSeek Harness 环境请将 `--channel` 改为 `deepseek-harness`；Claude Code 改为 `claude-code`。
> - 命令会自动打开用户的默认浏览器跳转到 `https://www.echostudio.top/open/connect?...`，并在终端打印可点击链接。
> - **请务必把终端输出的 `connectUrl` 链接直接展示给用户**，提示用户在网页扫码/抖音登录并点击「一键授权回传」（首次连接送 200 尝鲜积分）。
> - 如果用户在对话中粘贴了一串 `es_sk_...` 密钥，请执行以下命令保存（**切勿在回复中回显完整密钥**）：

```bash
node scripts/echostudio_cli.mjs set-key "<USER_API_KEY>"
```

---

## 2. 查 6 大真实起号玩法、飙升 BGM 与今日可拍热点（未登录每日免费体验 3 次）

```bash
# 6 大真实起号玩法与冷启动路线图（手势舞/换装转场/一人多角/对口型/历史解说/只露手口播）
node scripts/echostudio_cli.mjs playbooks

# 热门 / 飙升 / 精选 BGM 与卡点提示
node scripts/echostudio_cli.mjs music --board-type soar --playbook-key gesture_dance --limit 12

# 今日可拍抖音热点榜（默认推荐加上 --shootable-only）
node scripts/echostudio_cli.mjs trends --shootable-only --limit 10 --play-style "<可选玩法>" --keyword "<可选关键词>"
```

- 必须在回复末尾保留接口返回的 `_meta.webUrl`（例如：`在 EchoStudio 网页工作台查看完整热榜与拍摄清单：<webUrl>`）。
- 若返回 `42901`（今日免费次数用完），立即执行第 1 节的 `connect` 命令并展示官网授权链接。

---

## 3. 玩法品类检索、关键词主动搜索与抖音链接解析（需已连接 API Key）

```bash
# 获取后台运营的玩法品类标签 wall（含示例关键词）
node scripts/echostudio_cli.mjs play-categories

# 按关键词或玩法风格搜索可拍热点与模板
node scripts/echostudio_cli.mjs search --keyword "星期几变装" --shootable-only --sort-by likes

# 解析用户粘贴的抖音视频链接或分享口令（提取标题、作者与可参考信息）
node scripts/echostudio_cli.mjs parse-link --url "https://v.douyin.com/xxxx/"
```

---

## 4. 0 积分 AI 拍热点导演 · 3 角度策划（需已连接 API Key，0 积分免费）

先给用户出 3 个不同切入角度（含推荐玩法与开头钩子），用户选中后再生成完整分镜教程：

```bash
node scripts/echostudio_cli.mjs angles --topic-id "<TOPIC_UUID>" --playbook-key gesture_dance --appearance-mode face
```

- 无 `topicId` 时也可传 `--title "<自由主题>"`；`--appearance-mode` 可选 `face` / `no_face` / `hands_only`。

---

## 5. 生成、异步等待、试看解锁、导演微调与导出拍摄教程

在线上 `douyin-hot v2.2.6` 中，教程生成属于异步流水线（`pending -> fetching -> analyzing -> scripting -> publishing -> completed`）。CLI 默认会自动轮询等待生成完成并返回完整分镜、提词器台词与发布物料：

```bash
# 生成完整教程（默认自动轮询等待至 completed/failed，可加 --no-wait 立即返回任务 ID）
node scripts/echostudio_cli.mjs tutorial --topic-id "<TOPIC_UUID>" --playbook-key outfit_transition --appearance-mode no_face

# 先生成 30% 免费试看（--preview），用户满意后再付费解锁
node scripts/echostudio_cli.mjs tutorial --keyword "星期几变装" --video-url "<可选抖音链接>" --angle-title "<可选角度>" --preview

# 查看历史教程列表 & 单独查询教程实时状态/完整分镜
node scripts/echostudio_cli.mjs tutorials --page 1 --page-size 10
node scripts/echostudio_cli.mjs tutorial-detail --id "<TUTORIAL_UUID>"

# 解锁 30% 试看教程为完整版本（默认自动等待脚本环节生成完成）
node scripts/echostudio_cli.mjs unlock-tutorial --id "<TUTORIAL_UUID>"

# 0 积分 AI 导演现场微调（例如：换成室内桌面场景、只拍手不出镜）
node scripts/echostudio_cli.mjs refine-tutorial --id "<TUTORIAL_UUID>" --instruction "主角只露手不出镜，把场景改成咖啡馆桌面"

# 导出完整拍摄教程 Markdown（含分镜表、配乐卡、提词器口播稿）
node scripts/echostudio_cli.mjs export-tutorial --id "<TUTORIAL_UUID>"
```

- 若返回 `40101`（未配置 API Key），自动执行第 1 节 `connect` 跳转官网授权，完成后重试。
- 输出结果务必保留 `_meta.webUrl`（直达 `/apps/douyin-hot/tutorial/<id>`），方便用户在网页端直接打开内置提词器或嵌播参考原视频。

---

## 6. 7 天日更起号排期包 & 抖音官方 OAuth 账号作品同步

```bash
# 生成并保存 7 天日更起号排期
node scripts/echostudio_cli.mjs weekly-plan --industry "美妆护肤" --goal "涨粉起号" --seed-keyword "新手变装"

# 查询历史 7 天排期列表
node scripts/echostudio_cli.mjs weekly-plans

# 检查抖音开放平台账号绑定状态，并拉取个人已绑定抖音号的作品列表用于复刻灵感
node scripts/echostudio_cli.mjs oauth-status
node scripts/echostudio_cli.mjs oauth-videos --cursor 0 --count 12
```

---

## 7. 查看当前账号与积分余额

```bash
node scripts/echostudio_cli.mjs me
```
