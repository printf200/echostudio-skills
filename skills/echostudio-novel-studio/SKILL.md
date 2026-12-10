---
name: echostudio-novel-studio
description: 网文开书灵感、爆款书名、合规建书（SmartWriter）、世界观初始化、章纲写章管线、审查精修、设定同步、AI封面、Copilot助手、整书体检与 AI 影视/写作 Skill 广场助手（由 EchoStudio 创作小憩驱动）。当用户询问「写小说」「网文开书灵感」「起一个爆款网文书名」「帮我建一本新小说」「写第几章」「给小说生成大纲世界观角色」「给小说做封面」「同步设定档案」「查看我的小说列表」「帮我整书体检」「有哪些 AI 影视或写作 Skill」或询问「怎么配置 EchoStudio API Key / 怎么登录绑定」时触发。
version: 1.2.0
---

# EchoStudio · 网文创作工作台 Skill（v1.2.0）

通过 EchoStudio Open API（对齐 `ai-script v3.6.415` 与平台 `v26.1.86`），在 WorkBuddy / DeepSeek Harness / Claude Code 中严格按照 EchoStudio 线上网页端的 **正常 SmartWriter 创作流水线** 建书、初始化设定、规划章纲、AI 写章、审校精修、同步设定、制作封面与对话调校，确保在助手内创建的作品回到网页端 100% 正常可用。

## ⚠️ 线上正常操作铁律（务必遵守）

1. **绝不裸建空壳旧书**：始终使用 `create-book` 建书，服务端会自动绑定匹配 `smartWriterGenreId`、启用 `smartWriterEnabled=true` 与产线配置，并自动为小说创建 `第1章`。
2. **总纲 / 世界观 / 卷纲 / 角色必须走 `setup-book` 或 `init-foundation`**：避免直接把大纲或设定塞进普通 `description` 后让网页端开书向导和记忆台账丢失上下文。
3. **AI 写章优先走 `write-chapter`（SmartWriter 管线）**：该命令会触发真实的多阶段写作、风格锚点、防 AI 痕检查及设定结算，而不是往章里硬塞无台账的裸草稿；写前建议用 `chapter-plan` 补齐目标与冲突。
4. **手动改稿（`update-chapter`）后若改写了剧情事实，请紧跟 `sync-state`**：确保人物矩阵、伏笔账本与章节摘要保持最新，避免后续写章前后矛盾。
5. **每次有作品链接的输出，务必在回复末尾保留 `_meta.webUrl`**（直达 `/apps/ai-script/script/edit/<bookId>`）。

---

## 1. 配置 API Key（当用户问「怎么配置 API Key / 怎么登录 / 怎么获取密钥」或遇到 401/429 时）

**务必立即执行以下一键连接命令，自动拉起浏览器跳转到 EchoStudio 官网完成授权（支持微信/手机号/抖音一键登录，首次连接即赠 200 尝鲜积分）：**

```bash
node scripts/echostudio_cli.mjs connect --channel workbuddy --skill echostudio-novel-studio
```

> 说明：
> - DeepSeek Harness 环境请将 `--channel` 改为 `deepseek-harness`；Claude Code 改为 `claude-code`。
> - 命令会自动打开用户默认浏览器跳转到 `https://www.echostudio.top/open/connect?...`，并在终端打印可点击链接。
> - **请务必把终端输出的 `connectUrl` 链接直接展示给用户**，提示用户在网页登录后点击「一键授权回传」。
> - 若用户已复制 `es_sk_...` 密钥，执行保存（**切勿在回复中回显完整密钥**）：

```bash
node scripts/echostudio_cli.mjs set-key "<USER_API_KEY>"
```

---

## 2. 开书前准备：查题材 / 生成开书灵感（匿名每日 2 次）/ 起爆款书名

```bash
# 查看可用 SmartWriter 题材档案与 genreId（已连接可用）
node scripts/echostudio_cli.mjs genres

# 生成开书灵感（未登录每日免费 2 次）
node scripts/echostudio_cli.mjs inspiration --genre "都市悬疑" --seed "小人物利用规则差翻盘" --audience male --length long --count 3

# 生成爆款书名候选（需已连接）
node scripts/echostudio_cli.mjs titles --scene "<一句话卖点或开篇场景>" --genre "都市悬疑" --audience male --style "番茄爆款流" --count 6
```

---

## 3. 合规建书与开书设定落库（自动启用 SmartWriter + 创建第 1 章）

