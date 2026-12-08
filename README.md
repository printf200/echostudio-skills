# EchoStudio Official Agent Skills（创作小憩官方技能包）

Official AI Agent Skills by **[EchoStudio（创作小憩）](https://www.echostudio.top)** — seamlessly compatible with **WorkBuddy（腾讯）**, **DeepSeek Harness (`dsh`)**, **Claude Code**, **OpenClaw / SkillHub**, and **Cursor**.

把 EchoStudio 的核心垂直创作能力直接装进你常用的 AI 助手：**零广告费、对话即触发、30 秒浏览器一键授权（首次连接赠 200 尝鲜积分）**，并可随时点击结果中的工作台链接回到网页端进行精修、长篇记忆管理与多角色有声书配音。

---

## 📦 包含 Skill 清单（v1.1.0）

| Skill 标识 | 名称 | 核心能力 | 免费匿名尝鲜 | WorkBuddy 导入包 |
|---|---|---|---|---|
| [`echostudio-douyin-hot`](skills/echostudio-douyin-hot/SKILL.md) | **抖音起号玩法与零基础拍摄教程** | 6 大真实起号玩法（含手势舞/换装转场/口播）、热门与飙升 BGM 榜、可拍热点筛选、0 积分 AI 导演 3 角度策划、30% 免费试看、逐镜头跟拍脚本与 7 天日更排期包 | 每日 3 次查热榜 / 玩法 / BGM | [`dist/echostudio-douyin-hot.zip`](dist/echostudio-douyin-hot.zip) |
| [`echostudio-novel-studio`](skills/echostudio-novel-studio/SKILL.md) | **网文开书 · 写章 · 整书体检** | 网文开书灵感生成、爆款书名候选、一键云端立项建书、发起整书体检、检索站内公开 Skill 广场（含 23 项 AI 影视开源 Skill） | 每日 2 次生成开书灵感 + 免费检索公开 Skill | [`dist/echostudio-novel-studio.zip`](dist/echostudio-novel-studio.zip) |

---

## 🚀 快速安装指南

### 方式 1：WorkBuddy（腾讯桌面 AI Agent）
1. 下载所需 Skill 的 ZIP 包：
   - [下载 echostudio-douyin-hot.zip](https://raw.githubusercontent.com/printf200/echostudio-skills/main/dist/echostudio-douyin-hot.zip)
   - [下载 echostudio-novel-studio.zip](https://raw.githubusercontent.com/printf200/echostudio-skills/main/dist/echostudio-novel-studio.zip)
2. 打开 WorkBuddy 客户端 → 左侧菜单 **「专家 · 技能 · 连接器 → 上传技能」**，直接上传 `.zip` 文件即可。

### 方式 2：DeepSeek Harness (`dsh`) 一键安装
默认安装全部 2 套官方 Skill 到 `~/.dsh/skills`：
```bash
curl -fsSL https://raw.githubusercontent.com/printf200/echostudio-skills/main/install.sh | bash
```
只安装单个 Skill（例如抖音热点）：
```bash
curl -fsSL https://raw.githubusercontent.com/printf200/echostudio-skills/main/install.sh | bash -s -- echostudio-douyin-hot --target dsh
```

### 方式 3：Claude Code / 项目本地 `.agents/skills`
```bash
# 安装到 ~/.claude/skills
curl -fsSL https://raw.githubusercontent.com/printf200/echostudio-skills/main/install.sh | bash -s -- all --target claude

# 或安装到当前项目 ./.agents/skills
curl -fsSL https://raw.githubusercontent.com/printf200/echostudio-skills/main/install.sh | bash -s -- all --target project
```

### 方式 4：手动克隆
```bash
git clone https://github.com/printf200/echostudio-skills.git
cp -r echostudio-skills/skills/* ~/.dsh/skills/
```

> 运行前置条件：本地需具备 **Node.js 18+**（脚本零第三方 npm 依赖，开箱即用）。

---

## ⚡ 30 秒配置 API Key（自动跳转官网一键授权）

安装完成后，**不需要手找后台或手动复制环境变量**。直接在 WorkBuddy / DeepSeek Harness / Claude Code 中对助手说一句：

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
  - 「帮我查今天最适合新手拍的抖音可拍热点」
  - 「把手势舞玩法路线图和当下飙升 BGM 列给我」
  - 「围绕‘星期几变装’先给我出 3 个翻拍角度（0 积分），选中后再生成逐镜头教程」
  - 「帮我制定美妆护肤号 7 天日更起号排期」
- **网文创作 / AI 影视工具**：
  - 「帮我生成 3 个男频都市悬疑开书灵感和爆款书名」
  - 「在 EchoStudio 帮我立项建一本新小说，并返回网页编辑器链接」
  - 「看看 EchoStudio 广场上有哪些 AI 影视制作和网文创作 Skill」

---

## 🔗 相关入口与开源协议

- **开放接入中心与网页工作台**：[https://www.echostudio.top/open/skills](https://www.echostudio.top/open/skills)
- **协议**：[Apache-2.0 License](LICENSE)
