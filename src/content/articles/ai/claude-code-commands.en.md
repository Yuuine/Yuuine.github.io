---
translationOf: /ai/claude-code-commands/
locale: en
sourceHash: 31534ac220af175cdb74a12a0b9d2a637184bd24d9abd9c56f58fa8fcbf41c49
engine: deepseek-chat
translatedAt: '2026-12-13'
reviewed: false
title: Claude Code Command Reference
description: >-
  A modular reference manual for Claude Code commands (updated 2026-12): CLI
  commands, slash commands, CLI flags, keyboard shortcuts, permission modes,
  configuration system, memory system, MCP integration, Hooks, subagents, and
  environment variables.
---
Claude Code commands fall into three types: **CLI commands** (typed in the terminal), **slash commands** (typed in interactive mode as `/xxx`), and **keyboard shortcuts**. This article organizes all of them, categorized by module, with important commands explained clearly.

> Source: [code.claude.com/docs](https://code.claude.com/docs/en/cli-reference.md)

> **2026-12 update**: Added `/ship`, `/steward`, `/subtask`, `/restart`, `/autocompact`, `/voice`, `/import`, `/list-agents`, and the artifacts/design series of commands; `/review` changed to an alias of `/code-review`, `/ultraplan` has been removed; Hooks events increased to 34; added flags such as `--cloud`, `--desktop`, `--restricted`, and `--autocompact`.

---

## Command Tree Overview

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

## CLI Commands

Commands used directly in the terminal without entering interactive mode.

### Startup and Sessions

| Command | Description |
|------|------|
| `claude` | Start an interactive session |
| `claude "query"` | Start a session with an initial prompt |
| `claude -p "query"` | Print mode: execute the query and exit without entering interactive mode |
| `cat file \| claude -p "query"` | Pipe input to process file contents |
| `claude -c` | Continue the most recent conversation in the current directory |
| `claude -c -p "query"` | Continue the most recent conversation, executed via the SDK |
| `claude -r "<session>" "query"` | Resume a specific session (ID or name) |
| `claude update` | Update to the latest version |
| `claude install [version]` | Install or reinstall the native binary (version number such as `2.1.118`, or `stable`, `latest`) |

`claude -p` is the most commonly used non-interactive usage. Use it when writing scripts or doing CI integration:

```bash
# 让 Claude 解释一段代码
cat src/main.py | claude -p "解释这段代码的作用"

# 直接提问
claude -p "用 Java 写一个快速排序"
```

### Authentication

| Command | Description |
|------|------|
| `claude auth login` | Log in. `--email` pre-fills the email, `--sso` forces SSO, `--console` logs in with Anthropic Console API billing |
| `claude auth logout` | Log out |
| `claude auth status` | Output authentication status as JSON (`--text` for human-readable). Includes `authMethod`, `configDirectory`, and since v2.1.318 includes `loginExpiresAt`; exit code 0 if logged in, 1 if not |

### Background Session Management

Claude Code supports background sessions—let the Agent run in the background while you continue doing other things.

| Command | Description |
|------|------|
| `claude agents` | Open the Agent view. `--cwd` shows only sessions in the specified directory, `--json` outputs active sessions (`--json --all` includes completed ones); can take `--permission-mode`, `--model`, `--effort`, `--agent` as defaults for new sessions |
| `claude attach <id\|name>` | Attach a background session to the current terminal (since v2.1.290, a partial name can be used) |
| `claude logs <id\|name>` | View the latest output of a background session |
| `claude stop <id>` | Stop a background session (alias: `claude kill`) |
| `claude respawn <id>` | Restart a background session; `--all` restarts all running sessions |
| `claude rm <id>` | Remove a background session from the list; the transcript remains locally |
| `claude daemon status` | View the background session supervisor's status, version, socket directory, and worker count |
| `claude daemon logs` | Tail the supervisor log `~/.claude/daemon.log` |
| `claude daemon run` | Run the supervisor in the foreground and print logs |
| `claude daemon stop --any` | Stop the supervisor and the sessions it manages; `--keep-workers` keeps running sessions |

### MCP and Plugins

| Command | Description |
|------|------|
| `claude mcp` | Configure MCP servers |
| `claude mcp add --web <name> <url>` | Add a remote MCP as a claude.ai connector (v2.1.330+) |
| `claude mcp login <name>` | Complete MCP OAuth on the command line; `--no-browser` prints the authorization URL under SSH |
| `claude mcp logout <name>` | Clear the OAuth credentials for that server |
| `claude plugin` | Manage plugins (alias: `claude plugins`). Subcommands: `install`, `list`, `enable`, `disable` |

### Diagnostics and Maintenance

| Command | Description |
|------|------|
| `claude doctor` | Read-only diagnosis of installation and settings without starting a session; `/doctor` within a session can also apply fixes |
| `claude purge [path]` | Delete the project's local state (transcripts, task lists, debug logs, edit history, `~/.claude.json` entries). `--dry-run` previews, `-y` skips confirmation |
| `claude import [source]` | Import configuration from Codex, Gemini CLI, or Cursor; `--dry-run`, `--yes` |
| `claude setup-token` | Generate a long-lived OAuth token for CI/scripts |

### Remote and Deployment

| Command | Description |
|------|------|
| `claude remote-control` | Start the Remote Control server (alias: `claude rc`); `--name` specifies the name |
| `claude ultrareview [target]` | Run ultrareview non-interactively; `--json`, `--timeout`, `--post` can send results to a PR |
| `claude gateway` | Start the self-hosted Claude apps gateway; requires `--config gateway.yaml` |
| `claude self-hosted-runner` | Start the self-hosted runner; subcommands `setup`, `doctor`, `orchestrator` |

### Auto Mode

| Command | Description |
|------|------|
| `claude auto-mode defaults` | Print the built-in auto mode classification rules (JSON); `--label <prefix>` filters |
| `claude auto-mode config` | Print the effective auto mode configuration (built-in rules + local settings) |
| `claude auto-mode reset` | Delete the `autoMode` section from user settings and restore defaults; `-y`/`--yes` skip confirmation |

---

## Slash Commands

Commands used in interactive mode, starting with `/`. Entries marked "Skill" are built-in skills (essentially a prompt handed to Claude), and those marked "Workflow" are built-in dynamic workflows; availability varies by plan, platform, and environment, so the commands different accounts see are not entirely the same.

### Session Management

| Command | Description |
|------|------|
| `/clear [name]` | Clear the context and start a new conversation; give it a name to label the previous conversation. Aliases: `/reset`, `/new` |
| `/compact [instructions]` | Compress the context to free up space |
| `/autocompact [auto\|<tokens>]` | Set the auto-compact threshold (e.g. `500k`), written to user settings |
| `/resume [session]` | Resume a conversation, optionally specifying an ID/name or opening a picker; background sessions are marked `bg`. Alias: `/continue` |
| `/branch [name]` | Fork from the current conversation |
| `/fork [prompt]` | Copy the current conversation into a new background session while this session continues; can include a first instruction |
| `/subtask <task>` | Launch a forked subagent: inherits the full conversation, runs in the background, and returns results to this session |
| `/rename [name]` | Rename the current session |
| `/exit` | Exit. Alias: `/quit` |
| `/export [filename]` | Export the conversation as plain text; v2.1.327+ refuses to overwrite an existing file |
| `/rewind` | Roll back the conversation and/or code to a previous state. Aliases: `/checkpoint`, `/undo` |
| `/teleport` | Pull a cloud session into the local terminal. Alias: `/tp` |
| `/recap` | Generate a one-line session summary |
| `/restart` | Restart Claude Code and resume the current session, used to apply installed updates |
| `/import [codex\|gemini\|cursor]` | Import instructions, MCP, commands, subagents, and skills from other coding agents |

**`/compact` is one of your most-used commands.** Claude Code's context window is limited, and long conversations fill it up. `/compact` has Claude compress the previous conversation into a summary, freeing up space to keep chatting. You can also give it instructions:

```
/compact 保留所有关于数据库迁移的讨论
```

**`/rewind` is very useful but many people don't know about it.** If Claude changed a bunch of code but you realize the direction is wrong, `/rewind` can roll back to an earlier point without manually running git reset.

### Model and Reasoning

| Command | Description |
|------|------|
| `/model [model]` | Switch models and save as the new session default; for some models, the left/right arrow keys adjust effort |
| `/effort [level\|auto\|status\|ultracode [on\|off]]` | Set reasoning effort: `low` to `xhigh`, `max`, `auto`; `status` prints the current value; `ultracode` toggles it |
| `/advisor [fable\|opus\|sonnet\|模型 ID\|off]` | Enable/disable the advisor tool |
| `/fast [on\|off]` | Toggle fast mode |

**`/effort` controls how deeply Claude thinks.** `low` is fastest and cheapest, suitable for simple Q&A; `max` is slowest and most expensive but reasons most deeply, suitable for complex architecture design. `auto` lets Claude decide for itself. For everyday development, `medium` or `high` is enough.

### Permissions and Configuration

| Command | Description |
|------|------|
| `/permissions` | Manage allow/ask/deny rules, working directories, and auto mode denial records. Alias: `/allowed-tools` |
| `/config [key=value ...]` | Open the settings interface; you can also use `/config theme=dark` to set a value directly (`-p` available). Alias: `/settings` |
| `/auto-mode-setup` | Draft `autoMode.environment` entries from the project and recent sessions |
| `/update-config [request]` | Skill: describe settings changes in natural language, and Claude edits the corresponding settings.json |
| `/login` / `/logout` | Log in / log out |
| `/status` | Open the Status page of the settings interface (version, model, account, connection) |
| `/sandbox` | Toggle sandbox mode |
| `/privacy-settings` | View/update privacy settings (Pro/Max/Ultra) |
| `/rate-limit-options` | Continue options when usage is limited (wait for auto-continue, add quota, upgrade) |

### Memory and Context

| Command | Description |
|------|------|
| `/memory` | Edit the CLAUDE.md file, toggle auto-memory, view automatic memory entries |
| `/context [all]` | Visualize context usage (color grid) |
| `/init` | Initialize the project's CLAUDE.md guide |
| `/insights` | Generate an HTML usage report analyzing recent sessions |

**`/context` helps you understand how much context space is left.** It shows the proportion of each part with a color grid—how much the system prompt, CLAUDE.md, conversation history, and tool output each take up. When it's nearly full, you know it's time to `/compact`.

### MCP and Integrations

| Command | Description |
|------|------|
| `/mcp [reconnect (<server>\|all)\|enable\|disable [<server>\|all]]` | Manage MCP connections and OAuth |
| `/ide` | Manage IDE integrations |
| `/chrome` | Configure Claude in Chrome |
| `/claude-in-chrome [task]` | Skill: have Claude perform tasks in the browser |
| `/terminal-setup` | Configure terminal key bindings (Shift+Enter, etc.) |

### Code Review and Diff

| Command | Description |
|------|------|
| `/diff` | Interactive diff viewer for viewing uncommitted changes and per-turn diffs |
| `/code-review [low\|medium\|high\|xhigh\|max\|ultra] [--fix] [--comment] [--max-findings n\|all\|default] [pr#\|branch\|path]` | Skill: review a diff, PR, or path; `ultra` uses cloud multi-agent. Aliases: `/review`, `/ship:review` |
| `/review [...]` | Alias of `/code-review`, same parameters |
| `/simplify [target]` | Skill: four agents find cleanup opportunities in parallel and fix them |
| `/security-review` | Analyze security vulnerabilities in the current branch relative to origin's default branch |
| `/ultrareview [PR or branch]` | Cloud deep review; the preferred form is `/code-review ultra` |
| `/ship [level] [pr] [+bot]` | Skill: commit and push, open a PR, review, and continuously fix CI and comments |
| `/steward [pr] [+bot]` | Skill: only babysit an existing PR and fix it, without doing an initial review |
| `/claude-approvals [request]` | Skill: edit/explain Claude Approvals policies |
| `/autofix-pr [prompt]` | Cloud session watches the current branch's PR and automatically fixes CI and comments |

**`/diff` is a must-see before committing.** It's not just `git diff`—it can show what changes Claude made per conversation turn, making it easy to review step by step. If you find a problem with a turn's changes, just `/rewind` to roll back to before that turn.

### Agents and Parallelism

| Command | Description |
|------|------|
| `/agents` | Prompt to manage subagents with Claude or by directly editing `.claude/agents/` |
| `/list-agents` | List messageable subagents, teammates, and other sessions. Alias: `/peers` |
| `/batch <instruction>` | Skill: orchestrate large-scale parallel changes, one subagent per worktree |
| `/background [prompt]` | Detach the current session into a background Agent. Alias: `/bg` |
| `/tasks` | View/manage background tasks. Alias: `/bashes` |
| `/stop` | Stop the current background session |
| `/workflows` | View workflow progress |

**`/batch` is a powerful tool for handling large-scale changes.** For example, "add health check endpoints to all microservices"—`/batch` splits the task into 5-30 units, each running a subagent in its own worktree in parallel.

### Skills and Plugins

| Command | Description |
|------|------|
| `/skills` | List available skills, sort by token usage, toggle visibility |
| `/plugin [subcommand]` | Manage plugins |
| `/reload-plugins [--force]` | Reload all active plugins |
| `/reload-skills` | Rescan the skills directory |
| `/skill-doctor` | View each skill's context cost and usage frequency |
| `/output-style [style]` | List/switch output styles |
| `/claude-api [子命令]` | Load Claude API and Managed Agents reference material |
| `/plugin-authoring` | Skill: reference for writing mods |
| `/workflow-authoring` | Skill: reference for writing dynamic workflow scripts |

### UI and Display

| Command | Description |
|------|------|
| `/theme` | Switch color theme (auto, light/dark, colorblind-friendly, ANSI, custom) |
| `/tui [classic\|fullscreen]` | Set the terminal UI renderer and restart |
| `/focus` | Focus view: keep only the last prompt, tool summaries, and final reply |
| `/color [color\|default]` | Set the prompt bar color |
| `/scroll-speed` | Adjust mouse wheel speed (fullscreen only) |
| `/statusline` | Configure the status bar; with no arguments, auto-generate from the shell prompt |
| `/keybindings` | Open the keyboard shortcut configuration file |
| `/powerup` | Discover features through interactive lessons |
| `/voice [hold\|tap\|off]` | Voice input toggle and mode |

### Auxiliary Commands

| Command | Description |
|------|------|
| `/btw [question]` | Side question that doesn't enter conversation history; with no question, shows the most recent side question |
| `/goal [condition\|clear]` | Set a goal, and Claude keeps working until the condition is met |
| `/plan [description]` | Enter plan mode, optionally with a task description |
| `/loop [interval] [prompt]` | Skill: run a prompt in a loop; if the interval is omitted, Claude sets its own pace |
| `/schedule [description]` | Cloud scheduled tasks (formerly routines). Alias: `/routines` |

**When to use `/btw`:** You're having Claude refactor code and suddenly want to ask an unrelated question. Ask with `/btw` and it won't pollute the current conversation's context.

**`/goal` is powerful:** For example, `/goal 所有测试通过`—Claude automatically runs tests, analyzes failures, fixes the code, runs tests again, looping until everything passes.

### Content and Design (Skills)

| Command | Description |
|------|------|
| `/artifacts` | List your artifacts, attach them to a session, open them, or copy links |
| `/artifact-capabilities` | Skill: runtime capabilities available to artifacts |
| `/artifact-diagramming` | Skill: inline SVG chart specification for artifacts |
| `/design [brief]` | Skill: produce UI mockups, landing pages, or posters on a canvas |
| `/design-login` | Authorize design-system access for `/design-sync` |
| `/design-sync [hint]` | Skill: publish the repo's React design system to claude.ai |
| `/slides [brief]` | Skill: generate Claude Slides presentations |
| `/whiteboard [brief]` | Skill: generate Claude Whiteboards |
| `/motion [brief]` | Skill: generate Claude Motion animations |
| `/dataviz [request]` | Skill: chart/dashboard design specification |
| `/deep-research <question>` | Workflow: multi-source search, cross-checking, and output of a cited report |

### Other

| Command | Description |
|------|------|
| `/help` | Show help and available commands |
| `/usage` | View session cost, plan usage, activity stats. Aliases: `/cost`, `/stats` |
| `/usage-credits` | Configure/request usage quota |
| `/copy [N]` | Copy the Nth most recent assistant reply to the clipboard |
| `/add-dir <path>` | Add a working directory |
| `/cd <path>` | Switch the session's working directory |
| `/run` | Skill: launch and drive the project app to see the results |
| `/verify` | Skill: confirm code changes work by building and running |
| `/run-skill-generator` | Skill: generate project-level skills for `/run` and `/verify` |
| `/heapdump` | Write a JavaScript heap snapshot for memory diagnostics |
| `/release-notes` | View the changelog in an interactive version picker |
| `/radio` | Open the Claude FM lo-fi radio |
| `/stickers` | Order Claude Code stickers |
| `/mobile` | Show the mobile app QR code. Aliases: `/ios`, `/android` |
| `/desktop` | Continue the session in the desktop app. Alias: `/app` |
| `/upgrade` | Open the upgrade page |
| `/passes` | Share a free week of Claude Code |
| `/remote-control` | Make the session remotely controllable. Alias: `/rc` |
| `/remote-env` | Choose the default environment for cloud Agents |
| `/web-setup` | Connect a GitHub account to Claude Code on the web |
| `/install-github-app` | Install the Claude GitHub App for the repo, optionally configuring GitHub Actions as well |
| `/install-slack-app` | Install the Claude Slack App |
| `/setup-bedrock` | Configure Amazon Bedrock |
| `/setup-vertex` | Configure Google Cloud Agent Platform (formerly Vertex AI) |
| `/hooks` | View Hooks configuration |
| `/fewer-permission-prompts` | Scan history and add commonly used tools to the allowlist |
| `/debug [description]` | Skill: enable debug logging and troubleshoot issues |
| `/doctor [prompt-audit [path]]` | Skill: diagnose and fix installation, settings, and CLAUDE.md issues. Alias: `/checkup` |
| `/feedback [report]` | Submit product feedback |
| `/bug [report]` | Report a bug or share a conversation; there is a confirmation page before submitting. Alias: `/share` |
| `/team-onboarding` | Generate a team onboarding guide |

> **Removed**: `/ultraplan` (use plan mode instead), `/vim` (use `/config` → Editor mode instead), `/pr-comments` (just have Claude look at the PR comments directly).

---

## CLI Flags

Arguments passed when starting `claude`.

### Session Control

| Flag | Description |
|------|------|
| `--continue`, `-c` | Load the most recent conversation in the current directory; skips `-p`/SDK/`/loop` sessions, only `-p --continue` includes them |
| `--resume`, `-r` | Resume by ID, name, or `.jsonl` transcript path, or open a picker; running background sessions are attached via attach |
| `--fork-session` | Create a new session ID on resume instead of reusing the original session |
| `--session-id` | Use the specified session ID (must be a valid UUID) |
| `--name`, `-n` | Set the session display name |
| `--from-pr` | Resume the session associated with the specified PR; accepts a PR number or GitHub/GitLab/Bitbucket URL |
| `--teleport` | Resume a cloud session in the local terminal |
| `--cloud` | Create a cloud session, or queue a message into an existing cloud session; `--remote` is its deprecated alias |
| `--desktop` | Open the current directory in the desktop app and exit without starting a terminal session (v2.1.285+) |
| `--autocompact <auto\|tokens>` | Auto-compaction threshold for this session, e.g. `--autocompact 500k` (v2.1.221+) |
| `--bg`, `--background` | Start as a background Agent and return immediately; can be paired with `--exec` to run a shell |
| `--exec` | Run a shell command as a PTY background task (with `--bg`) |

### Model and Reasoning

| Flag | Description |
|------|------|
| `--model` | Set the model: `sonnet`, `opus`, `haiku`, `fable`, or a full model ID |
| `--effort` | Reasoning effort: `low`, `medium`, `high`, `xhigh`, `max` |
| `--advisor <model>` | Enable the server-side advisor: `opus`, `sonnet`, `fable`, or a model ID |
| `--fallback-model` | Fallback chain when the primary model is overloaded (comma-separated) |

### Permissions

| Flag | Description |
|------|------|
| `--permission-mode` | Permission mode: `default` (alias `manual`), `acceptEdits`, `plan`, `auto`, `dontAsk`, `bypassPermissions` |
| `--dangerously-skip-permissions` | Equivalent to `--permission-mode bypassPermissions` |
| `--allow-dangerously-skip-permissions` | Add `bypassPermissions` to the Shift+Tab cycle |
| `--allowedTools`, `--allowed-tools` | Tools that run without prompting (supports rule matching); to restrict available tools, use `--tools` instead |
| `--disallowedTools` | Deny rules; a bare tool name removes it from context entirely |
| `--tools` | Restrict available built-in tools: `"Bash,Edit,Read"`, `""` disables all, `default` uses the default set |
| `--permission-prompt-tool` | MCP tool that handles permission prompts in non-interactive mode |
| `--permission-prompts <host\|none>` | Who answers permission prompts in print mode; `none` means deny outright when no one can answer (v2.1.259+) |

### System Prompt

| Flag | Description |
|------|------|
| `--system-prompt` | Replace the entire system prompt |
| `--system-prompt-file` | Replace the system prompt with file contents |
| `--append-system-prompt` | Append content to the end of the default system prompt |
| `--append-system-prompt-file` | Append file contents to the system prompt |
| `--system-prompt-snapshot <on\|off>` | `off` rebuilds the system prompt on every request; the default `on` reuses the version recorded on the session's first request (v2.1.257+) |
| `--exclude-dynamic-system-prompt-sections` | Move machine-related parts into the first user message (improves cache hit rate) |

### Output Format

| Flag | Description |
|------|------|
| `--print`, `-p` | Print mode, does not enter interactive mode |
| `--output-format` | Output format: `text`, `json`, `stream-json` |
| `--input-format` | Input format: `text`, `stream-json` |
| `--json-schema` | Validate output against a JSON Schema (print mode only) |
| `--verbose` | Verbose logging, full per-turn output |
| `--prompt-suggestions` | Output prompt suggestions after each turn (requires `stream-json` + `--verbose`) |

### MCP Configuration

| Flag | Description |
|------|------|
| `--mcp-config` | Load MCP servers from a JSON file or string |
| `--strict-mcp-config` | Use only the servers specified by `--mcp-config`, ignoring all others |

### Agents and Subagents

| Flag | Description |
|------|------|
| `--agent` | Specify the Agent for the session |
| `--agents` | Dynamically define a custom subagent via JSON; when paired with `-p`, it can also be a JSON file path (v2.1.281+) |
| `--append-subagent-system-prompt` | Append text to the end of every subagent's system prompt (`-p` only, v2.1.205+) |
| `--append-subagent-system-prompt-file` | Append subagent system prompt from a file (`-p` only, v2.1.261+) |
| `--forward-subagent-text` | Preserve foreground subagent text/thinking blocks in streamed output (requires print + stream-json) |
| `--teammate-mode` | Agent team display: `in-process` (default), `auto`, `tmux`, `iterm2` |

### Directories and Files

| Flag | Description |
|------|------|
| `--add-dir` | Add an extra working directory |
| `--worktree`, `-w` | Start in an isolated git worktree |
| `--tmux` | Create a tmux session for the worktree (requires `--worktree`) |

### Debugging

| Flag | Description |
|------|------|
| `--debug` | Enable debug mode, supports category filtering: `--debug='api,hooks'`, `--debug='!statsig'`; filtering only takes effect in the `=` form |
| `--debug-file <path>` | Write debug logs to the specified file, implicitly enables debugging |
| `--safe-mode` | Start with all custom configuration disabled (for troubleshooting) |
| `--bare` | Minimal mode: skip auto-discovery of hooks, skills, plugins, MCP, memory, and CLAUDE.md |
| `--restricted` | Restricted mode: remove WebFetch and execution-type built-in tools, load only managed settings and `--settings` (v2.1.248+) |
| `--ax-screen-reader` | Screen-reader-friendly output, forces the classic renderer (v2.1.181+) |
| `--init` | Run the `init` matcher for Setup hooks (print mode only) |
| `--init-only` | Run Setup and SessionStart hooks, then exit |
| `--maintenance` | Run the `maintenance` matcher for Setup hooks (print mode only) |

### Configuration

| Flag | Description |
|------|------|
| `--settings` | Point to a settings JSON file or an inline JSON string; files must not exceed 2 MiB, most list keys are merged with file settings |
| `--setting-sources` | Comma-separated settings sources: `user`, `project`, `local` |
| `--plugin-dir` | Load plugins from a directory or `.zip`, repeatable; also accepts a single plugin directory (v2.1.265+) |
| `--plugin-url` | Fetch a plugin `.zip` from a URL |
| `--disable-slash-commands` | Disable all skills and commands |

### Hooks and Events

| Flag | Description |
|------|------|
| `--include-hook-events` | Include all hook lifecycle events in output (requires `stream-json`) |
| `--include-partial-messages` | Include partial streaming events (requires `--print` + `stream-json`) |
| `--replay-user-messages` | Re-emit stdin user messages on stdout |

### Remote and Web

| Flag | Description |
|------|------|
| `--remote` | Deprecated alias for `--cloud`, behaves identically |
| `--remote-control`, `--rc` | Enable an interactive Remote Control session |
| `--remote-control-session-name-prefix <prefix>` | Prefix for auto-generated Remote Control session names (defaults to hostname) |
| `--channels` | Which MCP servers' channel notifications to listen to (research preview) |
| `--dangerously-load-development-channels` | Load dev channels not on the allowlist, for local debugging |

### Browser Integration

| Flag | Description |
|------|------|
| `--chrome` | Enable Chrome integration |
| `--no-chrome` | Disable Chrome integration |
| `--ide` | Automatically connect to available IDEs on startup |

### Self-Hosted Environments

| Flag | Description |
|------|------|
| `--environment <environment-id>` | Create a cloud session in the specified self-hosted environment (ID starts with `ccpool_`) (v2.1.224+) |
| `--ref <branch>` | With `--environment`, create the session based on the specified branch |
| `--correlation-id <id>` | With `--environment`, pass the ID to the `spawn-runner` hook |
| `--metadata <key=value>` | With `--environment`, tag the session, repeatable |

### Other

| Flag | Description |
|------|------|
| `--version`, `-v` | Print the version number |
| `--betas` | Beta header for API requests (API key users only) |
| `--max-turns` | Limit Agent turns (print mode only) |
| `--max-budget-usd` | Stop after reaching the estimated cost cap (print mode only; estimates may be lower than the bill, so leave a margin) |
| `--no-session-persistence` | Disable session persistence (print mode only) |

> Removed: `--enable-auto-mode` (use `--permission-mode auto` since v2.1.111).

### Common Combinations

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

## Keyboard Shortcuts

### General Controls

| Shortcut | Description |
|--------|------|
| `Ctrl+C` | Interrupt; when idle, the first press clears the input, the second exits |
| `Ctrl+D` | Exit (press twice within 800ms); when the input box has text, deletes the previous character |
| `Ctrl+G` or `Ctrl+X Ctrl+E` | Open in the default editor |
| `Ctrl+L` | Redraw the screen |
| `Ctrl+O` | Toggle the transcript viewer |
| `Ctrl+R` | Reverse search command history |
| `Ctrl+V` / `Cmd+V` / `Alt+V` | Paste an image from the clipboard |
| `Ctrl+B` | Move the running task to the background |
| `Ctrl+T` | Toggle the task list |
| `Ctrl+X Ctrl+K` | Press twice within 3 seconds to stop all background subagents |
| `Ctrl+S` | Stash / restore the prompt |
| `Ctrl+Enter` or `Ctrl+X Ctrl+S` | Send queued messages (v2.1.275+) |
| `Esc` | Interrupt Claude, or close the dialog; equivalent to No in a permission prompt |
| `Esc` + `Esc` | Clear the draft and save it to history; open the rewind menu when the input is empty |
| `Shift+Tab` | Cycle through permission modes (use `Alt+M` on Windows without VT input) |
| `Alt+P` | Switch model |
| `Alt+T` | Toggle extended reasoning (not supported by the 5.5 series and Fable) |
| `Alt+O` | Toggle fast mode |
| `Left/Right` | Switch between dialog tabs |
| `Up/Down` or `Ctrl+P`/`Ctrl+N` | Move the cursor or browse command history |

### Text Editing

| Shortcut | Description |
|--------|------|
| `Ctrl+A` | Move the cursor to the beginning of the line |
| `Ctrl+E` | Move the cursor to the end of the line |
| `Ctrl+K` | Delete to the end of the line |
| `Ctrl+U` | Delete to the beginning of the line |
| `Ctrl+W` | Delete the previous word |
| `Alt+D` | Delete the next word |
| `Ctrl+Y` | Paste deleted text |
| `Alt+Y` (after Ctrl+Y) | Cycle through paste history |
| `Alt+B` | Move the cursor forward one word |
| `Alt+F` | Move the cursor back one word |
| `Ctrl+_` | Undo the last edit |

### Multi-line Input

| Method | Shortcut |
|------|--------|
| Quick newline | `\` + `Enter` |
| Option key | `Option+Enter` |
| Shift | `Shift+Enter` |
| Control sequence | `Ctrl+J` |
| Paste mode | Paste multi-line text directly |

### Quick Prefixes

| Prefix | Description |
|------|------|
| Starts with `/` | Enter a slash command |
| Starts with `!` | Shell mode, execute the command directly |
| `@` | File path autocompletion |

### Transcript Viewer (after opening with Ctrl+O)

| Shortcut | Description |
|--------|------|
| `?` | Toggle shortcut help (full screen) |
| `{` / `}` | Jump to the previous/next user prompt |
| `Ctrl+E` | Toggle showing all content |
| `[` | Write the conversation to the terminal scrollback |
| `v` | Write the conversation to a temporary file and open it in the editor |
| `q`, `Ctrl+C`, `Esc` | Exit the transcript view |

### Voice Input

| Method | Description |
|------|------|
| Long-press or tap `Space` | Dictate the prompt (the mode is determined by `/voice hold\|tap`) |
| `/voice off` | Turn off voice input |

---

## Permission Modes

Claude Code has 6 permission modes. `default` has a `manual` alias, which is equivalent throughout the CLI; the config file still uses `default`.

| Mode | Status bar | Scope without asking |
|------|--------|-----------|
| `default` (alias `manual`) | `⏸ manual mode on` | Reads within the working directory + actions that don't require approval |
| `acceptEdits` | `⏵⏵ accept edits on` | Reads, edits, file operations within the directory |
| `plan` | `⏸ plan mode on` | Read-only; shell commands are handed to the classifier for judgment |
| `auto` | `⏵⏵ auto mode on` | All tools, with the classifier reviewing each one |
| `dontAsk` | `⏵⏵ don't ask on` | Pre-approved tools + reads within the directory, everything else denied |
| `bypassPermissions` | `⏵⏵ bypass permissions on` | Everything, should only be used in an isolated container/VM |

**Rules for the `Shift+Tab` cycle**: starting from `auto`, the first press returns to `default`; the default chain is `default → acceptEdits → plan`; enabled optional modes are placed after `plan` (`bypassPermissions` first, `auto` after). `bypassPermissions` must be enabled at startup (`--permission-mode`, the two skip flags, or `defaultMode`), and cannot be switched into mid-session.

**auto mode**: since v2.1.283 it has been the starting mode for interactive terminals and VS Code, and is no longer a research preview. The classifier defaults to Sonnet 5 and can be adjusted via organization settings; classifier requests may incur costs.

**When should you use which mode?**

- **Everyday development**: `default` or `acceptEdits`
- **Letting Claude run on its own**: `auto` (the classifier reviews it, but pairing it with tests and an isolated environment is still recommended)
- **Just want to see a plan without touching code**: `plan`
- **CI/scripts**: `bypassPermissions` (pair with `--allowedTools` to limit scope, and only use it in a container)

You can disable specific modes in settings:

```json
{
  "permissions": {
    "disableBypassPermissionsMode": "disable",
    "disableAutoMode": "disable"
  }
}
```

---

## Configuration System

### Configuration Priority (Highest to Lowest)

1. **Managed settings** (`managed-settings.json`, `managed-settings.d/*.json`, MDM/OS policies, server-managed)
2. **Command-line `--settings`** (this session only; cannot override managed keys)
3. **Local project settings** (`.claude/settings.local.json`, gitignore)
4. **Shared project settings** (`.claude/settings.json`, committed to git)
5. **User settings** (`~/.claude/settings.json`)

A few rules that are easy to overlook:

- Single-key flags like `--model`, `--effort`, and `/model` do not form a separate layer; they override according to their respective key rules; `--model` and `/model` in turn override `ANTHROPIC_MODEL`.
- Environment variables also do not form a layer: `ANTHROPIC_MODEL` overrides `model` in files, `ANTHROPIC_DEFAULT_MODEL` takes effect only when no file sets `model`, and `CLAUDE_CODE_EFFORT_LEVEL` overrides `--effort` and `/effort`.
- List keys (such as `permissions.allow`) are merged rather than replaced wholesale; exceptions like `fallbackModel`, `modelPicker`, and `availableModels` take their values wholesale.
- settings is strict JSON: comments and trailing commas will cause errors. Files are watched, and most changes require no restart; the `Setting sources` line of `/status` shows the actual loaded source.

### Configuration File Locations

| Scope | Path | Shared? |
|--------|------|--------|
| User | `~/.claude/settings.json`, `~/.claude/CLAUDE.md`, `~/.claude/rules/`, `~/.claude.json` | Self only |
| Project (shared) | `.claude/settings.json`, `./CLAUDE.md` or `./.claude/CLAUDE.md`, `.mcp.json` | Team via git |
| Project (local) | `.claude/settings.local.json`, `./CLAUDE.local.md` | Self only (gitignore) |
| Managed | macOS `/Library/Application Support/ClaudeCode/managed-settings.json` (the same directory also contains `managed-settings.d/`, `managed-mcp.json`, managed `CLAUDE.md`); Linux `/etc/claude-code/`; Windows `C:\Program Files\ClaudeCode\` (does not read `ProgramData`) | All users |

`~/.claude.json` stores accounts, MCP, and per-project state; use `CLAUDE_CONFIG_DIR` to change the configuration directory as a whole.

### Key Configuration Items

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

### CLAUDE.md File System

| Scope | Path | Description |
|--------|------|------|
| User | `~/.claude/CLAUDE.md`, `~/.claude/rules/*.md` | Global instructions |
| Project (shared) | `./CLAUDE.md` or `./.claude/CLAUDE.md`, `.claude/rules/*.md` | Shared by team |
| Project (local) | `./CLAUDE.local.md` | Personal instructions (gitignore) |
| Subdirectory | `sub/CLAUDE.md`, `sub/CLAUDE.local.md` | Loaded only when a file in that directory is read |
| Managed | `CLAUDE.md` in the system directory, or the `claudeMd` key of `managed-settings.json` | Organization policy |

- At startup, `CLAUDE.md` from the current working directory **and each of its parent directories** is loaded, and the contents are concatenated rather than overridden; in the same directory, `CLAUDE.local.md` is ordered after `CLAUDE.md`.
- `@path/to/file` imports up to 4 hops; relative paths are relative to the file that references them, spaces must be escaped, and `@` inside code blocks does not take effect.
- A single `CLAUDE.md` larger than 4 MiB is skipped entirely; it is recommended to keep each under 200 lines.
- When there is no `CLAUDE.md`, it can fall back to `AGENTS.md`, and the read strategy is determined by Project instructions in `/config`.
- `.claude/rules/*.md` is still valid: rules with `paths` frontmatter are loaded when matching files are read or written, and those without `paths` are loaded at startup.

---

## Memory System

### CLAUDE.md (written by the user)

The instruction files you write are read by Claude on every startup: all `CLAUDE.md` in the current directory and each parent directory are concatenated, and those in subdirectories are loaded on demand. This is a good place for project conventions, coding standards, and architecture notes.

### Auto Memory (written automatically by Claude)

Information Claude learns during a conversation is automatically saved to the `~/.claude/projects/<project>/memory/` directory. `<project>` is derived from the git repository, and is shared by all worktrees and subdirectories of the same repository:

- `MEMORY.md` is the index file; on session startup, the first **200 lines or 25KB** (whichever comes first) is loaded
- Topic files are not loaded at startup; Claude reads them on demand
- Enabled by default for local sessions; disabled by default in self-hosted environments (non-Claude Tag)
- Toggle with `/memory` or `autoMemoryEnabled`; per project, you can set `false` in the project settings
- The environment variable `CLAUDE_CODE_DISABLE_AUTO_MEMORY=1` disables it, and `=0` forces it on
- `autoMemoryDirectory` can change the storage path (an absolute path or one starting with `~/`)
- Memory files are not cleaned up by `cleanupPeriodDays`, and are not synced across machines or to cloud environments

The main session's auto memory is not loaded into subagents, except for subagents created by forking.

---

## MCP Integration

### Configuration Methods

1. `claude mcp add --transport http <name> <url>`, `--transport sse`, `--transport stdio <name> -- <cmd>`; `--scope local|project|user`
2. `claude mcp add-json <name> '<json>'`
3. Project root `.mcp.json` (`mcpServers` key, `type` supports `http`/`sse`/`ws`/`stdio`)
4. `~/.claude.json` (local scope is under the project path, user scope is global)
5. Session-level: `--mcp-config`, when used with `--strict-mcp-config` only loads the servers it passes in
6. Plugin-provided `.mcp.json`, and claude.ai connectors

Servers with the same name are connected only once; the entire definition is not merged. Scope priority: Local → Project → User → Plugin → connectors; managed `managedMcpServers` takes precedence over all.

### Approval and Toggles

| Setting Key | Purpose |
|---|---|
| `enableAllProjectMcpServers` | Auto-approve all `.mcp.json` servers |
| `enabledMcpjsonServers` / `disabledMcpjsonServers` | Approve/deny `.mcp.json` servers by name |
| `disabledMcpServers` / `enabledMcpServers` | Enable/disable state of the `/mcp` panel (written to `~/.claude.json`) |
| `allowedMcpServers` / `deniedMcpServers` / `managedMcpServers` | Managed policies |

### MCP Permission Rules

```
mcp__<server>__<tool>   # 单个工具，allow/deny 都用这个全名
mcp__<server>           # 整台服务器（主要用于 deny）
```

- Servers within plugins are named `mcp__plugin_<plugin>_<server>__<tool>`, with non-`[A-Za-z0-9_-]` characters replaced by `_`.
- allow rules should not include `ruleContent`; if included, they will not match any invocation.
- Tools whose full name exceeds 128 characters are not sent to Claude.

### MCP Prompts as Commands

Prompts exposed by MCP servers appear in the `/` menu (in the form `/server:prompt (MCP)`); when executed they are written as `/mcp__<server>__<prompt>`, with arguments split by whitespace:

```
/mcp__github__pr_review 456
```

### Authentication

| Command / Entry | Purpose |
|---|---|
| `claude mcp login <name>` | Run OAuth in the shell; `--no-browser` prints the authorization URL |
| `claude mcp logout <name>` | Clear stored credentials |
| `claude mcp reset-project-choices` | Reset approval records for the `.mcp.json` project |
| `/mcp` panel | Reconnect, Disable, Clear authentication, Re-authenticate |

---

## Hooks System

Hooks let you insert custom logic into lifecycle events of Claude Code. There are currently **34 events** and **5 hook types**.

### Event Groups

| Category | Events |
|---|---|
| Session | `SessionStart`, `Setup`, `SessionEnd` |
| Prompts and Skills | `UserPromptSubmit`, `UserPromptExpansion`, `PreSkillShellCommand`, `MessageDisplay` |
| Tool Loop | `PreToolUse`, `PermissionRequest`, `PermissionDenied`, `PostToolUse`, `PostToolUseFailure`, `PostToolBatch` |
| Subagents and Tasks | `SubagentStart`, `SubagentStop`, `TaskCreated`, `TaskCompleted`, `TeammateIdle` |
| Turns | `Stop`, `StopFailure` |
| Environment and Configuration | `InstructionsLoaded`, `ConfigChange`, `CwdChanged`, `DirectoryAdded`, `FileChanged`, `Notification` |
| Worktree | `WorktreeCreate`, `WorktreeRemove` |
| Compaction | `PreCompact`, `PostCompact` |
| Model | `PreModelSwitch`, `PostModelSwitch` |
| MCP Interaction | `Elicitation`, `ElicitationResult` |

### Matchers for Common Events

| Event | matcher filtering | Value examples |
|------|-------------|---------|
| `PreToolUse` / `PostToolUse` / `PostToolUseFailure` / `PermissionRequest` / `PermissionDenied` | Tool name | `Bash`, `Edit\|Write`, `mcp__.*` |
| `SessionStart` | Startup method | `startup`, `resume`, `clear`, `compact`, `fork` |
| `SessionEnd` | End reason | `clear`, `resume`, `logout`, `prompt_input_exit`, `other` |
| `SubagentStart` / `SubagentStop` | Agent type | `general-purpose`, `Explore`, `Plan`, custom name |
| `PreCompact` / `PostCompact` | Trigger method | `manual`, `auto` |
| `Setup` | CLI flag | `init`, `maintenance` |

`Stop`, `UserPromptSubmit`, `PostToolBatch`, `TaskCreated`, `TaskCompleted`, `TeammateIdle`, `WorktreeCreate`, `WorktreeRemove`, `MessageDisplay` do not support matchers; if specified, they are ignored.

The matcher itself has three rules: `*`, an empty string, or omission means all; when it contains only alphanumeric characters and `_-.|,`, it matches by exact string or by a `|`/`,` list; when it contains other characters, it is treated as a non-anchored JS regex (`Edit.*` will match `NotebookEdit`).

### Hook Types

| Type | Description |
|------|------|
| `command` | Runs a shell command, receives JSON on stdin, and returns results via exit code and stdout |
| `http` | POSTs JSON to `url`, and the response body is parsed in the same JSON format |
| `mcp_tool` | Calls a tool on an MCP server; its text output is treated as the stdout of a command |
| `prompt` | Sends a single-turn prompt to the model for judgment; the model returns a JSON decision |
| `agent` | Spawns a subagent to verify a condition (experimental; the interface may change) |

### Exit Codes

| Exit Code | Meaning | Behavior |
|--------|------|------|
| 0 | Success | Applies the JSON fields in stdout; the action continues |
| 2 | Blocking error | Stops the action on blockable events; stderr is passed to Claude as the reason |
| Other (including 1) | Non-blocking error | The action proceeds as usual; only a hook error is shown in the transcript |

`PreToolUse` can block tool calls, `Stop` / `SubagentStop` can prevent stopping, `PreCompact` can prevent compaction; `PostToolUse` only feeds stderr back to Claude; `PermissionRequest` does not look at the exit code and must return `decision` in JSON.

### Configuration Locations

Configuration is written under the `hooks` key of a JSON settings file, organized into four layers by `hooks → 事件名 → matcher 组 → handler`. It can be placed in `~/.claude/settings.json`, `.claude/settings.json`, `.claude/settings.local.json`, managed settings, and plugin `hooks/hooks.json`, and can also be written in the frontmatter of a skill or subagent. `disableAllHooks` disables it globally, and `allowManagedHooksOnly` allows only managed hooks.

---

## Subagents

### Built-in Subagents

| Name | Purpose |
|------|------|
| `Explore` | Codebase exploration, with Bash and MCP, but no Edit/Write |
| `Plan` | Read-only research in plan mode |
| `general-purpose` | All tools available to subagents, complex multi-step tasks |
| `claude` | Fallback agent, the default agent for background sessions |
| `statusline-setup` | Configure `/statusline` |
| `claude-code-guide` | Answer questions about Claude Code features |
| `web-fetch` | Read web pages |

### Custom Subagents

Defined in `.claude/agents/<name>.md` (project) or `~/.claude/agents/` (user). When names collide, priority: managed settings > `--agents` JSON > project directory > user directory > plugins.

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

Common frontmatter fields:

| Field | Description |
|------|------|
| `name` / `description` | Required; `name` does not include `:`, Claude relies on `description` to decide when to delegate |
| `tools` | Allowed tools, comma-separated or a YAML list; if omitted, inherits all |
| `disallowedTools` | Remove from the inherited list |
| `model` | `sonnet`, `opus`, `haiku`, `fable`, a full ID, or `inherit` |
| `permissionMode` | `default`, `acceptEdits`, `auto`, `dontAsk`, `bypassPermissions`, `plan` |
| `maxTurns` / `effort` | Maximum number of turns / reasoning effort |
| `background` / `isolation` | Persistent background / `worktree` isolation |
| `skills` / `mcpServers` | Preloaded skills / additional MCP servers |

### Permission Rules

```
Agent(Explore)              # 匹配 Explore 子代理
Agent(my-custom-agent)      # 匹配自定义子代理
Agent                       # 允许任意子代理
```

`Task(...)` is an old alias for `Agent(...)` and still works. Note that subagent frontmatter uses `tools`, not `allowed-tools` as in skills.

### Parallel Modes

| Method | Description |
|------|------|
| `/batch` | Split the task into 5-30 units, running one subagent per worktree in parallel |
| `/subtask` | Spawn a background subagent that inherits the full conversation; results return to the current session |
| `/fork` | Copy the current conversation into an independent background session |
| `/background` | Detach the entire session as a background Agent |
| `claude agents` | Agent view, monitor parallel sessions |

By default, more than 20 subagents can run simultaneously; adjust the limit with `CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS`.

---

## Environment Variables

| Variable | Purpose |
|------|------|
| `ANTHROPIC_API_KEY` | API Key authentication; when set, overrides the subscription, `-p` is always used |
| `ANTHROPIC_AUTH_TOKEN` | Custom `Authorization: Bearer <值>` |
| `ANTHROPIC_BASE_URL` | Change the API endpoint (proxy or gateway) |
| `CLAUDE_CODE_OAUTH_TOKEN` | claude.ai OAuth token, replaces `/login` |
| `ANTHROPIC_MODEL` | Overrides `model` settings, takes precedence over the file |
| `ANTHROPIC_DEFAULT_MODEL` | Default model for new sessions (v2.1.236+) |
| `ANTHROPIC_DEFAULT_OPUS_MODEL` / `SONNET` / `HAIKU` | Model IDs that each alias points to |
| `CLAUDE_CONFIG_DIR` | Change the config directory (default `~/.claude`) |
| `CLAUDE_CODE_DISABLE_AUTO_MEMORY` | `1` disables auto memory, `0` forces it on |
| `CLAUDE_CODE_PROJECT_DIR_NAME` | Specify the directory name under `projects/` |
| `CLAUDE_CODE_ADDITIONAL_DIRECTORIES_CLAUDE_MD` | Also load CLAUDE.md from the `--add-dir` directory when `1` |
| `DISABLE_AUTO_COMPACT` | `1` disables auto-compaction, `/compact` is still available |
| `CLAUDE_CODE_EFFORT_LEVEL` | Overrides `--effort`, `/effort`, and settings |
| `MAX_THINKING_TOKENS` | Fixed thinking budget; `0` disables it on the Anthropic API (some newer models cannot be disabled) |
| `CLAUDE_CODE_DISABLE_THINKING` | `1` requests omit the `thinking` parameter |
| `CLAUDE_CODE_MAX_OUTPUT_TOKENS` | Output token limit for most requests |
| `CLAUDE_AUTO_BACKGROUND_TASKS` | `1` forces long tasks to the background |
| `CLAUDE_CODE_DISABLE_BACKGROUND_TASKS` | `1` removes background tasks and `Ctrl+B` |
| `CLAUDE_CODE_MCP_AUTO_BACKGROUND_MS` | Threshold for moving MCP calls to the background, default 120000, `0` disables |
| `CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS` | Maximum number of concurrently running subagents |
| `BASH_DEFAULT_TIMEOUT_MS` / `BASH_MAX_TIMEOUT_MS` | Bash default/max timeout (120000 / 600000) |
| `CLAUDE_CODE_SHELL` / `CLAUDE_CODE_SHELL_PREFIX` | Shell / command wrapper prefix used by the Bash tool |
| `CLAUDE_CODE_SKIP_PROMPT_HISTORY` | Do not write the conversation to the transcript |
| `DISABLE_AUTOUPDATER` | `1` disables automatic background updates, `claude update` is still available |
| `DISABLE_UPDATES` | `1` disables all updates (including manual) |
| `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC` | When non-empty, stops auto-updates, telemetry, error reporting, etc. |
| `CLAUDE_CODE_ENABLE_TELEMETRY` | `1` enables OpenTelemetry collection |
| `DISABLE_TELEMETRY` | When non-empty, disables telemetry |
| `DEBUG` | `1` is equivalent to `--debug`, logs are written to `~/.claude/debug/` |
| `CLAUDE_CODE_DEBUG_LOGS_DIR` | Change the debug log file path |
| `CLAUDE_CODE_DEBUG_LOG_LEVEL` | `verbose`, `debug`, `info`, `warn`, `error` |
| `CLAUDE_CODE_AUTO_CONNECT_IDE` | `false` do not auto-connect to the IDE |
| `CLAUDE_CODE_SYNTAX_HIGHLIGHT` | `false` disables diff syntax highlighting |

---

## Special Modes

### Vim Mode

Enable via `/config` → Editor mode → `vim`; the `/vim` command itself was removed in v2.1.92. Supports NORMAL mode navigation (`h/j/k/l`, `w/e/b`, `0/$`, `gg/G`), editing (`dd`, `cc`, `x`, `dw`, `yy`, `p`, `u`, `.`), text objects (`iw/aw`, `i"/a"`), and visual mode (`v`/`V`). There is no block selection (`Ctrl+V` still pastes an image); use `vimInsertModeRemaps` when you need two-character mappings.

### Shell Mode

Enter the prefix `!` to execute shell commands directly, bypassing Claude. Commands and output are added to the conversation context. Supports `Ctrl+B` to move to the background, and `Tab` to autocomplete history commands.

```
!git status
!npm test
!docker ps
```

### Background Tasks

Claude can run bash commands asynchronously in the background. `Ctrl+B` moves a running command to the background; `CLAUDE_AUTO_BACKGROUND_TASKS=1` lets long tasks automatically move to the background, while `CLAUDE_CODE_DISABLE_BACKGROUND_TASKS=1` disables background tasks entirely. They are automatically cleaned up on exit, and are terminated if output is too large.

### Full-Screen Rendering

`/tui fullscreen` switches to the flicker-free alt-screen renderer, supporting mouse scrolling, the `Ctrl+R` history dialog, and `/focus` focus view; `/tui classic` switches back to the classic renderer. In full-screen mode, shortcuts such as `?`, `{`/`}`, `[`, and `v` in the transcript viewer are only fully available.

### Voice Input

`/voice hold` hold `Space` to dictate, `/voice tap` switches to tap-to-talk, `/voice off` turns it off. Requires a Claude.ai account.

---

> **References:**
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