```bash
# 方式 A：基础建书（自动匹配 smartWriterGenreId、启用 SmartWriter 并新建第1章）
node scripts/echostudio_cli.mjs create-book --title "<书名>" --genre "都市悬疑" --audience male --length long --description "<故事简介>"

# 方式 B：携带总纲 / 世界观 / 卷纲 / 角色一键完整开书（对齐网页开书向导持久化）
node scripts/echostudio_cli.mjs create-book \
  --title "<书名>" --genre "都市悬疑" --audience male --length long --perspective third \
  --description "<简介>" --outline "<总纲>" --worldview "<世界观 story_bible>" \
  --volumes-json '[{"title":"第1卷","chapterRange":"第1-20章","body":"卷纲内容"}]' \
  --characters-json '[{"name":"主角名","role":"主角","personality":"冷静果断"}]'

# 对既有作品补存开书向导设定（总纲/世界观/卷纲/角色矩阵）
node scripts/echostudio_cli.mjs setup-book --book-id "<SCRIPT_UUID>" --outline "<总纲>" --worldview "<世界观>"

# 或直接调用 SmartWriter Architect 自动生成完整基础设定（SSE 流式等待完成，消耗生图/模型积分）
node scripts/echostudio_cli.mjs init-foundation --book-id "<SCRIPT_UUID>" --title "<书名>" --genre "都市悬疑" --instructions "<补充设定要求>"
```

---

## 4. 章节管理、章纲规划与 SmartWriter AI 写章 / 审查 / 修订

```bash
# 查看作品详情、章节列表与 SmartWriter 状态摘要
node scripts/echostudio_cli.mjs book-detail --book-id "<SCRIPT_UUID>"
node scripts/echostudio_cli.mjs chapters --book-id "<SCRIPT_UUID>"

# 新建后续章节（新建时可指定分卷）
node scripts/echostudio_cli.mjs create-chapter --book-id "<SCRIPT_UUID>" --title "第2章 暗潮" --summary "<本章简纲>" --volume-label "第1卷" --volume-kind main

# 更新本章写作计划（强烈建议写章前设置目标与冲突）
node scripts/echostudio_cli.mjs chapter-plan --book-id "<SCRIPT_UUID>" --chapter-id "<CHAPTER_UUID>" \
  --goal "完成主角首次反杀" --conflict "线索被对手提前销毁" --brief "<详细章纲>"

# 按线上 SmartWriter 管线写章（mode 可选 fast=快写 / refined=精修审查，等待管线完成约 30-180 秒）
node scripts/echostudio_cli.mjs write-chapter --book-id "<SCRIPT_UUID>" --chapter-id "<CHAPTER_UUID>" --mode fast --context "<附加作者要求>"

# 查询最新写章管线日志与状态（超时断线时用于查进度）
node scripts/echostudio_cli.mjs chapter-progress --book-id "<SCRIPT_UUID>" --chapter-id "<CHAPTER_UUID>"

# 单独触发章节 37 维质量审计 / 定点修订（mode: auto | polish | rewrite | rework | anti-detect | spot-fix）
node scripts/echostudio_cli.mjs audit-chapter --book-id "<SCRIPT_UUID>" --chapter-id "<CHAPTER_UUID>"
node scripts/echostudio_cli.mjs revise-chapter --book-id "<SCRIPT_UUID>" --chapter-id "<CHAPTER_UUID>" --mode auto

# 手动修改章节正文或摘要；大段改稿后记得执行 sync-state
node scripts/echostudio_cli.mjs update-chapter --book-id "<SCRIPT_UUID>" --chapter-id "<CHAPTER_UUID>" --title "新标题" --content "<正文>"
node scripts/echostudio_cli.mjs sync-state --book-id "<SCRIPT_UUID>" --mode edited
```

---

## 5. AI 封面生成、Copilot 创作助手与整书体检

```bash
# AI 组装提示词并生成封面（省略 --prompt 时自动按作品标题与题材组装七段式提示词；加 --apply 自动应用为书籍封面）
node scripts/echostudio_cli.mjs generate-cover --book-id "<SCRIPT_UUID>" --mode with_text --size 1200x1600 --apply

# 与书中 Copilot 创作助手对话（自动携带角色/伏笔/章纲上下文）
node scripts/echostudio_cli.mjs copilot --book-id "<SCRIPT_UUID>" --chapter-id "<CHAPTER_UUID>" --message "帮我检查第1章结尾钩子够不够强，并给3条改法"

# 发起整书体检 & 查询最新整书体检报告
node scripts/echostudio_cli.mjs full-review --book-id "<SCRIPT_UUID>"
node scripts/echostudio_cli.mjs full-review-status --book-id "<SCRIPT_UUID>"
```

---

## 6. 作品列表、广场 Skill 检索与账号余额

```bash
node scripts/echostudio_cli.mjs books --keyword "<可选关键词>"
node scripts/echostudio_cli.mjs skills --keyword "<可选关键词>" --category "<可选分类>" --limit 15
node scripts/echostudio_cli.mjs me
```
