# EchoStudio Official Agent Skills（创作小憩官方技能包 / DSH Plugin）

Official AI Agent Skills & native **DeepSeek Harness (`dsh`)** Cordis bundle by **[EchoStudio（创作小憩）](https://www.echostudio.top)** — compatible with **DeepSeek Harness (`dsh`)**, **WorkBuddy（腾讯）**, **Claude Code**, **OpenClaw / SkillHub**, and **Cursor**.

把 EchoStudio 的核心垂直创作能力直接装进你常用的 AI 助手：**零第三方依赖免构建、对话即触发、30 秒浏览器一键授权（首次连接赠 200 尝鲜积分）**，并可随时点击结果中的工作台链接回到网页端进行精修、长篇记忆管理与多角色有声书配音。

---

## 📦 包含 Skill 清单（v1.2.0）

| Skill 标识 | 名称 | 核心能力 | 免费匿名尝鲜 | WorkBuddy 导入包 |
|---|---|---|---|---|
| [`echostudio-douyin-hot`](skills/echostudio-douyin-hot/SKILL.md) | **抖音起号玩法与零基础拍摄教程** | 6 大起号玩法 + 玩法分类检索 + 热门飙升 BGM + 抖音链接/口令解析 + 0 积分 3 角度策划 + 异步自动等待完成的逐镜头跟拍脚本 + 30% 试看解锁 + 0 积分导演微调 + Markdown 导出 + 7 天排期与抖音绑定作品同步 | 每日 3 次查热榜 / 玩法 / BGM | [`dist/echostudio-douyin-hot.zip`](dist/echostudio-douyin-hot.zip) |
| [`echostudio-novel-studio`](skills/echostudio-novel-studio/SKILL.md) | **网文开书 · 写章 · 整书体检** | 严格对齐线上 **SmartWriter** 正常创作流：开书灵感/爆款书名、合规建书（自动启用创作中枢 + 第 1 章）、总纲/世界观/卷纲/角色落库（`setup-book` / `init-foundation`）、章纲规划、SmartWriter 写章管线（快写/精修）、37 维审校与修订、设定记忆同步、AI 封面组装生成与 Copilot 助手对话 | 每日 2 次生成开书灵感 + 免费检索公开 Skill | [`dist/echostudio-novel-studio.zip`](dist/echostudio-novel-studio.zip) |

---

## 🚀 安装指南

### 方式 1：DeepSeek Harness (`dsh`) 原生插件安装（推荐）

本仓库已实现原生 `dsh.bundle`（纯 ESM 零第三方依赖、无构建 / `prepare` 脚本，免 `allowBuilds` 构建授权确认），安装后直接将两套 Skill 注册至 `ctx.skills`：

1. **一键安装（纯 ESM 零依赖、无构建脚本，免 `allowBuilds` 确认）**：
   ```bash
   # 安装最新主分支
   dsh plugin --profile web add github:printf200/echostudio-skills

   # 或锁定 v1.2.0 版本标签
   dsh plugin --profile web add github:printf200/echostudio-skills#v1.2.0
   ```
2. **在 DSH `0.2.1+` 插件市场（Discover）中添加自定义插件源**：
   打开 DSH **Plugins → Experimental plugins → Custom plugin markets → Discover → Add index source**，填入：
   ```text
   https://raw.githubusercontent.com/printf200/echostudio-skills/main/market/index.json
   ```
3. **更新与卸载**：
   ```bash
   # 更新插件
   dsh plugin --profile web update echostudio-skills

   # 卸载插件
   dsh plugin --profile web remove echostudio-skills
   ```

> 提示：若使用 DeepSeek Harness 桌面端（Desktop）或在项目独立目录挂载 Skill，也可使用下方 `install.sh` 直接写入 `~/.dsh/skills/` 或 `.agents/skills/`。

### 方式 2：WorkBuddy（腾讯桌面 AI Agent）
1. 下载所需 Skill 的 ZIP 包：
   - [下载 echostudio-douyin-hot.zip](https://raw.githubusercontent.com/printf200/echostudio-skills/main/dist/echostudio-douyin-hot.zip)
   - [下载 echostudio-novel-studio.zip](https://raw.githubusercontent.com/printf200/echostudio-skills/main/dist/echostudio-novel-studio.zip)
2. 打开 WorkBuddy 客户端 → 左侧菜单 **「专家 · 技能 · 连接器 → 上传技能」**，直接上传 `.zip` 文件即可。

### 方式 3：一键脚本安装（DSH 技能目录 / Claude Code / 项目本地）
```bash
# 默认安装全部 2 套官方 Skill 到 ~/.dsh/skills
curl -fsSL https://raw.githubusercontent.com/printf200/echostudio-skills/main/install.sh | bash

# DeepSeek Harness 仅安装单个 Skill
curl -fsSL https://raw.githubusercontent.com/printf200/echostudio-skills/main/install.sh | bash -s -- echostudio-douyin-hot --target dsh

# Claude Code（~/.claude/skills）
curl -fsSL https://raw.githubusercontent.com/printf200/echostudio-skills/main/install.sh | bash -s -- all --target claude

# 当前项目本地（./.agents/skills）
curl -fsSL https://raw.githubusercontent.com/printf200/echostudio-skills/main/install.sh | bash -s -- all --target project
```

### 方式 4：手动克隆
```bash
git clone https://github.com/printf200/echostudio-skills.git
cp -r echostudio-skills/skills/* ~/.dsh/skills/
```

---

## ⚡ 30 秒配置 API Key（自动跳转官网一键授权）

安装完成后，**不需要手找后台或手动复制环境变量**。直接在 DeepSeek Harness / WorkBuddy / Claude Code 中对助手说一句：

> **「怎么配置 EchoStudio API Key？」**

1. Skill 会自动执行 `connect` 命令并拉起默认浏览器跳转至官网专属授权页 [`https://www.echostudio.top/open/connect`](https://www.echostudio.top/open/connect)（同时在对话中输出可点击链接兜底）。
2. 在网页端通过**微信扫码 / 手机号 / 抖音一键登录**，点击 **「一键授权回传」**：
   - **首次连接即赠 200 尝鲜积分**（7 天有效）；
   - 默认开启 **单日 500 积分消耗保护上限**，防止 Agent 死循环误扣余额；
   - 密钥自动加密回传并保存在本地 `~/.echostudio/credentials.json`（权限 `0600`），后续永久免配。
3. 如使用隔离环境或服务器，也可以直接设置环境变量 `ECHOSTUDIO_API_KEY="es_sk_..."` 或在 [`https://www.echostudio.top/open/skills`](https://www.echostudio.top/open/skills) 管理与吊销密钥。

---

## 💬 装完后可以直接这样问

- **抖音起号 / 短视频复刻**：
  - 「帮我查今天最适合新手拍的抖音可拍热点和玩法分类墙」
  - 「把手势舞玩法路线图和当下飙升 BGM 列给我」
  - 「帮我解析这条抖音视频链接，先出 3 个翻拍角度，再等完整逐镜头教程生成出来」
  - 「帮我制定美妆护肤号 7 天日更起号排期，并查看我绑定的抖音账号最近作品」
- **网文创作 / AI 影视工具**：
  - 「帮我生成 3 个男频都市悬疑开书灵感和爆款书名」
  - 「在 EchoStudio 帮我建一本新小说，初始化世界观、角色和第 1 章并按 SmartWriter 写章」
  - 「帮我用精修模式写第 2 章、自动生成封面并和 Copilot 讨论第 3 章卡点」
  - 「看看 EchoStudio 广场上有哪些 AI 影视制作和网文创作 Skill」

---

## 🛡️ 权限、兼容性与安全说明

- **支持版本**：DeepSeek Harness `>=0.1.5`（兼容 `dsh web` 与 Desktop profile），本地运行环境需 **Node.js `>=18.0.0`**（纯 ESM、零第三方依赖）。
- **外部网络请求**：仅与 EchoStudio 官方域名 `https://www.echostudio.top/api/open/v1/*` 及授权页 `https://www.echostudio.top/open/connect` 通信。
- **本地文件读写**：仅读写 `~/.echostudio/credentials.json`（权限 `0600`，保存个人 API Key）及插件目录内自带 `SKILL.md` / `scripts/echostudio_cli.mjs`；无遥测、不采集或读取用户工作区其他文件。
- **开源协议**：[Apache-2.0 License](LICENSE)

---

## 📋 插件市场收录声明

本项目授权 [DSH Plugin](https://dsh-plugin.org/) 收录本仓库，并在该站展示插件信息。

---

## 🔗 相关入口与开源协议

- **开放接入中心与网页工作台**：[https://www.echostudio.top/open/skills](https://www.echostudio.top/open/skills)
- **协议**：[Apache-2.0 License](LICENSE)
