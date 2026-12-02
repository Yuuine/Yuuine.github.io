---
title: Claude Code 命令大全
date: '2026-06-14T05:21:34.000Z'
updated: '2026-12-02'
description: >-
  Claude Code 命令的模块化参考手册（2026-12 更新）：CLI 命令、斜杠命令、CLI 标志、键盘快捷键、权限模式、配置系统、记忆系统、MCP
  集成、Hooks、子代理与环境变量。
categories:
  - ai
tags:
  - claude-code
  - ai
  - cli
permalink: /ai/claude-code-commands/
math: false
source: AI/claude-code-commands.md
---
Claude Code 的命令分三种：**CLI 命令**（终端里敲的）、**斜杠命令**（交互模式里敲的 `/xxx`）、**键盘快捷键**。这篇文章把它们全部整理出来，按模块分类，重要命令会解释清楚怎么用。

> 信息来源：[code.claude.com/docs](https://code.claude.com/docs/en/cli-reference.md)

> **2026-12 更新**：补充 `/ship`、`/steward`、`/subtask`、`/restart`、`/autocompact`、`/voice`、`/import`、`/list-agents` 与 artifacts/design 系列命令；`/review` 改为 `/code-review` 的别名，`/ultraplan` 已移除；Hooks 事件增至 34 个；新增 `--cloud`、`--desktop`、`--restricted`、`--autocompact` 等标志。

---

## 命令树总览

```
Claude Code 命令
├── CLI 命令（终端中使用）
│   ├── 启动与会话
│   ├── 认证
│   ├── 后台会话管理
│   ├── MCP 与插件
│   ├── 诊断与维护
│   ├── 远程与部署
│   └── 自动模式
├── 斜杠命令（交互模式中使用）
│   ├── 会话管理
│   ├── 模型与推理
│   ├── 权限与配置
│   ├── 记忆与上下文
│   ├── MCP 与集成
│   ├── 代码审查与 Diff
│   ├── Agent 与并行
│   ├── 技能与插件
│   ├── UI 与显示
│   ├── 辅助命令
│   ├── 内容与设计（技能）
│   └── 其他
├── CLI 标志（启动参数）
│   ├── 会话控制
│   ├── 模型与推理
│   ├── 权限
│   ├── 系统提示词
│   ├── 输出格式
│   ├── MCP 配置
│   ├── Agent 与子代理
│   ├── 目录与文件
│   ├── 调试
│   ├── 配置
│   ├── Hooks 与事件
│   ├── 远程与 Web
│   ├── 浏览器集成
│   ├── 自托管环境
│   └── 其他
├── 键盘快捷键
│   ├── 通用控制
│   ├── 文本编辑
│   ├── 多行输入
│   ├── 转录查看器
│   └── 语音输入
├── 权限模式
├── 配置系统
├── 记忆系统
├── MCP 集成
├── Hooks 系统
├── 子代理
├── 环境变量
└── 特殊模式
```

---

## CLI 命令

在终端中直接使用的命令，不进入交互模式。

### 启动与会话

| 命令 | 说明 |
|------|------|
| `claude` | 启动交互式会话 |
| `claude "query"` | 带初始 prompt 启动会话 |
| `claude -p "query"` | Print 模式：执行查询后退出，不进入交互 |
| `cat file \| claude -p "query"` | 管道输入，处理文件内容 |
| `claude -c` | 继续当前目录下最近一次对话 |
| `claude -c -p "query"` | 继续最近对话，通过 SDK 执行 |
| `claude -r "<session>" "query"` | 恢复指定会话（ID 或名称） |
| `claude update` | 更新到最新版本 |
| `claude install [version]` | 安装或重装原生二进制（版本号如 `2.1.118`，或 `stable`、`latest`） |

`claude -p` 是最常用的非交互用法。写脚本、做 CI 集成的时候用它：

```bash
# 让 Claude 解释一段代码
cat src/main.py | claude -p "解释这段代码的作用"

# 直接提问
claude -p "用 Java 写一个快速排序"
```

### 认证

| 命令 | 说明 |
|------|------|
| `claude auth login` | 登录。`--email` 预填邮箱、`--sso` 强制 SSO、`--console` 用 Anthropic Console 按 API 计费登录 |
| `claude auth logout` | 登出 |
| `claude auth status` | 以 JSON 输出认证状态（`--text` 为人类可读）。含 `authMethod`、`configDirectory`，v2.1.318 起含 `loginExpiresAt`；已登录退出码 0，未登录 1 |

### 后台会话管理

Claude Code 支持后台会话——让 Agent 在后台跑着，你可以继续干别的事。

| 命令 | 说明 |
|------|------|
| `claude agents` | 打开 Agent 视图。`--cwd` 只看指定目录下的会话，`--json` 输出活动会话（`--json --all` 含已完成）；可带 `--permission-mode`、`--model`、`--effort`、`--agent` 作为新会话默认值 |
| `claude attach <id\|name>` | 把后台会话接到当前终端（v2.1.290 起可只写名称的一部分） |
| `claude logs <id\|name>` | 查看后台会话的最近输出 |
| `claude stop <id>` | 停止后台会话（别名：`claude kill`） |
| `claude respawn <id>` | 重启后台会话，`--all` 重启全部运行中的会话 |
| `claude rm <id>` | 从列表中移除后台会话，转录仍留在本地 |
| `claude daemon status` | 查看后台会话 supervisor 的状态、版本、socket 目录与 worker 数 |
| `claude daemon logs` | 跟踪 supervisor 日志 `~/.claude/daemon.log` |
| `claude daemon run` | 在前台运行 supervisor 并打印日志 |
| `claude daemon stop --any` | 停止 supervisor 及其托管的会话，`--keep-workers` 保留运行中的会话 |

### MCP 与插件

| 命令 | 说明 |
|------|------|
| `claude mcp` | 配置 MCP 服务器 |
| `claude mcp add --web <name> <url>` | 把远程 MCP 作为 claude.ai connector 添加（v2.1.330+） |
| `claude mcp login <name>` | 在命令行完成 MCP OAuth，`--no-browser` 在 SSH 下打印授权 URL |
| `claude mcp logout <name>` | 清除该服务器的 OAuth 凭据 |
| `claude plugin` | 管理插件（别名：`claude plugins`）。子命令：`install`、`list`、`enable`、`disable` |

### 诊断与维护

| 命令 | 说明 |
|------|------|
| `claude doctor` | 只读诊断安装与设置，不启动会话；会话内的 `/doctor` 还能动手修复 |
| `claude purge [path]` | 删除项目的本地状态（转录、任务列表、调试日志、编辑历史、`~/.claude.json` 条目）。`--dry-run` 预览，`-y` 跳过确认 |
| `claude import [source]` | 从 Codex、Gemini CLI 或 Cursor 导入配置；`--dry-run`、`--yes` |
| `claude setup-token` | 生成长期 OAuth token，用于 CI/脚本 |

### 远程与部署

| 命令 | 说明 |
|------|------|
| `claude remote-control` | 启动 Remote Control 服务器（别名：`claude rc`），`--name` 指定名称 |
| `claude ultrareview [target]` | 非交互运行 ultrareview；`--json`、`--timeout`、`--post` 可把结果发到 PR |
| `claude gateway` | 启动自托管的 Claude apps gateway，需 `--config gateway.yaml` |
| `claude self-hosted-runner` | 启动自托管 runner，子命令 `setup`、`doctor`、`orchestrator` |

### 自动模式

| 命令 | 说明 |
|------|------|
| `claude auto-mode defaults` | 打印内置 auto mode 分类规则（JSON），`--label <prefix>` 过滤 |
| `claude auto-mode config` | 打印生效的 auto mode 配置（内置规则 + 本机设置） |
| `claude auto-mode reset` | 删除用户设置里的 `autoMode` 段，恢复默认；`-y`/`--yes` 跳过确认 |

---

## 斜杠命令

交互模式中使用的命令，以 `/` 开头。带「技能」标记的条目是内置技能（本质是一段交给 Claude 的 prompt），带「工作流」标记的是内置动态工作流；可用性随方案、平台与环境变化，不同账号看到的命令并不完全相同。

### 会话管理

| 命令 | 说明 |
|------|------|
| `/clear [name]` | 清空上下文开始新对话；给名字可标记上一段对话。别名：`/reset`、`/new` |
| `/compact [instructions]` | 压缩上下文，释放空间 |
| `/autocompact [auto\|<tokens>]` | 设置自动压缩阈值（如 `500k`），写入用户设置 |
| `/resume [session]` | 恢复对话，可指定 ID/名称或打开选择器；后台会话标 `bg`。别名：`/continue` |
| `/branch [name]` | 从当前对话分叉 |
| `/fork [prompt]` | 把当前对话复制成新的后台会话，本会话继续；可带首条指令 |
| `/subtask <task>` | 启动 forked 子代理：继承完整对话、后台执行，结果回到本会话 |
| `/rename [name]` | 重命名当前会话 |
| `/exit` | 退出。别名：`/quit` |
| `/export [filename]` | 导出对话为纯文本；v2.1.327+ 拒绝覆盖已存在文件 |
| `/rewind` | 回退对话和/或代码到之前的状态。别名：`/checkpoint`、`/undo` |
| `/teleport` | 把云会话拉到本地终端。别名：`/tp` |
| `/recap` | 生成一行会话摘要 |
| `/restart` | 重启 Claude Code 并恢复当前会话，用于应用已安装的更新 |
| `/import [codex\|gemini\|cursor]` | 从其他编码 Agent 导入指令、MCP、命令、子代理与技能 |

**`/compact` 是你最常用的命令之一。** Claude Code 的上下文窗口有限，长对话会把窗口塞满。`/compact` 让 Claude 把之前的对话压缩成摘要，腾出空间继续聊。你也可以给它指令：

```
/compact 保留所有关于数据库迁移的讨论
```

**`/rewind` 很实用但很多人不知道。** 如果 Claude 改了一堆代码但你发现方向不对，`/rewind` 可以回退到之前的某个点，不用手动 git reset。

### 模型与推理

| 命令 | 说明 |
|------|------|
| `/model [model]` | 切换模型并保存为新会话默认值；部分模型可用左右方向键调 effort |
| `/effort [level\|auto\|status\|ultracode [on\|off]]` | 设置推理力度：`low` 到 `xhigh`、`max`、`auto`；`status` 打印当前值；`ultracode` 开关 |
| `/advisor [fable\|opus\|sonnet\|模型 ID\|off]` | 启用/关闭 advisor 工具 |
| `/fast [on\|off]` | 切换快速模式 |

**`/effort` 控制 Claude 思考的深度。** `low` 最快最便宜，适合简单问答；`max` 最慢最贵但推理最深，适合复杂架构设计。`auto` 让 Claude 自己判断。日常开发用 `medium` 或 `high` 就够了。

### 权限与配置

| 命令 | 说明 |
|------|------|
| `/permissions` | 管理 allow/ask/deny 规则、工作目录与 auto mode 拒绝记录。别名：`/allowed-tools` |
| `/config [key=value ...]` | 打开设置界面；也可 `/config theme=dark` 直接设值（`-p` 可用）。别名：`/settings` |
| `/auto-mode-setup` | 从项目与最近会话草拟 `autoMode.environment` 条目 |
| `/update-config [request]` | 技能：用自然语言描述设置改动，Claude 编辑对应 settings.json |
| `/login` / `/logout` | 登录 / 登出 |
| `/status` | 打开设置界面的 Status 页（版本、模型、账号、连接） |
| `/sandbox` | 切换沙箱模式 |
| `/privacy-settings` | 查看/更新隐私设置（Pro/Max/Ultra） |
| `/rate-limit-options` | 用量受限时的继续选项（等待自动继续、加额度、升级） |

### 记忆与上下文

| 命令 | 说明 |
|------|------|
| `/memory` | 编辑 CLAUDE.md 文件，切换 auto-memory，查看自动记忆条目 |
| `/context [all]` | 可视化上下文使用情况（彩色网格） |
| `/init` | 初始化项目的 CLAUDE.md 指南 |
| `/insights` | 生成分析最近会话的 HTML 使用报告 |

**`/context` 帮你理解上下文还剩多少空间。** 它会用彩色网格显示各部分内容占比——系统提示词、CLAUDE.md、对话历史、工具输出各占了多少。快满的时候就知道该 `/compact` 了。

### MCP 与集成

| 命令 | 说明 |
|------|------|
| `/mcp [reconnect (<server>\|all)\|enable\|disable [<server>\|all]]` | 管理 MCP 连接与 OAuth |
| `/ide` | 管理 IDE 集成 |
| `/chrome` | 配置 Claude in Chrome |
| `/claude-in-chrome [task]` | 技能：让 Claude 在浏览器里执行任务 |
| `/terminal-setup` | 配置终端键绑定（Shift+Enter 等） |

### 代码审查与 Diff

| 命令 | 说明 |
|------|------|
| `/diff` | 交互式 diff 查看器，查看未提交的更改和每轮 diff |
| `/code-review [low\|medium\|high\|xhigh\|max\|ultra] [--fix] [--comment] [--max-findings n\|all\|default] [pr#\|branch\|path]` | 技能：审查 diff、PR 或路径；`ultra` 走云端多代理。别名：`/review`、`/ship:review` |
| `/review [...]` | `/code-review` 的别名，参数相同 |
| `/simplify [target]` | 技能：四个 agent 并行找清理机会并修复 |
| `/security-review` | 分析当前分支相对 origin 默认分支的安全漏洞 |
| `/ultrareview [PR or branch]` | 云端深度审查；首选写法是 `/code-review ultra` |
| `/ship [level] [pr] [+bot]` | 技能：提交推送、开 PR、审查，并持续修复 CI 与评论 |
| `/steward [pr] [+bot]` | 技能：只看护已有 PR 并修复，不做首次审查 |
| `/claude-approvals [request]` | 技能：编辑/解释 Claude Approvals 策略 |
| `/autofix-pr [prompt]` | 云端会话监听当前分支 PR，自动修 CI 与评论 |

**`/diff` 是提交前必看的。** 它不只是 `git diff`——它能按每轮对话显示 Claude 做了哪些改动，方便你逐步审查。如果发现某轮改动有问题，直接 `/rewind` 回退到那轮之前。

### Agent 与并行

| 命令 | 说明 |
|------|------|
| `/agents` | 提示用 Claude 或直接编辑 `.claude/agents/` 管理子代理 |
| `/list-agents` | 列出可消息的子代理、队友与其他会话。别名：`/peers` |
| `/batch <instruction>` | 技能：编排大规模并行变更，每个 worktree 一个子代理 |
| `/background [prompt]` | 把当前会话分离为后台 Agent。别名：`/bg` |
| `/tasks` | 查看/管理后台任务。别名：`/bashes` |
| `/stop` | 停止当前后台会话 |
| `/workflows` | 查看工作流进度 |

**`/batch` 是处理大规模变更的利器。** 比如"给所有微服务添加健康检查端点"——`/batch` 会把任务拆成 5-30 个单元，每个在独立的 worktree 里跑一个子代理并行处理。

### 技能与插件

| 命令 | 说明 |
|------|------|
| `/skills` | 列出可用技能，可排序 token 占用、切换可见性 |
| `/plugin [subcommand]` | 管理插件 |
| `/reload-plugins [--force]` | 重载所有活跃插件 |
| `/reload-skills` | 重新扫描技能目录 |
| `/skill-doctor` | 查看每个技能的上下文成本与使用频率 |
| `/output-style [style]` | 列出/切换输出风格 |
| `/claude-api [子命令]` | 加载 Claude API 与 Managed Agents 参考资料 |
| `/plugin-authoring` | 技能：写 mod 的参考 |
| `/workflow-authoring` | 技能：写动态工作流脚本的参考 |

### UI 与显示

| 命令 | 说明 |
|------|------|
| `/theme` | 切换颜色主题（auto、明暗、色盲友好、ANSI、自定义） |
| `/tui [classic\|fullscreen]` | 设置终端 UI 渲染器并重启 |
| `/focus` | 专注视图：只保留最后一条 prompt、工具摘要与最终回复 |
| `/color [color\|default]` | 设置提示栏颜色 |
| `/scroll-speed` | 调整鼠标滚轮速度（仅 fullscreen） |
| `/statusline` | 配置状态栏，无参时自动从 shell prompt 生成 |
| `/keybindings` | 打开键盘快捷键配置文件 |
| `/powerup` | 通过交互式课程发现功能 |
| `/voice [hold\|tap\|off]` | 语音输入开关与模式 |

### 辅助命令

| 命令 | 说明 |
|------|------|
| `/btw [question]` | 旁问，不进入对话历史；不提问时显示最近一次旁问 |
| `/goal [condition\|clear]` | 设定目标，Claude 会持续工作直到条件满足 |
| `/plan [description]` | 进入计划模式，可带任务描述 |
| `/loop [interval] [prompt]` | 技能：循环执行 prompt，省略间隔由 Claude 自定节奏 |
| `/schedule [description]` | 云端的定时任务（原 routines）。别名：`/routines` |

**`/btw` 的使用场景：** 你在让 Claude 重构代码，突然想问个不相关的问题。用 `/btw` 问，不会污染当前对话的上下文。

**`/goal` 很强大：** 比如 `/goal 所有测试通过`，Claude 会自动运行测试、分析失败原因、修复代码、再运行测试，循环直到全部通过。

### 内容与设计（技能）

| 命令 | 说明 |
|------|------|
| `/artifacts` | 列出你的 artifacts，附到会话、打开或复制链接 |
| `/artifact-capabilities` | 技能：artifact 可用的运行时能力 |
| `/artifact-diagramming` | 技能：artifact 内联 SVG 图表规范 |
| `/design [brief]` | 技能：在画布上出 UI mockup、落地页或海报 |
| `/design-login` | 授权 `/design-sync` 的 design-system 访问 |
| `/design-sync [hint]` | 技能：把仓库的 React 设计系统发布到 claude.ai |
| `/slides [brief]` | 技能：生成 Claude Slides 演示文稿 |
| `/whiteboard [brief]` | 技能：生成 Claude Whiteboards 白板 |
| `/motion [brief]` | 技能：生成 Claude Motion 动画 |
| `/dataviz [request]` | 技能：图表/仪表盘设计规范 |
| `/deep-research <question>` | 工作流：多路搜索、交叉核对并输出带引用报告 |

### 其他

| 命令 | 说明 |
|------|------|
| `/help` | 显示帮助和可用命令 |
| `/usage` | 查看会话费用、计划用量、活动统计。别名：`/cost`、`/stats` |
| `/usage-credits` | 配置/申请用量额度 |
| `/copy [N]` | 复制第 N 条最近的助手回复到剪贴板 |
| `/add-dir <path>` | 添加工作目录 |
| `/cd <path>` | 切换会话的工作目录 |
| `/run` | 技能：启动并驱动项目应用查看效果 |
| `/verify` | 技能：通过构建和运行确认代码变更有效 |
| `/run-skill-generator` | 技能：为 `/run` 和 `/verify` 生成项目级技能 |
| `/heapdump` | 写入 JavaScript 堆快照，用于内存诊断 |
| `/release-notes` | 在交互式版本选择器中查看更新日志 |
| `/radio` | 打开 Claude FM lo-fi 电台 |
| `/stickers` | 订购 Claude Code 贴纸 |
| `/mobile` | 显示移动端 App 二维码。别名：`/ios`、`/android` |
| `/desktop` | 在桌面端 App 继续会话。别名：`/app` |
| `/upgrade` | 打开升级页面 |
| `/passes` | 分享一周免费 Claude Code |
| `/remote-control` | 让会话可被远程控制。别名：`/rc` |
| `/remote-env` | 选择云端 Agent 的默认环境 |
| `/web-setup` | 连接 GitHub 账号到 Web 版 Claude Code |
| `/install-github-app` | 为仓库安装 Claude GitHub App，可顺带配置 GitHub Actions |
| `/install-slack-app` | 安装 Claude Slack App |
| `/setup-bedrock` | 配置 Amazon Bedrock |
| `/setup-vertex` | 配置 Google Cloud Agent Platform（原 Vertex AI） |
| `/hooks` | 查看 Hooks 配置 |
| `/fewer-permission-prompts` | 扫描历史记录，把常用工具加入允许列表 |
| `/debug [description]` | 技能：启用调试日志并排查问题 |
| `/doctor [prompt-audit [path]]` | 技能：诊断安装、设置与 CLAUDE.md 问题并修复。别名：`/checkup` |
| `/feedback [report]` | 提交产品反馈 |
| `/bug [report]` | 报告 bug 或分享对话，提交前有确认页。别名：`/share` |
| `/team-onboarding` | 生成团队入职指南 |

> **已移除**：`/ultraplan`（改用 plan mode）、`/vim`（改用 `/config` → Editor mode）、`/pr-comments`（直接让 Claude 看 PR 评论）。

---

## CLI 标志

启动 `claude` 时传入的参数。

### 会话控制

| 标志 | 说明 |
|------|------|
| `--continue`, `-c` | 加载当前目录最近一次对话；跳过 `-p`/SDK/`/loop` 会话，`-p --continue` 才包含它们 |
| `--resume`, `-r` | 按 ID、名称或 `.jsonl` 转录路径恢复，或打开选择器；运行中的后台会话会经 attach 接入 |
| `--fork-session` | 恢复时创建新会话 ID 而不是复用原会话 |
| `--session-id` | 使用指定会话 ID（必须是合法 UUID） |
| `--name`, `-n` | 设置会话显示名称 |
| `--from-pr` | 恢复与指定 PR 关联的会话，接受 PR 号、GitHub/GitLab/Bitbucket URL |
| `--teleport` | 在本地终端恢复云会话 |
| `--cloud` | 创建云会话，或把消息排入已有云会话；`--remote` 是它的废弃别名 |
| `--desktop` | 在桌面 App 打开当前目录并退出，不启动终端会话（v2.1.285+） |
| `--autocompact <auto\|tokens>` | 本次会话的自动压缩阈值，例如 `--autocompact 500k`（v2.1.221+） |
| `--bg`, `--background` | 作为后台 Agent 启动，立即返回；可配 `--exec` 跑 shell |
| `--exec` | 以 PTY 后台任务运行 shell 命令（配合 `--bg`） |

### 模型与推理

| 标志 | 说明 |
|------|------|
| `--model` | 设置模型：`sonnet`、`opus`、`haiku`、`fable` 或完整模型 ID |
| `--effort` | 推理力度：`low`、`medium`、`high`、`xhigh`、`max` |
| `--advisor <model>` | 启用服务端 advisor：`opus`、`sonnet`、`fable` 或模型 ID |
| `--fallback-model` | 主模型过载时的降级链（逗号分隔） |

### 权限

| 标志 | 说明 |
|------|------|
| `--permission-mode` | 权限模式：`default`（别名 `manual`）、`acceptEdits`、`plan`、`auto`、`dontAsk`、`bypassPermissions` |
| `--dangerously-skip-permissions` | 等同于 `--permission-mode bypassPermissions` |
| `--allow-dangerously-skip-permissions` | 把 `bypassPermissions` 加入 Shift+Tab 循环 |
| `--allowedTools`, `--allowed-tools` | 无需提示即可执行的工具（支持规则匹配）；要限制可用工具请改用 `--tools` |
| `--disallowedTools` | 拒绝规则；裸工具名直接从上下文移除 |
| `--tools` | 限制可用的内置工具：`"Bash,Edit,Read"`，`""` 关闭全部，`default` 用默认集 |
| `--permission-prompt-tool` | 非交互模式下处理权限提示的 MCP 工具 |
| `--permission-prompts <host\|none>` | print 模式下由谁回答权限提示；`none` 表示无人可答时直接拒绝（v2.1.259+） |

### 系统提示词

| 标志 | 说明 |
|------|------|
| `--system-prompt` | 替换整个系统提示词 |
| `--system-prompt-file` | 用文件内容替换系统提示词 |
| `--append-system-prompt` | 在默认系统提示词末尾追加内容 |
| `--append-system-prompt-file` | 追加文件内容到系统提示词 |
| `--system-prompt-snapshot <on\|off>` | `off` 每次请求重建系统提示词；默认 `on`，复用会话首次请求记录的版本（v2.1.257+） |
| `--exclude-dynamic-system-prompt-sections` | 把机器相关的部分移到第一条用户消息（提升缓存命中率） |

### 输出格式

| 标志 | 说明 |
|------|------|
| `--print`, `-p` | Print 模式，不进入交互 |
| `--output-format` | 输出格式：`text`、`json`、`stream-json` |
| `--input-format` | 输入格式：`text`、`stream-json` |
| `--json-schema` | 按 JSON Schema 校验输出（仅 print 模式） |
| `--verbose` | 详细日志，完整逐轮输出 |
| `--prompt-suggestions` | 每轮结束后输出 prompt 建议（需 `stream-json` + `--verbose`） |

### MCP 配置

| 标志 | 说明 |
|------|------|
| `--mcp-config` | 从 JSON 文件或字符串加载 MCP 服务器 |
| `--strict-mcp-config` | 只用 `--mcp-config` 指定的服务器，忽略其他所有 |

### Agent 与子代理

| 标志 | 说明 |
|------|------|
| `--agent` | 指定会话的 Agent |
| `--agents` | 通过 JSON 动态定义自定义子代理；与 `-p` 搭配时也可以是 JSON 文件路径（v2.1.281+） |
| `--append-subagent-system-prompt` | 追加文本到每个子代理的系统提示词末尾（仅 `-p`，v2.1.205+） |
| `--append-subagent-system-prompt-file` | 从文件追加子代理系统提示词（仅 `-p`，v2.1.261+） |
| `--forward-subagent-text` | 在流式输出中保留前台子代理的文本/思考块（需 print + stream-json） |
| `--teammate-mode` | Agent 团队显示：`in-process`（默认）、`auto`、`tmux`、`iterm2` |

### 目录与文件

| 标志 | 说明 |
|------|------|
| `--add-dir` | 添加额外的工作目录 |
| `--worktree`, `-w` | 在隔离的 git worktree 中启动 |
| `--tmux` | 为 worktree 创建 tmux 会话（需 `--worktree`） |

### 调试

| 标志 | 说明 |
|------|------|
| `--debug` | 启用调试模式，支持类别过滤：`--debug='api,hooks'`、`--debug='!statsig'`；过滤只在 `=` 形式下生效 |
| `--debug-file <path>` | 把调试日志写入指定文件，隐含开启调试 |
| `--safe-mode` | 禁用所有自定义配置启动（排障用） |
| `--bare` | 最小模式：跳过 hooks、skills、插件、MCP、memory、CLAUDE.md 的自动发现 |
| `--restricted` | 受限模式：移除 WebFetch 与执行类内置工具，只加载托管设置和 `--settings`（v2.1.248+） |
| `--ax-screen-reader` | 读屏友好输出，强制经典渲染器（v2.1.181+） |
| `--init` | 运行 Setup hooks 的 `init` matcher（仅 print 模式） |
| `--init-only` | 运行 Setup 和 SessionStart hooks 后退出 |
| `--maintenance` | 运行 Setup hooks 的 `maintenance` matcher（仅 print 模式） |

### 配置

| 标志 | 说明 |
|------|------|
| `--settings` | 指向 settings JSON 文件或内联 JSON 字符串；文件不超过 2 MiB，多数列表键与文件设置合并 |
| `--setting-sources` | 逗号分隔的设置来源：`user`、`project`、`local` |
| `--plugin-dir` | 从目录或 `.zip` 加载插件，可重复；也支持传一个插件目录（v2.1.265+） |
| `--plugin-url` | 从 URL 拉取插件 `.zip` |
| `--disable-slash-commands` | 禁用所有技能和命令 |

### Hooks 与事件

| 标志 | 说明 |
|------|------|
| `--include-hook-events` | 输出中包含所有 hook 生命周期事件（需 `stream-json`） |
| `--include-partial-messages` | 包含部分流式事件（需 `--print` + `stream-json`） |
| `--replay-user-messages` | 在 stdout 上重新发送 stdin 的用户消息 |

### 远程与 Web

| 标志 | 说明 |
|------|------|
| `--remote` | `--cloud` 的废弃别名，行为与它一致 |
| `--remote-control`, `--rc` | 启用 Remote Control 的交互会话 |
| `--remote-control-session-name-prefix <prefix>` | 自动生成 Remote Control 会话名的前缀（默认主机名） |
| `--channels` | 监听哪些 MCP 服务器的通道通知（研究预览） |
| `--dangerously-load-development-channels` | 加载不在允许列表里的开发通道，本地调试用 |

### 浏览器集成

| 标志 | 说明 |
|------|------|
| `--chrome` | 启用 Chrome 集成 |
| `--no-chrome` | 禁用 Chrome 集成 |
| `--ide` | 启动时自动连接可用的 IDE |

### 自托管环境

| 标志 | 说明 |
|------|------|
| `--environment <environment-id>` | 在指定自托管环境（ID 以 `ccpool_` 开头）里创建云会话（v2.1.224+） |
| `--ref <branch>` | 配合 `--environment`，以指定分支为基线创建会话 |
| `--correlation-id <id>` | 配合 `--environment`，把 ID 传给 `spawn-runner` hook |
| `--metadata <key=value>` | 配合 `--environment`，给会话打标签，可重复 |

### 其他

| 标志 | 说明 |
|------|------|
| `--version`, `-v` | 输出版本号 |
| `--betas` | API 请求的 beta header（仅 API key 用户） |
| `--max-turns` | 限制 Agent 轮次（仅 print 模式） |
| `--max-budget-usd` | 达到成本估算上限后停止（仅 print 模式；估算可能低于账单，建议留余量） |
| `--no-session-persistence` | 禁用会话持久化（仅 print 模式） |

> 已移除：`--enable-auto-mode`（v2.1.111 起用 `--permission-mode auto`）。

### 常用组合

```bash
# 用 Sonnet 模型快速问答
claude -p "解释 TCP 三次握手" --model sonnet

# 非交互模式，输出 JSON
claude -p "分析这段代码" --output-format json

# 后台启动，自动批准文件编辑
claude --bg --permission-mode acceptEdits

# 自定义系统提示词 + 指定模型
claude --system-prompt "你是一个 Python 专家" --model opus

# CI 中使用，跳过权限提示
claude -p "检查代码风格" --permission-mode bypassPermissions

# 从 PR 恢复会话
claude --from-pr 123
```

---

## 键盘快捷键

### 通用控制

| 快捷键 | 说明 |
|--------|------|
| `Ctrl+C` | 中断；空闲时第一次清空输入，第二次退出 |
| `Ctrl+D` | 退出（800ms 内两按）；输入框有字时删除后一个字符 |
| `Ctrl+G` 或 `Ctrl+X Ctrl+E` | 在默认编辑器中打开 |
| `Ctrl+L` | 重绘屏幕 |
| `Ctrl+O` | 切换转录查看器 |
| `Ctrl+R` | 反向搜索命令历史 |
| `Ctrl+V` / `Cmd+V` / `Alt+V` | 从剪贴板粘贴图片 |
| `Ctrl+B` | 把运行中的任务移到后台 |
| `Ctrl+T` | 切换任务列表 |
| `Ctrl+X Ctrl+K` | 3 秒内按两次，停止所有后台子代理 |
| `Ctrl+S` | 暂存 / 恢复提示词 |
| `Ctrl+Enter` 或 `Ctrl+X Ctrl+S` | 发送排队中的消息（v2.1.275+） |
| `Esc` | 中断 Claude，或关闭对话框；权限提示中等同 No |
| `Esc` + `Esc` | 清空草稿并存入历史；输入为空时打开 rewind 菜单 |
| `Shift+Tab` | 循环切换权限模式（Windows 无 VT 输入时用 `Alt+M`） |
| `Alt+P` | 切换模型 |
| `Alt+T` | 切换扩展推理（5.5 系与 Fable 不支持） |
| `Alt+O` | 切换快速模式 |
| `Left/Right` | 在对话框标签页之间切换 |
| `Up/Down` 或 `Ctrl+P`/`Ctrl+N` | 移动光标或浏览命令历史 |

### 文本编辑

| 快捷键 | 说明 |
|--------|------|
| `Ctrl+A` | 光标移到行首 |
| `Ctrl+E` | 光标移到行尾 |
| `Ctrl+K` | 删除到行尾 |
| `Ctrl+U` | 删除到行首 |
| `Ctrl+W` | 删除前一个单词 |
| `Alt+D` | 删除后一个单词 |
| `Ctrl+Y` | 粘贴已删除的文本 |
| `Alt+Y`（在 Ctrl+Y 之后） | 循环粘贴历史 |
| `Alt+B` | 光标后移一个单词 |
| `Alt+F` | 光标前移一个单词 |
| `Ctrl+_` | 撤销上一次编辑 |

### 多行输入

| 方式 | 快捷键 |
|------|--------|
| 快速换行 | `\` + `Enter` |
| Option 键 | `Option+Enter` |
| Shift | `Shift+Enter` |
| 控制序列 | `Ctrl+J` |
| 粘贴模式 | 直接粘贴多行文本 |

### 快捷前缀

| 前缀 | 说明 |
|------|------|
| `/` 开头 | 输入斜杠命令 |
| `!` 开头 | Shell 模式，直接执行命令 |
| `@` | 文件路径自动补全 |

### 转录查看器（Ctrl+O 打开后）

| 快捷键 | 说明 |
|--------|------|
| `?` | 切换快捷键帮助（全屏） |
| `{` / `}` | 跳到上一个/下一个用户 prompt |
| `Ctrl+E` | 切换显示全部内容 |
| `[` | 把对话写入终端 scrollback |
| `v` | 把对话写入临时文件并在编辑器中打开 |
| `q`、`Ctrl+C`、`Esc` | 退出转录查看 |

### 语音输入

| 方式 | 说明 |
|------|------|
| 长按或点按 `Space` | 听写提示词（模式由 `/voice hold\|tap` 决定） |
| `/voice off` | 关闭语音输入 |

---

## 权限模式

Claude Code 有 6 种权限模式。`default` 有一个 `manual` 别名，在 CLI 各处等价；配置文件里仍然写 `default`。

| 模式 | 状态栏 | 免询问范围 |
|------|--------|-----------|
| `default`（别名 `manual`） | `⏸ manual mode on` | 工作目录内读取 + 免批准动作 |
| `acceptEdits` | `⏵⏵ accept edits on` | 读取、编辑、目录内文件操作 |
| `plan` | `⏸ plan mode on` | 只读；shell 命令交给分类器判断 |
| `auto` | `⏵⏵ auto mode on` | 全部工具，分类器逐条审查 |
| `dontAsk` | `⏵⏵ don't ask on` | 预批准的工具 + 目录内读取，其余拒绝 |
| `bypassPermissions` | `⏵⏵ bypass permissions on` | 全部，只应在隔离容器/VM 里用 |

**`Shift+Tab` 循环的规则**：从 `auto` 起第一次按回到 `default`；默认链是 `default → acceptEdits → plan`；启用的可选模式排在 `plan` 之后（`bypassPermissions` 在前、`auto` 在后）。`bypassPermissions` 必须在启动时启用（`--permission-mode`、两个 skip 标志或 `defaultMode`），会话中途不能临时切进去。

**auto 模式**：v2.1.283 起就是交互终端与 VS Code 的起始模式，不再是研究预览。分类器默认 Sonnet 5，可按组织设置调整；分类器请求可能产生费用。

**什么时候用什么模式？**

- **日常开发**：`default` 或 `acceptEdits`
- **让 Claude 自己跑**：`auto`（分类器会审查，但仍建议配合测试和隔离环境）
- **只想看方案不动代码**：`plan`
- **CI/脚本**：`bypassPermissions`（配合 `--allowedTools` 限制范围，且只在容器里用）

在 settings 中可以禁用特定模式：

```json
{
  "permissions": {
    "disableBypassPermissionsMode": "disable",
    "disableAutoMode": "disable"
  }
}
```

---

## 配置系统

### 配置优先级（从高到低）

1. **托管设置**（`managed-settings.json`、`managed-settings.d/*.json`、MDM/OS 策略、server-managed）
2. **命令行 `--settings`**（仅本次会话；不能覆盖托管键）
3. **本地项目设置**（`.claude/settings.local.json`，gitignore）
4. **共享项目设置**（`.claude/settings.json`，提交到 git）
5. **用户设置**（`~/.claude/settings.json`）

几个容易忽略的规则：

- `--model`、`--effort`、`/model` 这类单键 flag 不构成独立一层，按各自的键规则覆盖；`--model`、`/model` 又会覆盖 `ANTHROPIC_MODEL`。
- 环境变量也不构成一层：`ANTHROPIC_MODEL` 覆盖文件里的 `model`，`ANTHROPIC_DEFAULT_MODEL` 只在没有任何文件设置 `model` 时生效，`CLAUDE_CODE_EFFORT_LEVEL` 覆盖 `--effort` 与 `/effort`。
- 列表键（如 `permissions.allow`）会合并而不是整体替换；`fallbackModel`、`modelPicker`、`availableModels` 等例外整体取值。
- settings 是严格 JSON：注释和尾逗号都会报错。文件被监视，多数改动无需重启；`/status` 的 `Setting sources` 行显示实际加载来源。

### 配置文件位置

| 作用域 | 路径 | 共享？ |
|--------|------|--------|
| 用户 | `~/.claude/settings.json`、`~/.claude/CLAUDE.md`、`~/.claude/rules/`、`~/.claude.json` | 仅自己 |
| 项目（共享） | `.claude/settings.json`、`./CLAUDE.md` 或 `./.claude/CLAUDE.md`、`.mcp.json` | 团队通过 git |
| 项目（本地） | `.claude/settings.local.json`、`./CLAUDE.local.md` | 仅自己（gitignore） |
| 托管 | macOS `/Library/Application Support/ClaudeCode/managed-settings.json`（同目录还有 `managed-settings.d/`、`managed-mcp.json`、托管 `CLAUDE.md`）；Linux `/etc/claude-code/`；Windows `C:\Program Files\ClaudeCode\`（不读 `ProgramData`） | 所有用户 |

`~/.claude.json` 保存账号、MCP 与各项目状态；用 `CLAUDE_CONFIG_DIR` 可以整体改配置目录。

### 关键配置项

```json
{
  "model": "sonnet",
  "effortLevel": "high",
  "fallbackModel": "haiku",
  "defaultShell": "/bin/bash",
  "editorMode": "default",
  "language": "zh-CN",
  "autoMemoryEnabled": true,
  "cleanupPeriodDays": 30,
  "permissions": {
    "allow": ["Bash(npm test)", "Edit"],
    "deny": ["Bash(rm -rf *)"]
  },
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Bash",
        "hooks": [{ "type": "command", "command": "echo 'Tool executed'" }]
      }
    ]
  }
}
```

### CLAUDE.md 文件体系

| 作用域 | 路径 | 说明 |
|--------|------|------|
| 用户 | `~/.claude/CLAUDE.md`、`~/.claude/rules/*.md` | 全局指令 |
| 项目（共享） | `./CLAUDE.md` 或 `./.claude/CLAUDE.md`、`.claude/rules/*.md` | 团队共享 |
| 项目（本地） | `./CLAUDE.local.md` | 个人指令（gitignore） |
| 子目录 | `sub/CLAUDE.md`、`sub/CLAUDE.local.md` | 读到该目录文件时才加载 |
| 托管 | 系统目录的 `CLAUDE.md`，或 `managed-settings.json` 的 `claudeMd` 键 | 组织策略 |

- 启动时加载当前工作目录**及其每一级父目录**的 `CLAUDE.md`，内容拼接而不是覆盖；同目录下 `CLAUDE.local.md` 排在 `CLAUDE.md` 之后。
- `@path/to/file` 导入最多 4 跳；相对路径相对引用它的文件，空格要转义，代码块里的 `@` 不生效。
- 单个 `CLAUDE.md` 超过 4 MiB 会整份跳过；建议每份控制在 200 行内。
- 没有 `CLAUDE.md` 时可回退到 `AGENTS.md`，由 `/config` 的 Project instructions 决定读取策略。
- `.claude/rules/*.md` 仍有效：带 `paths` frontmatter 的规则在匹配文件被读写时加载，不带 `paths` 的启动即加载。

---

## 记忆系统

### CLAUDE.md（用户手写）

你写的指令文件，Claude 每次启动都会读：当前目录及各级父目录的 `CLAUDE.md` 全部拼接，子目录里的按需加载。适合放项目约定、编码规范、架构说明。

### Auto Memory（Claude 自动写）

Claude 在对话中学到的信息会自动存到 `~/.claude/projects/<project>/memory/` 目录下。`<project>` 由 git 仓库派生，同一仓库的所有 worktree 和子目录共享：

- `MEMORY.md` 是索引文件，会话启动时加载前 **200 行或 25KB**（先到者为准）
- 主题文件不在启动时加载，由 Claude 按需读取
- 本地会话默认开启；自托管环境（非 Claude Tag）默认关闭
- 通过 `/memory` 或 `autoMemoryEnabled` 切换；按项目可在项目 settings 里设 `false`
- 环境变量 `CLAUDE_CODE_DISABLE_AUTO_MEMORY=1` 关闭，`=0` 强制开启
- `autoMemoryDirectory` 可改存储路径（绝对路径或以 `~/` 开头）
- 记忆文件不受 `cleanupPeriodDays` 清理，也不会跨机器或同步到云环境

主会话的 auto memory 不会加载进子代理，fork 出来的子代理例外。

---

## MCP 集成

### 配置方式

1. `claude mcp add --transport http <name> <url>`、`--transport sse`、`--transport stdio <name> -- <cmd>`；`--scope local|project|user`
2. `claude mcp add-json <name> '<json>'`
3. 项目根目录 `.mcp.json`（`mcpServers` 键，`type` 支持 `http`/`sse`/`ws`/`stdio`）
4. `~/.claude.json`（local 作用域在项目路径下，user 作用域全局）
5. 会话级：`--mcp-config`，配合 `--strict-mcp-config` 时只加载它传入的服务器
6. 插件自带的 `.mcp.json`，以及 claude.ai connectors

同名服务器只连一次，整条定义不合并。作用域优先级：Local → Project → User → 插件 → connectors；托管 `managedMcpServers` 高于全部。

### 审批与开关

| 设置键 | 作用 |
|---|---|
| `enableAllProjectMcpServers` | 自动批准全部 `.mcp.json` 服务器 |
| `enabledMcpjsonServers` / `disabledMcpjsonServers` | 按名称批准/拒绝 `.mcp.json` 服务器 |
| `disabledMcpServers` / `enabledMcpServers` | `/mcp` 面板的启停状态（写入 `~/.claude.json`） |
| `allowedMcpServers` / `deniedMcpServers` / `managedMcpServers` | 托管策略 |

### MCP 权限规则

```
mcp__<server>__<tool>   # 单个工具，allow/deny 都用这个全名
mcp__<server>           # 整台服务器（主要用于 deny）
```

- 插件内服务器命名为 `mcp__plugin_<plugin>_<server>__<tool>`，非 `[A-Za-z0-9_-]` 字符替换为 `_`。
- allow 规则不要带 `ruleContent`，带了不会匹配任何调用。
- 工具全名超过 128 字符时不会发给 Claude。

### MCP Prompts 作为命令

MCP 服务器暴露的 prompts 会出现在 `/` 菜单（形如 `/server:prompt (MCP)`），执行时写成 `/mcp__<server>__<prompt>`，参数按空白切分：

```
/mcp__github__pr_review 456
```

### 认证

| 命令 / 入口 | 作用 |
|---|---|
| `claude mcp login <name>` | 在 shell 里走 OAuth，`--no-browser` 打印授权 URL |
| `claude mcp logout <name>` | 清除已存凭据 |
| `claude mcp reset-project-choices` | 重置 `.mcp.json` 项目的批准记录 |
| `/mcp` 面板 | Reconnect、Disable、Clear authentication、Re-authenticate |

---

## Hooks 系统

Hooks 让你在 Claude Code 的生命周期事件中插入自定义逻辑。当前有 **34 个事件**和 **5 种 hook 类型**。

### 事件分组

| 类别 | 事件 |
|---|---|
| 会话 | `SessionStart`、`Setup`、`SessionEnd` |
| 提示与技能 | `UserPromptSubmit`、`UserPromptExpansion`、`PreSkillShellCommand`、`MessageDisplay` |
| 工具循环 | `PreToolUse`、`PermissionRequest`、`PermissionDenied`、`PostToolUse`、`PostToolUseFailure`、`PostToolBatch` |
| 子代理与任务 | `SubagentStart`、`SubagentStop`、`TaskCreated`、`TaskCompleted`、`TeammateIdle` |
| 回合 | `Stop`、`StopFailure` |
| 环境与配置 | `InstructionsLoaded`、`ConfigChange`、`CwdChanged`、`DirectoryAdded`、`FileChanged`、`Notification` |
| 工作树 | `WorktreeCreate`、`WorktreeRemove` |
| 压缩 | `PreCompact`、`PostCompact` |
| 模型 | `PreModelSwitch`、`PostModelSwitch` |
| MCP 交互 | `Elicitation`、`ElicitationResult` |

### 常用事件的 matcher

| 事件 | matcher 过滤 | 取值示例 |
|------|-------------|---------|
| `PreToolUse` / `PostToolUse` / `PostToolUseFailure` / `PermissionRequest` / `PermissionDenied` | 工具名 | `Bash`、`Edit\|Write`、`mcp__.*` |
| `SessionStart` | 启动方式 | `startup`、`resume`、`clear`、`compact`、`fork` |
| `SessionEnd` | 结束原因 | `clear`、`resume`、`logout`、`prompt_input_exit`、`other` |
| `SubagentStart` / `SubagentStop` | Agent 类型 | `general-purpose`、`Explore`、`Plan`、自定义名 |
| `PreCompact` / `PostCompact` | 触发方式 | `manual`、`auto` |
| `Setup` | CLI 标志 | `init`、`maintenance` |

`Stop`、`UserPromptSubmit`、`PostToolBatch`、`TaskCreated`、`TaskCompleted`、`TeammateIdle`、`WorktreeCreate`、`WorktreeRemove`、`MessageDisplay` 不支持 matcher，写了也会被忽略。

matcher 本身有三条规则：`*`、空串或省略表示全部；只含字母数字和 `_-.|,` 时按精确串或 `|`/`,` 列表匹配；含其他字符时按 JS 非锚定正则处理（`Edit.*` 会命中 `NotebookEdit`）。

### Hook 类型

| 类型 | 说明 |
|------|------|
| `command` | 运行 shell 命令，stdin 收 JSON，靠退出码和 stdout 回传 |
| `http` | 把 JSON POST 到 `url`，响应体按同样的 JSON 格式解析 |
| `mcp_tool` | 调用 MCP 服务器上的工具，其文本输出视同 command 的 stdout |
| `prompt` | 单轮提示交给模型判断，模型返回 JSON 决策 |
| `agent` | 起一个子代理验证条件（实验性，接口可能变） |

### 退出码

| 退出码 | 含义 | 行为 |
|--------|------|------|
| 0 | 成功 | 应用 stdout 里的 JSON 字段，动作继续 |
| 2 | 阻断错误 | 在可阻断事件上停止动作，stderr 作为理由交给 Claude |
| 其他（含 1） | 非阻断错误 | 动作照常执行，只在转录里显示 hook error |

`PreToolUse` 能阻断工具调用，`Stop` / `SubagentStop` 能阻止停止，`PreCompact` 能阻止压缩；`PostToolUse` 只把 stderr 反馈给 Claude；`PermissionRequest` 不看退出码，必须在 JSON 里返回 `decision`。

### 配置位置

配置写在 JSON 设置文件的 `hooks` 键下，按 `hooks → 事件名 → matcher 组 → handler` 四层组织。可放 `~/.claude/settings.json`、`.claude/settings.json`、`.claude/settings.local.json`、托管设置、插件 `hooks/hooks.json`，也可写在技能或子代理的 frontmatter 里。`disableAllHooks` 全局关闭，`allowManagedHooksOnly` 只允许托管 hooks。

---

## 子代理

### 内置子代理

| 名称 | 用途 |
|------|------|
| `Explore` | 代码库探索，带 Bash 与 MCP，但不含 Edit/Write |
| `Plan` | 计划模式下的只读调研 |
| `general-purpose` | 全部子代理可用工具，复杂多步任务 |
| `claude` | 兜底代理，后台会话的默认代理 |
| `statusline-setup` | 配置 `/statusline` |
| `claude-code-guide` | 回答 Claude Code 功能问题 |
| `web-fetch` | 读取网页 |

### 自定义子代理

在 `.claude/agents/<name>.md`（项目）或 `~/.claude/agents/`（用户）中定义。同名时优先级：托管设置 > `--agents` JSON > 项目目录 > 用户目录 > 插件。

```yaml
---
name: code-reviewer
description: 代码审查 Agent，在提交前检查 diff
tools: Read, Grep, Glob
model: sonnet
effort: high
permissionMode: plan
---

你是一个代码审查专家。检查代码质量问题并给出改进建议。
```

常用 frontmatter 字段：

| 字段 | 说明 |
|------|------|
| `name` / `description` | 必填；`name` 不含 `:`，Claude 靠 `description` 决定何时委派 |
| `tools` | 允许的工具，逗号分隔或 YAML 列表；省略则继承全部 |
| `disallowedTools` | 从继承列表中移除 |
| `model` | `sonnet`、`opus`、`haiku`、`fable`、完整 ID 或 `inherit` |
| `permissionMode` | `default`、`acceptEdits`、`auto`、`dontAsk`、`bypassPermissions`、`plan` |
| `maxTurns` / `effort` | 最大回合数 / 推理力度 |
| `background` / `isolation` | 常驻后台 / `worktree` 隔离 |
| `skills` / `mcpServers` | 预载技能 / 追加 MCP 服务器 |

### 权限规则

```
Agent(Explore)              # 匹配 Explore 子代理
Agent(my-custom-agent)      # 匹配自定义子代理
Agent                       # 允许任意子代理
```

`Task(...)` 是 `Agent(...)` 的旧别名，仍然可用。注意子代理 frontmatter 里用的是 `tools`，不是技能里的 `allowed-tools`。

### 并行模式

| 方式 | 说明 |
|------|------|
| `/batch` | 把任务拆成 5-30 个单元，每个 worktree 一个子代理并行跑 |
| `/subtask` | 生成继承完整对话的后台子代理，结果回到当前会话 |
| `/fork` | 把当前对话复制成独立的后台会话 |
| `/background` | 把整个会话分离为后台 Agent |
| `claude agents` | Agent 视图，监控并行会话 |

默认可同时运行 20 个以上子代理，上限用 `CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS` 调整。

---

## 环境变量

| 变量 | 用途 |
|------|------|
| `ANTHROPIC_API_KEY` | API Key 认证；设置后覆盖订阅，`-p` 恒使用 |
| `ANTHROPIC_AUTH_TOKEN` | 自定义 `Authorization: Bearer <值>` |
| `ANTHROPIC_BASE_URL` | 改 API 端点（代理或网关） |
| `CLAUDE_CODE_OAUTH_TOKEN` | claude.ai OAuth token，替代 `/login` |
| `ANTHROPIC_MODEL` | 覆盖 `model` 设置，优先于文件 |
| `ANTHROPIC_DEFAULT_MODEL` | 新会话默认模型（v2.1.236+） |
| `ANTHROPIC_DEFAULT_OPUS_MODEL` / `SONNET` / `HAIKU` | 各别名指向的模型 ID |
| `CLAUDE_CONFIG_DIR` | 改配置目录（默认 `~/.claude`） |
| `CLAUDE_CODE_DISABLE_AUTO_MEMORY` | `1` 关闭自动记忆，`0` 强制开启 |
| `CLAUDE_CODE_PROJECT_DIR_NAME` | 指定 `projects/` 下的目录名 |
| `CLAUDE_CODE_ADDITIONAL_DIRECTORIES_CLAUDE_MD` | `1` 时也加载 `--add-dir` 目录的 CLAUDE.md |
| `DISABLE_AUTO_COMPACT` | `1` 关闭自动压缩，`/compact` 仍可用 |
| `CLAUDE_CODE_EFFORT_LEVEL` | 覆盖 `--effort`、`/effort` 与设置 |
| `MAX_THINKING_TOKENS` | 固定思考预算；`0` 在 Anthropic API 上关闭（部分新模型不可关） |
| `CLAUDE_CODE_DISABLE_THINKING` | `1` 请求里不带 `thinking` 参数 |
| `CLAUDE_CODE_MAX_OUTPUT_TOKENS` | 多数请求的输出 token 上限 |
| `CLAUDE_AUTO_BACKGROUND_TASKS` | `1` 强制把长任务转后台 |
| `CLAUDE_CODE_DISABLE_BACKGROUND_TASKS` | `1` 移除后台任务与 `Ctrl+B` |
| `CLAUDE_CODE_MCP_AUTO_BACKGROUND_MS` | MCP 调用转后台的阈值，默认 120000，`0` 关闭 |
| `CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS` | 同时运行的子代理上限 |
| `BASH_DEFAULT_TIMEOUT_MS` / `BASH_MAX_TIMEOUT_MS` | Bash 默认/最大超时（120000 / 600000） |
| `CLAUDE_CODE_SHELL` / `CLAUDE_CODE_SHELL_PREFIX` | Bash 工具使用的 shell / 命令包装前缀 |
| `CLAUDE_CODE_SKIP_PROMPT_HISTORY` | 不把对话写入转录 |
| `DISABLE_AUTOUPDATER` | `1` 关闭自动后台更新，`claude update` 仍可用 |
| `DISABLE_UPDATES` | `1` 关闭全部更新（含手动） |
| `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC` | 非空即停自动更新、遥测、错误上报等 |
| `CLAUDE_CODE_ENABLE_TELEMETRY` | `1` 启用 OpenTelemetry 采集 |
| `DISABLE_TELEMETRY` | 非空即关闭遥测 |
| `DEBUG` | `1` 等同 `--debug`，日志写到 `~/.claude/debug/` |
| `CLAUDE_CODE_DEBUG_LOGS_DIR` | 改调试日志文件路径 |
| `CLAUDE_CODE_DEBUG_LOG_LEVEL` | `verbose`、`debug`、`info`、`warn`、`error` |
| `CLAUDE_CODE_AUTO_CONNECT_IDE` | `false` 不自动连接 IDE |
| `CLAUDE_CODE_SYNTAX_HIGHLIGHT` | `false` 关闭 diff 语法高亮 |

---

## 特殊模式

### Vim 模式

通过 `/config` → Editor mode → `vim` 启用，`/vim` 命令本身已在 v2.1.92 移除。支持 NORMAL 模式导航（`h/j/k/l`、`w/e/b`、`0/$`、`gg/G`）、编辑（`dd`、`cc`、`x`、`dw`、`yy`、`p`、`u`、`.`）、文本对象（`iw/aw`、`i"/a"`）和可视模式（`v`/`V`）。没有块选择（`Ctrl+V` 仍是粘贴图片）；需要两字符映射时用 `vimInsertModeRemaps`。

### Shell 模式

输入前缀 `!` 直接执行 shell 命令，不经过 Claude。命令和输出会加入对话上下文。支持 `Ctrl+B` 移到后台，`Tab` 自动补全历史命令。

```
!git status
!npm test
!docker ps
```

### 后台任务

Claude 可以在后台异步运行 bash 命令。`Ctrl+B` 把运行中的命令移到后台；`CLAUDE_AUTO_BACKGROUND_TASKS=1` 可让长任务自动转后台，`CLAUDE_CODE_DISABLE_BACKGROUND_TASKS=1` 则完全禁用后台任务。退出时自动清理，输出过大时会被终止。

### 全屏渲染

`/tui fullscreen` 切到无闪烁的 alt-screen 渲染器，支持鼠标滚动、`Ctrl+R` 历史对话框、`/focus` 专注视图；`/tui classic` 切回经典渲染器。全屏下转录查看器的 `?`、`{`/`}`、`[`、`v` 等快捷键才完整可用。

### 语音输入

`/voice hold` 按住 `Space` 听写，`/voice tap` 改为点按，`/voice off` 关闭。需要 Claude.ai 账号。

---

> **参考来源**：
> - [Claude Code CLI Reference](https://code.claude.com/docs/en/cli-reference)
> - [Claude Code Commands](https://code.claude.com/docs/en/commands)
> - [Claude Code Interactive Mode](https://code.claude.com/docs/en/interactive-mode)
> - [Claude Code Permission Modes](https://code.claude.com/docs/en/permission-modes)
> - [Claude Code Settings](https://code.claude.com/docs/en/settings)
> - [Claude Code Memory](https://code.claude.com/docs/en/memory)
> - [Claude Code Environment Variables](https://code.claude.com/docs/en/env-vars)
> - [Claude Code Hooks](https://code.claude.com/docs/en/hooks)
> - [Claude Code MCP](https://code.claude.com/docs/en/mcp)
> - [Claude Code Sub-agents](https://code.claude.com/docs/en/sub-agents)
