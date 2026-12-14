---
translationOf: /ai/claude-code-commands/
locale: zh-TW
sourceHash: 31534ac220af175cdb74a12a0b9d2a637184bd24d9abd9c56f58fa8fcbf41c49
engine: deepseek-chat
translatedAt: '2026-12-14'
reviewed: false
codeMode: all
title: Claude Code 命令大全
description: >-
  Claude Code 命令的模組化參考手冊（2026-12 更新）：CLI 命令、斜線命令、CLI 旗標、鍵盤快速鍵、權限模式、設定系統、記憶系統、MCP
  整合、Hooks、子代理與環境變數。
---
Claude Code 的命令分三種：**CLI 命令**（終端機裡輸入的）、**斜線命令**（互動模式裡輸入的 `/xxx`）、**鍵盤快速鍵**。這篇文章把它們全部整理出來，依模組分類，重要命令會解釋清楚怎麼用。

> 資訊來源：[code.claude.com/docs](https://code.claude.com/docs/en/cli-reference.md)

> **2026-12 更新**：補充 `/ship`、`/steward`、`/subtask`、`/restart`、`/autocompact`、`/voice`、`/import`、`/list-agents` 與 artifacts/design 系列命令；`/review` 改為 `/code-review` 的別名，`/ultraplan` 已移除；Hooks 事件增至 34 個；新增 `--cloud`、`--desktop`、`--restricted`、`--autocompact` 等旗標。

---

## 命令樹總覽

```
Claude Code 指令
├── CLI 指令（終端機中使用）
│   ├── 啟動與工作階段
│   ├── 驗證
│   ├── 背景工作階段管理
│   ├── MCP 與外掛
│   ├── 診斷與維護
│   ├── 遠端與部署
│   └── 自動模式
├── 斜線指令（互動模式中使用）
│   ├── 工作階段管理
│   ├── 模型與推理
│   ├── 權限與設定
│   ├── 記憶與上下文
│   ├── MCP 與整合
│   ├── 程式碼審查與 Diff
│   ├── Agent 與平行處理
│   ├── 技能與外掛
│   ├── UI 與顯示
│   ├── 輔助指令
│   ├── 內容與設計（技能）
│   └── 其他
├── CLI 旗標（啟動參數）
│   ├── 工作階段控制
│   ├── 模型與推理
│   ├── 權限
│   ├── 系統提示詞
│   ├── 輸出格式
│   ├── MCP 設定
│   ├── Agent 與子代理
│   ├── 目錄與檔案
│   ├── 偵錯
│   ├── 設定
│   ├── Hooks 與事件
│   ├── 遠端與 Web
│   ├── 瀏覽器整合
│   ├── 自架環境
│   └── 其他
├── 鍵盤快速鍵
│   ├── 通用控制
│   ├── 文字編輯
│   ├── 多行輸入
│   ├── 逐字稿檢視器
│   └── 語音輸入
├── 權限模式
├── 設定系統
├── 記憶系統
├── MCP 整合
├── Hooks 系統
├── 子代理
├── 環境變數
└── 特殊模式
```

---

## CLI 命令

在終端機中直接使用的命令，不進入互動模式。

### 啟動與工作階段

| 命令 | 說明 |
|------|------|
| `claude` | 啟動互動式工作階段 |
| `claude "query"` | 帶初始 prompt 啟動工作階段 |
| `claude -p "query"` | Print 模式：執行查詢後結束，不進入互動 |
| `cat file \| claude -p "query"` | 管道輸入，處理檔案內容 |
| `claude -c` | 繼續目前目錄下最近一次對話 |
| `claude -c -p "query"` | 繼續最近對話，透過 SDK 執行 |
| `claude -r "<session>" "query"` | 恢復指定工作階段（ID 或名稱） |
| `claude update` | 更新到最新版本 |
| `claude install [version]` | 安裝或重新安裝原生二進位檔（版本號如 `2.1.118`，或 `stable`、`latest`） |

`claude -p` 是最常用的非互動用法。寫腳本、做 CI 整合的時候用它：

```bash
# 讓 Claude 解釋一段程式碼
cat src/main.py | claude -p "解釋這段程式碼的作用"

# 直接提問
claude -p "用 Java 寫一個快速排序"
```

### 認證

| 命令 | 說明 |
|------|------|
| `claude auth login` | 登入。`--email` 預填電子郵件、`--sso` 強制 SSO、`--console` 用 Anthropic Console 按 API 計費登入 |
| `claude auth logout` | 登出 |
| `claude auth status` | 以 JSON 輸出認證狀態（`--text` 為人類可讀）。含 `authMethod`、`configDirectory`，v2.1.318 起含 `loginExpiresAt`；已登入結束碼 0，未登入 1 |

### 背景工作階段管理

Claude Code 支援背景工作階段——讓 Agent 在背景跑著，你可以繼續做別的事。

| 命令 | 說明 |
|------|------|
| `claude agents` | 開啟 Agent 檢視。`--cwd` 只看指定目錄下的工作階段，`--json` 輸出活動工作階段（`--json --all` 含已完成）；可帶 `--permission-mode`、`--model`、`--effort`、`--agent` 作為新工作階段預設值 |
| `claude attach <id\|name>` | 把背景工作階段接到目前終端機（v2.1.290 起可只寫名稱的一部分） |
| `claude logs <id\|name>` | 查看背景工作階段的最近輸出 |
| `claude stop <id>` | 停止背景工作階段（別名：`claude kill`） |
| `claude respawn <id>` | 重新啟動背景工作階段，`--all` 重新啟動全部執行中的工作階段 |
| `claude rm <id>` | 從清單中移除背景工作階段，轉錄仍留在本機 |
| `claude daemon status` | 查看背景工作階段 supervisor 的狀態、版本、socket 目錄與 worker 數 |
| `claude daemon logs` | 追蹤 supervisor 日誌 `~/.claude/daemon.log` |
| `claude daemon run` | 在前景執行 supervisor 並列印日誌 |
| `claude daemon stop --any` | 停止 supervisor 及其代管的工作階段，`--keep-workers` 保留執行中的工作階段 |

### MCP 與外掛

| 命令 | 說明 |
|------|------|
| `claude mcp` | 設定 MCP 伺服器 |
| `claude mcp add --web <name> <url>` | 把遠端 MCP 作為 claude.ai connector 新增（v2.1.330+） |
| `claude mcp login <name>` | 在命令列完成 MCP OAuth，`--no-browser` 在 SSH 下列印授權 URL |
| `claude mcp logout <name>` | 清除該伺服器的 OAuth 憑證 |
| `claude plugin` | 管理外掛（別名：`claude plugins`）。子命令：`install`、`list`、`enable`、`disable` |

### 診斷與維護

| 命令 | 說明 |
|------|------|
| `claude doctor` | 唯讀診斷安裝與設定，不啟動工作階段；工作階段內的 `/doctor` 還能動手修復 |
| `claude purge [path]` | 刪除專案的本機狀態（轉錄、任務清單、偵錯日誌、編輯歷史、`~/.claude.json` 項目）。`--dry-run` 預覽，`-y` 跳過確認 |
| `claude import [source]` | 從 Codex、Gemini CLI 或 Cursor 匯入設定；`--dry-run`、`--yes` |
| `claude setup-token` | 產生長期 OAuth token，用於 CI/腳本 |

### 遠端與部署

| 命令 | 說明 |
|------|------|
| `claude remote-control` | 啟動 Remote Control 伺服器（別名：`claude rc`），`--name` 指定名稱 |
| `claude ultrareview [target]` | 非互動執行 ultrareview；`--json`、`--timeout`、`--post` 可把結果發到 PR |
| `claude gateway` | 啟動自託管的 Claude apps gateway，需 `--config gateway.yaml` |
| `claude self-hosted-runner` | 啟動自託管 runner，子命令 `setup`、`doctor`、`orchestrator` |

### 自動模式

| 命令 | 說明 |
|------|------|
| `claude auto-mode defaults` | 列印內建 auto mode 分類規則（JSON），`--label <prefix>` 過濾 |
| `claude auto-mode config` | 列印生效的 auto mode 設定（內建規則 + 本機設定） |
| `claude auto-mode reset` | 刪除使用者設定裡的 `autoMode` 段，恢復預設；`-y`/`--yes` 跳過確認 |

---

## 斜線命令

互動模式中使用的命令，以 `/` 開頭。帶「技能」標記的條目是內建技能（本質是一段交給 Claude 的 prompt），帶「工作流」標記的是內建動態工作流；可用性隨方案、平台與環境變化，不同帳號看到的命令並不完全相同。

### 會話管理

| 命令 | 說明 |
|------|------|
| `/clear [name]` | 清空上下文開始新對話；給名字可標記上一段對話。別名：`/reset`、`/new` |
| `/compact [instructions]` | 壓縮上下文，釋放空間 |
| `/autocompact [auto\|<tokens>]` | 設定自動壓縮閾值（如 `500k`），寫入使用者設定 |
| `/resume [session]` | 恢復對話，可指定 ID/名稱或開啟選擇器；背景會話標 `bg`。別名：`/continue` |
| `/branch [name]` | 從目前對話分叉 |
| `/fork [prompt]` | 把目前對話複製成新的背景會話，本會話繼續；可帶首條指令 |
| `/subtask <task>` | 啟動 forked 子代理：繼承完整對話、背景執行，結果回到本會話 |
| `/rename [name]` | 重新命名目前會話 |
| `/exit` | 退出。別名：`/quit` |
| `/export [filename]` | 匯出對話為純文字；v2.1.327+ 拒絕覆寫已存在檔案 |
| `/rewind` | 回退對話和/或程式碼到之前的狀態。別名：`/checkpoint`、`/undo` |
| `/teleport` | 把雲端會話拉到本機終端。別名：`/tp` |
| `/recap` | 產生一行會話摘要 |
| `/restart` | 重新啟動 Claude Code 並恢復目前會話，用於套用已安裝的更新 |
| `/import [codex\|gemini\|cursor]` | 從其他編碼 Agent 匯入指令、MCP、命令、子代理與技能 |

**`/compact` 是你最常用的命令之一。** Claude Code 的上下文視窗有限，長對話會把視窗塞滿。`/compact` 讓 Claude 把之前的對話壓縮成摘要，騰出空間繼續聊。你也可以給它指令：

```
/compact 保留所有關於資料庫遷移的討論
```

**`/rewind` 很實用但很多人不知道。** 如果 Claude 改了一堆程式碼但你發現方向不對，`/rewind` 可以回退到之前的某個點，不用手動 git reset。

### 模型與推理

| 命令 | 說明 |
|------|------|
| `/model [model]` | 切換模型並儲存為新會話預設值；部分模型可用左右方向鍵調 effort |
| `/effort [level\|auto\|status\|ultracode [on\|off]]` | 設定推理力度：`low` 到 `xhigh`、`max`、`auto`；`status` 列印目前值；`ultracode` 開關 |
| `/advisor [fable\|opus\|sonnet\|模型 ID\|off]` | 啟用/關閉 advisor 工具 |
| `/fast [on\|off]` | 切換快速模式 |

**`/effort` 控制 Claude 思考的深度。** `low` 最快最便宜，適合簡單問答；`max` 最慢最貴但推理最深，適合複雜架構設計。`auto` 讓 Claude 自己判斷。日常開發用 `medium` 或 `high` 就夠了。

### 權限與設定

| 命令 | 說明 |
|------|------|
| `/permissions` | 管理 allow/ask/deny 規則、工作目錄與 auto mode 拒絕記錄。別名：`/allowed-tools` |
| `/config [key=value ...]` | 開啟設定介面；也可 `/config theme=dark` 直接設值（`-p` 可用）。別名：`/settings` |
| `/auto-mode-setup` | 從專案與最近會話草擬 `autoMode.environment` 條目 |
| `/update-config [request]` | 技能：用自然語言描述設定改動，Claude 編輯對應的 settings.json |
| `/login` / `/logout` | 登入 / 登出 |
| `/status` | 開啟設定介面的 Status 頁（版本、模型、帳號、連線） |
| `/sandbox` | 切換沙箱模式 |
| `/privacy-settings` | 檢視/更新隱私設定（Pro/Max/Ultra） |
| `/rate-limit-options` | 用量受限時的繼續選項（等待自動繼續、加額度、升級） |

### 記憶與上下文

| 命令 | 說明 |
|------|------|
| `/memory` | 編輯 CLAUDE.md 檔案，切換 auto-memory，檢視自動記憶條目 |
| `/context [all]` | 視覺化上下文使用情況（彩色網格） |
| `/init` | 初始化專案的 CLAUDE.md 指南 |
| `/insights` | 產生分析最近會話的 HTML 使用報告 |

**`/context` 幫你理解上下文還剩多少空間。** 它會用彩色網格顯示各部分內容佔比——系統提示詞、CLAUDE.md、對話歷史、工具輸出各佔了多少。快滿的時候就知道該 `/compact` 了。

### MCP 與整合

| 命令 | 說明 |
|------|------|
| `/mcp [reconnect (<server>\|all)\|enable\|disable [<server>\|all]]` | 管理 MCP 連線與 OAuth |
| `/ide` | 管理 IDE 整合 |
| `/chrome` | 設定 Claude in Chrome |
| `/claude-in-chrome [task]` | 技能：讓 Claude 在瀏覽器裡執行任務 |
| `/terminal-setup` | 設定終端鍵綁定（Shift+Enter 等） |

### 程式碼審查與 Diff

| 命令 | 說明 |
|------|------|
| `/diff` | 互動式 diff 檢視器，檢視未提交的變更和每輪 diff |
| `/code-review [low\|medium\|high\|xhigh\|max\|ultra] [--fix] [--comment] [--max-findings n\|all\|default] [pr#\|branch\|path]` | 技能：審查 diff、PR 或路徑；`ultra` 走雲端多代理。別名：`/review`、`/ship:review` |
| `/review [...]` | `/code-review` 的別名，參數相同 |
| `/simplify [target]` | 技能：四個 agent 並行找清理機會並修復 |
| `/security-review` | 分析目前分支相對 origin 預設分支的安全漏洞 |
| `/ultrareview [PR or branch]` | 雲端深度審查；首選寫法是 `/code-review ultra` |
| `/ship [level] [pr] [+bot]` | 技能：提交推送、開 PR、審查，並持續修復 CI 與評論 |
| `/steward [pr] [+bot]` | 技能：只看護已有 PR 並修復，不做首次審查 |
| `/claude-approvals [request]` | 技能：編輯/解釋 Claude Approvals 策略 |
| `/autofix-pr [prompt]` | 雲端會話監聽目前分支 PR，自動修 CI 與評論 |

**`/diff` 是提交前必看的。** 它不只是 `git diff`——它能按每輪對話顯示 Claude 做了哪些改動，方便你逐步審查。如果發現某輪改動有問題，直接 `/rewind` 回退到那輪之前。

### Agent 與並行

| 命令 | 說明 |
|------|------|
| `/agents` | 提示用 Claude 或直接編輯 `.claude/agents/` 管理子代理 |
| `/list-agents` | 列出可訊息的子代理、隊友與其他會話。別名：`/peers` |
| `/batch <instruction>` | 技能：編排大規模並行變更，每個 worktree 一個子代理 |
| `/background [prompt]` | 把目前會話分離為背景 Agent。別名：`/bg` |
| `/tasks` | 檢視/管理背景任務。別名：`/bashes` |
| `/stop` | 停止目前背景會話 |
| `/workflows` | 檢視工作流進度 |

**`/batch` 是處理大規模變更的利器。** 比如「給所有微服務新增健康檢查端點」——`/batch` 會把任務拆成 5-30 個單元，每個在獨立的 worktree 裡跑一個子代理並行處理。

### 技能與外掛

| 命令 | 說明 |
|------|------|
| `/skills` | 列出可用技能，可排序 token 佔用、切換可見性 |
| `/plugin [subcommand]` | 管理外掛 |
| `/reload-plugins [--force]` | 重新載入所有活躍外掛 |
| `/reload-skills` | 重新掃描技能目錄 |
| `/skill-doctor` | 檢視每個技能的上下文成本與使用頻率 |
| `/output-style [style]` | 列出/切換輸出風格 |
| `/claude-api [子命令]` | 載入 Claude API 與 Managed Agents 參考資料 |
| `/plugin-authoring` | 技能：寫 mod 的參考 |
| `/workflow-authoring` | 技能：寫動態工作流腳本的參考 |

### UI 與顯示

| 命令 | 說明 |
|------|------|
| `/theme` | 切換顏色主題（auto、明暗、色盲友善、ANSI、自訂） |
| `/tui [classic\|fullscreen]` | 設定終端 UI 渲染器並重新啟動 |
| `/focus` | 專注檢視：只保留最後一條 prompt、工具摘要與最終回覆 |
| `/color [color\|default]` | 設定提示列顏色 |
| `/scroll-speed` | 調整滑鼠滾輪速度（僅 fullscreen） |
| `/statusline` | 設定狀態列，無參數時自動從 shell prompt 產生 |
| `/keybindings` | 開啟鍵盤快速鍵設定檔 |
| `/powerup` | 透過互動式課程探索功能 |
| `/voice [hold\|tap\|off]` | 語音輸入開關與模式 |

### 輔助命令

| 命令 | 說明 |
|------|------|
| `/btw [question]` | 旁問，不進入對話歷史；不提問時顯示最近一次旁問 |
| `/goal [condition\|clear]` | 設定目標，Claude 會持續工作直到條件滿足 |
| `/plan [description]` | 進入計畫模式，可帶任務描述 |
| `/loop [interval] [prompt]` | 技能：循環執行 prompt，省略間隔由 Claude 自訂節奏 |
| `/schedule [description]` | 雲端的排程任務（原 routines）。別名：`/routines` |

**`/btw` 的使用場景：** 你在讓 Claude 重構程式碼，突然想問個不相關的問題。用 `/btw` 問，不會污染目前對話的上下文。

**`/goal` 很強大：** 比如 `/goal 所有测试通过`，Claude 會自動執行測試、分析失敗原因、修復程式碼、再執行測試，循環直到全部通過。

### 內容與設計（技能）

| 命令 | 說明 |
|------|------|
| `/artifacts` | 列出你的 artifacts，附到會話、開啟或複製連結 |
| `/artifact-capabilities` | 技能：artifact 可用的執行階段能力 |
| `/artifact-diagramming` | 技能：artifact 內嵌 SVG 圖表規範 |
| `/design [brief]` | 技能：在畫布上出 UI mockup、落地頁或海報 |
| `/design-login` | 授權 `/design-sync` 的 design-system 存取 |
| `/design-sync [hint]` | 技能：把儲存庫的 React 設計系統發布到 claude.ai |
| `/slides [brief]` | 技能：產生 Claude Slides 簡報 |
| `/whiteboard [brief]` | 技能：產生 Claude Whiteboards 白板 |
| `/motion [brief]` | 技能：產生 Claude Motion 動畫 |
| `/dataviz [request]` | 技能：圖表/儀表板設計規範 |
| `/deep-research <question>` | 工作流：多路搜尋、交叉核對並輸出附引用報告 |

### 其他

| 命令 | 說明 |
|------|------|
| `/help` | 顯示說明和可用命令 |
| `/usage` | 檢視會話費用、方案用量、活動統計。別名：`/cost`、`/stats` |
| `/usage-credits` | 設定/申請用量額度 |
| `/copy [N]` | 複製第 N 條最近的助手回覆到剪貼簿 |
| `/add-dir <path>` | 新增工作目錄 |
| `/cd <path>` | 切換會話的工作目錄 |
| `/run` | 技能：啟動並驅動專案應用程式檢視效果 |
| `/verify` | 技能：透過建置和執行確認程式碼變更有效 |
| `/run-skill-generator` | 技能：為 `/run` 和 `/verify` 產生專案層級技能 |
| `/heapdump` | 寫入 JavaScript 堆積快照，用於記憶體診斷 |
| `/release-notes` | 在互動式版本選擇器中檢視更新日誌 |
| `/radio` | 開啟 Claude FM lo-fi 電台 |
| `/stickers` | 訂購 Claude Code 貼紙 |
| `/mobile` | 顯示行動端 App QR code。別名：`/ios`、`/android` |
| `/desktop` | 在桌面端 App 繼續會話。別名：`/app` |
| `/upgrade` | 開啟升級頁面 |
| `/passes` | 分享一週免費 Claude Code |
| `/remote-control` | 讓會話可被遠端控制。別名：`/rc` |
| `/remote-env` | 選擇雲端 Agent 的預設環境 |
| `/web-setup` | 連接 GitHub 帳號到 Web 版 Claude Code |
| `/install-github-app` | 為儲存庫安裝 Claude GitHub App，可順帶設定 GitHub Actions |
| `/install-slack-app` | 安裝 Claude Slack App |
| `/setup-bedrock` | 設定 Amazon Bedrock |
| `/setup-vertex` | 設定 Google Cloud Agent Platform（原 Vertex AI） |
| `/hooks` | 檢視 Hooks 設定 |
| `/fewer-permission-prompts` | 掃描歷史記錄，把常用工具加入允許清單 |
| `/debug [description]` | 技能：啟用除錯日誌並排查問題 |
| `/doctor [prompt-audit [path]]` | 技能：診斷安裝、設定與 CLAUDE.md 問題並修復。別名：`/checkup` |
| `/feedback [report]` | 提交產品意見回饋 |
| `/bug [report]` | 回報 bug 或分享對話，提交前有確認頁。別名：`/share` |
| `/team-onboarding` | 產生團隊入職指南 |

> **已移除**：`/ultraplan`（改用 plan mode）、`/vim`（改用 `/config` → Editor mode）、`/pr-comments`（直接讓 Claude 看 PR 評論）。

---

## CLI 旗標

啟動 `claude` 時傳入的參數。

### 工作階段控制

| 旗標 | 說明 |
|------|------|
| `--continue`, `-c` | 載入目前目錄最近一次對話；跳過 `-p`/SDK/`/loop` 工作階段，`-p --continue` 才包含它們 |
| `--resume`, `-r` | 依 ID、名稱或 `.jsonl` 轉錄路徑恢復，或開啟選擇器；執行中的背景工作階段會經 attach 接入 |
| `--fork-session` | 恢復時建立新工作階段 ID 而不是沿用原工作階段 |
| `--session-id` | 使用指定工作階段 ID（必須是合法 UUID） |
| `--name`, `-n` | 設定工作階段顯示名稱 |
| `--from-pr` | 恢復與指定 PR 關聯的工作階段，接受 PR 編號、GitHub/GitLab/Bitbucket URL |
| `--teleport` | 在本機終端機恢復雲端工作階段 |
| `--cloud` | 建立雲端工作階段，或把訊息排入既有雲端工作階段；`--remote` 是它的廢棄別名 |
| `--desktop` | 在桌面 App 開啟目前目錄並結束，不啟動終端機工作階段（v2.1.285+） |
| `--autocompact <auto\|tokens>` | 本次工作階段的自動壓縮閾值，例如 `--autocompact 500k`（v2.1.221+） |
| `--bg`, `--background` | 作為背景 Agent 啟動，立即返回；可搭配 `--exec` 執行 shell |
| `--exec` | 以 PTY 背景工作執行 shell 命令（搭配 `--bg`） |

### 模型與推理

| 旗標 | 說明 |
|------|------|
| `--model` | 設定模型：`sonnet`、`opus`、`haiku`、`fable` 或完整模型 ID |
| `--effort` | 推理力度：`low`、`medium`、`high`、`xhigh`、`max` |
| `--advisor <model>` | 啟用伺服器端 advisor：`opus`、`sonnet`、`fable` 或模型 ID |
| `--fallback-model` | 主模型過載時的降級鏈（以逗號分隔） |

### 權限

| 旗標 | 說明 |
|------|------|
| `--permission-mode` | 權限模式：`default`（別名 `manual`）、`acceptEdits`、`plan`、`auto`、`dontAsk`、`bypassPermissions` |
| `--dangerously-skip-permissions` | 等同於 `--permission-mode bypassPermissions` |
| `--allow-dangerously-skip-permissions` | 把 `bypassPermissions` 加入 Shift+Tab 循環 |
| `--allowedTools`, `--allowed-tools` | 無需提示即可執行的工具（支援規則比對）；要限制可用工具請改用 `--tools` |
| `--disallowedTools` | 拒絕規則；裸工具名稱直接從上下文移除 |
| `--tools` | 限制可用的內建工具：`"Bash,Edit,Read"`，`""` 關閉全部，`default` 使用預設集 |
| `--permission-prompt-tool` | 非互動模式下處理權限提示的 MCP 工具 |
| `--permission-prompts <host\|none>` | print 模式下由誰回答權限提示；`none` 表示無人可答時直接拒絕（v2.1.259+） |

### 系統提示詞

| 旗標 | 說明 |
|------|------|
| `--system-prompt` | 取代整個系統提示詞 |
| `--system-prompt-file` | 以檔案內容取代系統提示詞 |
| `--append-system-prompt` | 在預設系統提示詞末尾附加內容 |
| `--append-system-prompt-file` | 附加檔案內容到系統提示詞 |
| `--system-prompt-snapshot <on\|off>` | `off` 每次請求重建系統提示詞；預設 `on`，沿用工作階段首次請求記錄的版本（v2.1.257+） |
| `--exclude-dynamic-system-prompt-sections` | 把機器相關的部分移到第一條使用者訊息（提升快取命中率） |

### 輸出格式

| 旗標 | 說明 |
|------|------|
| `--print`, `-p` | Print 模式，不進入互動 |
| `--output-format` | 輸出格式：`text`、`json`、`stream-json` |
| `--input-format` | 輸入格式：`text`、`stream-json` |
| `--json-schema` | 依 JSON Schema 驗證輸出（僅 print 模式） |
| `--verbose` | 詳細日誌，完整逐輪輸出 |
| `--prompt-suggestions` | 每輪結束後輸出 prompt 建議（需 `stream-json` + `--verbose`） |

### MCP 設定

| 旗標 | 說明 |
|------|------|
| `--mcp-config` | 從 JSON 檔案或字串載入 MCP 伺服器 |
| `--strict-mcp-config` | 只用 `--mcp-config` 指定的伺服器，忽略其他所有 |

### Agent 與子代理

| 旗標 | 說明 |
|------|------|
| `--agent` | 指定工作階段的 Agent |
| `--agents` | 透過 JSON 動態定義自訂子代理；與 `-p` 搭配時也可以是 JSON 檔案路徑（v2.1.281+） |
| `--append-subagent-system-prompt` | 附加文字到每個子代理的系統提示詞末尾（僅 `-p`，v2.1.205+） |
| `--append-subagent-system-prompt-file` | 從檔案附加子代理系統提示詞（僅 `-p`，v2.1.261+） |
| `--forward-subagent-text` | 在串流輸出中保留前景子代理的文字/思考區塊（需 print + stream-json） |
| `--teammate-mode` | Agent 團隊顯示：`in-process`（預設）、`auto`、`tmux`、`iterm2` |

### 目錄與檔案

| 旗標 | 說明 |
|------|------|
| `--add-dir` | 新增額外的工作目錄 |
| `--worktree`, `-w` | 在隔離的 git worktree 中啟動 |
| `--tmux` | 為 worktree 建立 tmux 工作階段（需 `--worktree`） |

### 偵錯

| 旗標 | 說明 |
|------|------|
| `--debug` | 啟用偵錯模式，支援類別篩選：`--debug='api,hooks'`、`--debug='!statsig'`；篩選只在 `=` 形式下生效 |
| `--debug-file <path>` | 把偵錯日誌寫入指定檔案，隱含開啟偵錯 |
| `--safe-mode` | 停用所有自訂設定啟動（排障用） |
| `--bare` | 最小模式：跳過 hooks、skills、外掛、MCP、memory、CLAUDE.md 的自動探索 |
| `--restricted` | 受限模式：移除 WebFetch 與執行類內建工具，只載入託管設定和 `--settings`（v2.1.248+） |
| `--ax-screen-reader` | 螢幕閱讀器友善輸出，強制經典轉譯器（v2.1.181+） |
| `--init` | 執行 Setup hooks 的 `init` matcher（僅 print 模式） |
| `--init-only` | 執行 Setup 和 SessionStart hooks 後結束 |
| `--maintenance` | 執行 Setup hooks 的 `maintenance` matcher（僅 print 模式） |

### 設定

| 旗標 | 說明 |
|------|------|
| `--settings` | 指向 settings JSON 檔案或內嵌 JSON 字串；檔案不超過 2 MiB，多數清單鍵與檔案設定合併 |
| `--setting-sources` | 以逗號分隔的設定來源：`user`、`project`、`local` |
| `--plugin-dir` | 從目錄或 `.zip` 載入外掛，可重複；也支援傳入一個外掛目錄（v2.1.265+） |
| `--plugin-url` | 從 URL 拉取外掛 `.zip` |
| `--disable-slash-commands` | 停用所有技能和命令 |

### Hooks 與事件

| 旗標 | 說明 |
|------|------|
| `--include-hook-events` | 輸出中包含所有 hook 生命週期事件（需 `stream-json`） |
| `--include-partial-messages` | 包含部分串流事件（需 `--print` + `stream-json`） |
| `--replay-user-messages` | 在 stdout 上重新傳送 stdin 的使用者訊息 |

### 遠端與 Web

| 旗標 | 說明 |
|------|------|
| `--remote` | `--cloud` 的廢棄別名，行為與它一致 |
| `--remote-control`, `--rc` | 啟用 Remote Control 的互動工作階段 |
| `--remote-control-session-name-prefix <prefix>` | 自動產生 Remote Control 工作階段名稱的前綴（預設主機名稱） |
| `--channels` | 監聽哪些 MCP 伺服器的通道通知（研究預覽） |
| `--dangerously-load-development-channels` | 載入不在允許清單裡面的開發通道，本機偵錯用 |

### 瀏覽器整合

| 旗標 | 說明 |
|------|------|
| `--chrome` | 啟用 Chrome 整合 |
| `--no-chrome` | 停用 Chrome 整合 |
| `--ide` | 啟動時自動連線可用的 IDE |

### 自架環境

| 旗標 | 說明 |
|------|------|
| `--environment <environment-id>` | 在指定自架環境（ID 以 `ccpool_` 開頭）裡建立雲端工作階段（v2.1.224+） |
| `--ref <branch>` | 搭配 `--environment`，以指定分支為基準建立工作階段 |
| `--correlation-id <id>` | 搭配 `--environment`，把 ID 傳給 `spawn-runner` hook |
| `--metadata <key=value>` | 搭配 `--environment`，為工作階段加上標籤，可重複 |

### 其他

| 旗標 | 說明 |
|------|------|
| `--version`, `-v` | 輸出版本號 |
| `--betas` | API 請求的 beta header（僅 API key 使用者） |
| `--max-turns` | 限制 Agent 輪次（僅 print 模式） |
| `--max-budget-usd` | 達到成本估算上限後停止（僅 print 模式；估算可能低於帳單，建議留餘量） |
| `--no-session-persistence` | 停用工作階段持久化（僅 print 模式） |

> 已移除：`--enable-auto-mode`（v2.1.111 起用 `--permission-mode auto`）。

### 常用組合

```bash
# 用 Sonnet 模型快速問答
claude -p "解釋 TCP 三次握手" --model sonnet

# 非互動模式，輸出 JSON
claude -p "分析這段程式碼" --output-format json

# 背景啟動，自動批准檔案編輯
claude --bg --permission-mode acceptEdits

# 自訂系統提示詞 + 指定模型
claude --system-prompt "你是一個 Python 專家" --model opus

# CI 中使用，跳過權限提示
claude -p "檢查程式碼風格" --permission-mode bypassPermissions

# 從 PR 恢復工作階段
claude --from-pr 123
```

---

## 鍵盤快速鍵

### 通用控制

| 快速鍵 | 說明 |
|--------|------|
| `Ctrl+C` | 中斷；閒置時第一次清空輸入，第二次退出 |
| `Ctrl+D` | 退出（800ms 內按兩次）；輸入框有字時刪除後一個字元 |
| `Ctrl+G` 或 `Ctrl+X Ctrl+E` | 在預設編輯器中開啟 |
| `Ctrl+L` | 重繪螢幕 |
| `Ctrl+O` | 切換轉錄檢視器 |
| `Ctrl+R` | 反向搜尋命令歷史 |
| `Ctrl+V` / `Cmd+V` / `Alt+V` | 從剪貼簿貼上圖片 |
| `Ctrl+B` | 把執行中的任務移到背景 |
| `Ctrl+T` | 切換任務清單 |
| `Ctrl+X Ctrl+K` | 3 秒內按兩次，停止所有背景子代理 |
| `Ctrl+S` | 暫存 / 恢復提示詞 |
| `Ctrl+Enter` 或 `Ctrl+X Ctrl+S` | 傳送排隊中的訊息（v2.1.275+） |
| `Esc` | 中斷 Claude，或關閉對話框；權限提示中等同 No |
| `Esc` + `Esc` | 清空草稿並存入歷史；輸入為空時開啟 rewind 選單 |
| `Shift+Tab` | 循環切換權限模式（Windows 無 VT 輸入時用 `Alt+M`） |
| `Alt+P` | 切換模型 |
| `Alt+T` | 切換擴展推理（5.5 系與 Fable 不支援） |
| `Alt+O` | 切換快速模式 |
| `Left/Right` | 在對話框分頁之間切換 |
| `Up/Down` 或 `Ctrl+P`/`Ctrl+N` | 移動游標或瀏覽命令歷史 |

### 文字編輯

| 快速鍵 | 說明 |
|--------|------|
| `Ctrl+A` | 游標移到行首 |
| `Ctrl+E` | 游標移到行尾 |
| `Ctrl+K` | 刪除到行尾 |
| `Ctrl+U` | 刪除到行首 |
| `Ctrl+W` | 刪除前一個單字 |
| `Alt+D` | 刪除後一個單字 |
| `Ctrl+Y` | 貼上已刪除的文字 |
| `Alt+Y`（在 Ctrl+Y 之後） | 循環貼上歷史 |
| `Alt+B` | 游標後移一個單字 |
| `Alt+F` | 游標前移一個單字 |
| `Ctrl+_` | 復原上一次編輯 |

### 多行輸入

| 方式 | 快速鍵 |
|------|--------|
| 快速換行 | `\` + `Enter` |
| Option 鍵 | `Option+Enter` |
| Shift | `Shift+Enter` |
| 控制序列 | `Ctrl+J` |
| 貼上模式 | 直接貼上多行文字 |

### 快捷前綴

| 前綴 | 說明 |
|------|------|
| `/` 開頭 | 輸入斜線命令 |
| `!` 開頭 | Shell 模式，直接執行命令 |
| `@` | 檔案路徑自動補全 |

### 轉錄檢視器（Ctrl+O 開啟後）

| 快速鍵 | 說明 |
|--------|------|
| `?` | 切換快速鍵說明（全螢幕） |
| `{` / `}` | 跳到上一個/下一個使用者 prompt |
| `Ctrl+E` | 切換顯示全部內容 |
| `[` | 把對話寫入終端機 scrollback |
| `v` | 把對話寫入暫存檔並在編輯器中開啟 |
| `q`、`Ctrl+C`、`Esc` | 退出轉錄檢視 |

### 語音輸入

| 方式 | 說明 |
|------|------|
| 長按或點按 `Space` | 聽寫提示詞（模式由 `/voice hold\|tap` 決定） |
| `/voice off` | 關閉語音輸入 |

---

## 權限模式

Claude Code 有 6 種權限模式。`default` 有一個 `manual` 別名，在 CLI 各處等價；設定檔裡仍然寫 `default`。

| 模式 | 狀態列 | 免詢問範圍 |
|------|--------|-----------|
| `default`（別名 `manual`） | `⏸ manual mode on` | 工作目錄內讀取 + 免批准動作 |
| `acceptEdits` | `⏵⏵ accept edits on` | 讀取、編輯、目錄內檔案操作 |
| `plan` | `⏸ plan mode on` | 唯讀；shell 命令交給分類器判斷 |
| `auto` | `⏵⏵ auto mode on` | 全部工具，分類器逐條審查 |
| `dontAsk` | `⏵⏵ don't ask on` | 預先批准的工具 + 目錄內讀取，其餘拒絕 |
| `bypassPermissions` | `⏵⏵ bypass permissions on` | 全部，只應在隔離容器/VM 裡用 |

**`Shift+Tab` 迴圈的規則**：從 `auto` 起第一次按回到 `default`；預設鏈是 `default → acceptEdits → plan`；啟用的可選模式排在 `plan` 之後（`bypassPermissions` 在前、`auto` 在後）。`bypassPermissions` 必須在啟動時啟用（`--permission-mode`、兩個 skip 旗標或 `defaultMode`），工作階段中途不能臨時切進去。

**auto 模式**：v2.1.283 起就是互動式終端與 VS Code 的起始模式，不再是研究預覽。分類器預設 Sonnet 5，可依組織設定調整；分類器請求可能產生費用。

**什麼時候用什麼模式？**

- **日常開發**：`default` 或 `acceptEdits`
- **讓 Claude 自己跑**：`auto`（分類器會審查，但仍建議搭配測試和隔離環境）
- **只想看方案不動程式碼**：`plan`
- **CI/腳本**：`bypassPermissions`（搭配 `--allowedTools` 限制範圍，且只在容器裡用）

在 settings 中可以停用特定模式：

```json
{
  "permissions": {
    "disableBypassPermissionsMode": "disable",
    "disableAutoMode": "disable"
  }
}
```

---

## 設定系統

### 設定優先順序（從高到低）

1. **受管理設定**（`managed-settings.json`、`managed-settings.d/*.json`、MDM/OS 原則、server-managed）
2. **命令列 `--settings`**（僅本次工作階段；不能覆寫受管理鍵）
3. **本機專案設定**（`.claude/settings.local.json`，gitignore）
4. **共用專案設定**（`.claude/settings.json`，提交到 git）
5. **使用者設定**（`~/.claude/settings.json`）

幾個容易忽略的規則：

- `--model`、`--effort`、`/model` 這類單鍵 flag 不構成獨立一層，依各自的鍵規則覆寫；`--model`、`/model` 又會覆寫 `ANTHROPIC_MODEL`。
- 環境變數也不構成一層：`ANTHROPIC_MODEL` 覆寫檔案裡的 `model`，`ANTHROPIC_DEFAULT_MODEL` 只在沒有任何檔案設定 `model` 時生效，`CLAUDE_CODE_EFFORT_LEVEL` 覆寫 `--effort` 與 `/effort`。
- 清單鍵（如 `permissions.allow`）會合併而不是整份取代；`fallbackModel`、`modelPicker`、`availableModels` 等例外則整份取值。
- settings 是嚴格 JSON：註解和尾逗號都會報錯。檔案會被監視，多數變更無需重新啟動；`/status` 的 `Setting sources` 行會顯示實際載入來源。

### 設定檔位置

| 作用域 | 路徑 | 共用？ |
|--------|------|--------|
| 使用者 | `~/.claude/settings.json`、`~/.claude/CLAUDE.md`、`~/.claude/rules/`、`~/.claude.json` | 僅自己 |
| 專案（共用） | `.claude/settings.json`、`./CLAUDE.md` 或 `./.claude/CLAUDE.md`、`.mcp.json` | 團隊透過 git |
| 專案（本機） | `.claude/settings.local.json`、`./CLAUDE.local.md` | 僅自己（gitignore） |
| 受管理 | macOS `/Library/Application Support/ClaudeCode/managed-settings.json`（同目錄還有 `managed-settings.d/`、`managed-mcp.json`、受管理 `CLAUDE.md`）；Linux `/etc/claude-code/`；Windows `C:\Program Files\ClaudeCode\`（不讀 `ProgramData`） | 所有使用者 |

`~/.claude.json` 儲存帳號、MCP 與各專案狀態；用 `CLAUDE_CONFIG_DIR` 可以整體變更設定目錄。

### 關鍵設定項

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

### CLAUDE.md 檔案體系

| 作用域 | 路徑 | 說明 |
|--------|------|------|
| 使用者 | `~/.claude/CLAUDE.md`、`~/.claude/rules/*.md` | 全域指令 |
| 專案（共用） | `./CLAUDE.md` 或 `./.claude/CLAUDE.md`、`.claude/rules/*.md` | 團隊共用 |
| 專案（本機） | `./CLAUDE.local.md` | 個人指令（gitignore） |
| 子目錄 | `sub/CLAUDE.md`、`sub/CLAUDE.local.md` | 讀到該目錄檔案時才載入 |
| 受管理 | 系統目錄的 `CLAUDE.md`，或 `managed-settings.json` 的 `claudeMd` 鍵 | 組織原則 |

- 啟動時載入目前工作目錄**及其每一級上層目錄**的 `CLAUDE.md`，內容會拼接而不是覆寫；同目錄下 `CLAUDE.local.md` 排在 `CLAUDE.md` 之後。
- `@path/to/file` 匯入最多 4 跳；相對路徑相對於引用它的檔案，空格要轉義，程式碼區塊裡的 `@` 不生效。
- 單一 `CLAUDE.md` 超過 4 MiB 會整份略過；建議每份控制在 200 行內。
- 沒有 `CLAUDE.md` 時可回退到 `AGENTS.md`，由 `/config` 的 Project instructions 決定讀取策略。
- `.claude/rules/*.md` 仍有效：帶 `paths` frontmatter 的規則在符合的檔案被讀寫時載入，不帶 `paths` 的則在啟動時即載入。

---

## 記憶系統

### CLAUDE.md（使用者手寫）

你撰寫的指令檔案，Claude 每次啟動都會讀取：目前目錄及各級父目錄的 `CLAUDE.md` 全部串接，子目錄中的則按需載入。適合放置專案約定、編碼規範、架構說明。

### Auto Memory（Claude 自動寫入）

Claude 在對話中學到的資訊會自動存到 `~/.claude/projects/<project>/memory/` 目錄下。`<project>` 由 git 儲存庫衍生，同一儲存庫的所有 worktree 和子目錄共用：

- `MEMORY.md` 是索引檔案，工作階段啟動時載入前 **200 行或 25KB**（先到者為準）
- 主題檔案不會在工作階段啟動時載入，由 Claude 按需讀取
- 本機工作階段預設開啟；自架環境（非 Claude Tag）預設關閉
- 透過 `/memory` 或 `autoMemoryEnabled` 切換；可按專案在專案 settings 裡設定 `false`
- 環境變數 `CLAUDE_CODE_DISABLE_AUTO_MEMORY=1` 關閉，`=0` 強制開啟
- `autoMemoryDirectory` 可變更儲存路徑（絕對路徑或以 `~/` 開頭）
- 記憶檔案不受 `cleanupPeriodDays` 清理，也不會跨機器或同步到雲端環境

主工作階段的 auto memory 不會載入子代理，fork 出來的子代理例外。

---

## MCP 整合

### 設定方式

1. `claude mcp add --transport http <name> <url>`、`--transport sse`、`--transport stdio <name> -- <cmd>`；`--scope local|project|user`
2. `claude mcp add-json <name> '<json>'`
3. 專案根目錄 `.mcp.json`（`mcpServers` 鍵，`type` 支援 `http`/`sse`/`ws`/`stdio`）
4. `~/.claude.json`（local 作用域在專案路徑下，user 作用域全域）
5. 工作階段層級：`--mcp-config`，搭配 `--strict-mcp-config` 時只載入它傳入的伺服器
6. 外掛內建的 `.mcp.json`，以及 claude.ai connectors

同名伺服器只連一次，整條定義不合併。作用域優先順序：Local → Project → User → 外掛 → connectors；託管 `managedMcpServers` 高於全部。

### 核准與開關

| 設定鍵 | 作用 |
|---|---|
| `enableAllProjectMcpServers` | 自動核准全部 `.mcp.json` 伺服器 |
| `enabledMcpjsonServers` / `disabledMcpjsonServers` | 依名稱核准/拒絕 `.mcp.json` 伺服器 |
| `disabledMcpServers` / `enabledMcpServers` | `/mcp` 面板的啟停狀態（寫入 `~/.claude.json`） |
| `allowedMcpServers` / `deniedMcpServers` / `managedMcpServers` | 託管策略 |

### MCP 權限規則

```
mcp__<server>__<tool>   # 單一工具，allow/deny 都用這個全名
mcp__<server>           # 整台伺服器（主要用於 deny）
```

- 外掛內伺服器命名為 `mcp__plugin_<plugin>_<server>__<tool>`，非 `[A-Za-z0-9_-]` 字元替換為 `_`。
- allow 規則不要帶 `ruleContent`，帶了不會符合任何呼叫。
- 工具全名超過 128 字元時不會傳給 Claude。

### MCP Prompts 作為指令

MCP 伺服器暴露的 prompts 會出現在 `/` 選單（形如 `/server:prompt (MCP)`），執行時寫成 `/mcp__<server>__<prompt>`，參數依空白切分：

```
/mcp__github__pr_review 456
```

### 驗證

| 指令 / 入口 | 作用 |
|---|---|
| `claude mcp login <name>` | 在 shell 裡走 OAuth，`--no-browser` 列印授權 URL |
| `claude mcp logout <name>` | 清除已存憑證 |
| `claude mcp reset-project-choices` | 重設 `.mcp.json` 專案的核准記錄 |
| `/mcp` 面板 | Reconnect、Disable、Clear authentication、Re-authenticate |

---

## Hooks 系統

Hooks 讓你在 Claude Code 的生命週期事件中插入自訂邏輯。目前有 **34 個事件**和 **5 種 hook 類型**。

### 事件分組

| 類別 | 事件 |
|---|---|
| 工作階段 | `SessionStart`、`Setup`、`SessionEnd` |
| 提示與技能 | `UserPromptSubmit`、`UserPromptExpansion`、`PreSkillShellCommand`、`MessageDisplay` |
| 工具迴圈 | `PreToolUse`、`PermissionRequest`、`PermissionDenied`、`PostToolUse`、`PostToolUseFailure`、`PostToolBatch` |
| 子代理與任務 | `SubagentStart`、`SubagentStop`、`TaskCreated`、`TaskCompleted`、`TeammateIdle` |
| 回合 | `Stop`、`StopFailure` |
| 環境與設定 | `InstructionsLoaded`、`ConfigChange`、`CwdChanged`、`DirectoryAdded`、`FileChanged`、`Notification` |
| 工作樹 | `WorktreeCreate`、`WorktreeRemove` |
| 壓縮 | `PreCompact`、`PostCompact` |
| 模型 | `PreModelSwitch`、`PostModelSwitch` |
| MCP 互動 | `Elicitation`、`ElicitationResult` |

### 常用事件的 matcher

| 事件 | matcher 過濾 | 取值範例 |
|------|-------------|---------|
| `PreToolUse` / `PostToolUse` / `PostToolUseFailure` / `PermissionRequest` / `PermissionDenied` | 工具名稱 | `Bash`、`Edit\|Write`、`mcp__.*` |
| `SessionStart` | 啟動方式 | `startup`、`resume`、`clear`、`compact`、`fork` |
| `SessionEnd` | 結束原因 | `clear`、`resume`、`logout`、`prompt_input_exit`、`other` |
| `SubagentStart` / `SubagentStop` | Agent 類型 | `general-purpose`、`Explore`、`Plan`、自訂名稱 |
| `PreCompact` / `PostCompact` | 觸發方式 | `manual`、`auto` |
| `Setup` | CLI 旗標 | `init`、`maintenance` |

`Stop`、`UserPromptSubmit`、`PostToolBatch`、`TaskCreated`、`TaskCompleted`、`TeammateIdle`、`WorktreeCreate`、`WorktreeRemove`、`MessageDisplay` 不支援 matcher，寫了也會被忽略。

matcher 本身有三條規則：`*`、空字串或省略表示全部；只含英數字和 `_-.|,` 時按精確字串或 `|`/`,` 清單比對；含其他字元時按 JS 非錨定正規表示式處理（`Edit.*` 會命中 `NotebookEdit`）。

### Hook 類型

| 類型 | 說明 |
|------|------|
| `command` | 執行 shell 指令，stdin 接收 JSON，透過結束碼和 stdout 回傳 |
| `http` | 將 JSON POST 到 `url`，回應內容依相同的 JSON 格式解析 |
| `mcp_tool` | 呼叫 MCP 伺服器上的工具，其文字輸出視同 command 的 stdout |
| `prompt` | 將單輪提示交給模型判斷，模型回傳 JSON 決策 |
| `agent` | 啟動一個子代理驗證條件（實驗性，介面可能變動） |

### 結束碼

| 結束碼 | 意義 | 行為 |
|--------|------|------|
| 0 | 成功 | 套用 stdout 裡的 JSON 欄位，動作繼續 |
| 2 | 阻斷錯誤 | 在可阻斷事件上停止動作，stderr 作為理由交給 Claude |
| 其他（含 1） | 非阻斷錯誤 | 動作照常執行，只在轉錄裡顯示 hook error |

`PreToolUse` 能阻斷工具呼叫，`Stop` / `SubagentStop` 能阻止停止，`PreCompact` 能阻止壓縮；`PostToolUse` 只把 stderr 回饋給 Claude；`PermissionRequest` 不看結束碼，必須在 JSON 裡回傳 `decision`。

### 設定位置

設定寫在 JSON 設定檔的 `hooks` 鍵下，按 `hooks → 事件名 → matcher 组 → handler` 四層組織。可放 `~/.claude/settings.json`、`.claude/settings.json`、`.claude/settings.local.json`、受管設定、外掛 `hooks/hooks.json`，也可寫在技能或子代理的 frontmatter 裡。`disableAllHooks` 全域關閉，`allowManagedHooksOnly` 只允許受管 hooks。

---

## 子代理

### 內建子代理

| 名稱 | 用途 |
|------|------|
| `Explore` | 程式碼庫探索，帶 Bash 與 MCP，但不含 Edit/Write |
| `Plan` | 計畫模式下的唯讀調研 |
| `general-purpose` | 全部子代理可用工具，複雜多步任務 |
| `claude` | 備援代理，背景工作階段的預設代理 |
| `statusline-setup` | 設定 `/statusline` |
| `claude-code-guide` | 回答 Claude Code 功能問題 |
| `web-fetch` | 讀取網頁 |

### 自訂子代理

在 `.claude/agents/<name>.md`（專案）或 `~/.claude/agents/`（使用者）中定義。同名時優先順序：託管設定 > `--agents` JSON > 專案目錄 > 使用者目錄 > 外掛。

```yaml
---
name: code-reviewer
description: 程式碼審查 Agent，在提交前檢查 diff
tools: Read, Grep, Glob
model: sonnet
effort: high
permissionMode: plan
---

你是一個程式碼審查專家。檢查程式碼品質問題並給出改進建議。
```

常用 frontmatter 欄位：

| 欄位 | 說明 |
|------|------|
| `name` / `description` | 必填；`name` 不含 `:`，Claude 靠 `description` 決定何時委派 |
| `tools` | 允許的工具，逗號分隔或 YAML 列表；省略則繼承全部 |
| `disallowedTools` | 從繼承列表中移除 |
| `model` | `sonnet`、`opus`、`haiku`、`fable`、完整 ID 或 `inherit` |
| `permissionMode` | `default`、`acceptEdits`、`auto`、`dontAsk`、`bypassPermissions`、`plan` |
| `maxTurns` / `effort` | 最大回合數 / 推理力度 |
| `background` / `isolation` | 常駐背景 / `worktree` 隔離 |
| `skills` / `mcpServers` | 預載技能 / 追加 MCP 伺服器 |

### 權限規則

```
Agent(Explore)              # 匹配 Explore 子代理
Agent(my-custom-agent)      # 匹配自訂子代理
Agent                       # 允許任意子代理
```

`Task(...)` 是 `Agent(...)` 的舊別名，仍然可用。注意子代理 frontmatter 裡用的是 `tools`，不是技能裡的 `allowed-tools`。

### 平行模式

| 方式 | 說明 |
|------|------|
| `/batch` | 把任務拆成 5-30 個單元，每個 worktree 一個子代理平行跑 |
| `/subtask` | 產生繼承完整對話的背景子代理，結果回到目前工作階段 |
| `/fork` | 把目前對話複製成獨立的背景工作階段 |
| `/background` | 把整個工作階段分離為背景 Agent |
| `claude agents` | Agent 檢視，監控平行工作階段 |

預設可同時執行 20 個以上子代理，上限用 `CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS` 調整。

---

## 環境變數

| 變數 | 用途 |
|------|------|
| `ANTHROPIC_API_KEY` | API Key 認證；設定後覆蓋訂閱，`-p` 恆使用 |
| `ANTHROPIC_AUTH_TOKEN` | 自訂 `Authorization: Bearer <值>` |
| `ANTHROPIC_BASE_URL` | 改 API 端點（代理或閘道） |
| `CLAUDE_CODE_OAUTH_TOKEN` | claude.ai OAuth token，替代 `/login` |
| `ANTHROPIC_MODEL` | 覆蓋 `model` 設定，優先於檔案 |
| `ANTHROPIC_DEFAULT_MODEL` | 新工作階段預設模型（v2.1.236+） |
| `ANTHROPIC_DEFAULT_OPUS_MODEL` / `SONNET` / `HAIKU` | 各別名指向的模型 ID |
| `CLAUDE_CONFIG_DIR` | 改設定目錄（預設 `~/.claude`） |
| `CLAUDE_CODE_DISABLE_AUTO_MEMORY` | `1` 關閉自動記憶，`0` 強制開啟 |
| `CLAUDE_CODE_PROJECT_DIR_NAME` | 指定 `projects/` 下的目錄名稱 |
| `CLAUDE_CODE_ADDITIONAL_DIRECTORIES_CLAUDE_MD` | `1` 時也載入 `--add-dir` 目錄的 CLAUDE.md |
| `DISABLE_AUTO_COMPACT` | `1` 關閉自動壓縮，`/compact` 仍可用 |
| `CLAUDE_CODE_EFFORT_LEVEL` | 覆蓋 `--effort`、`/effort` 與設定 |
| `MAX_THINKING_TOKENS` | 固定思考預算；`0` 在 Anthropic API 上關閉（部分新模型不可關） |
| `CLAUDE_CODE_DISABLE_THINKING` | `1` 請求裡不帶 `thinking` 參數 |
| `CLAUDE_CODE_MAX_OUTPUT_TOKENS` | 多數請求的輸出 token 上限 |
| `CLAUDE_AUTO_BACKGROUND_TASKS` | `1` 強制把長任務轉背景 |
| `CLAUDE_CODE_DISABLE_BACKGROUND_TASKS` | `1` 移除背景任務與 `Ctrl+B` |
| `CLAUDE_CODE_MCP_AUTO_BACKGROUND_MS` | MCP 呼叫轉背景的閾值，預設 120000，`0` 關閉 |
| `CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS` | 同時執行的子代理上限 |
| `BASH_DEFAULT_TIMEOUT_MS` / `BASH_MAX_TIMEOUT_MS` | Bash 預設/最大逾時（120000 / 600000） |
| `CLAUDE_CODE_SHELL` / `CLAUDE_CODE_SHELL_PREFIX` | Bash 工具使用的 shell / 命令包裝前綴 |
| `CLAUDE_CODE_SKIP_PROMPT_HISTORY` | 不把對話寫入轉錄 |
| `DISABLE_AUTOUPDATER` | `1` 關閉自動背景更新，`claude update` 仍可用 |
| `DISABLE_UPDATES` | `1` 關閉全部更新（含手動） |
| `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC` | 非空即停自動更新、遙測、錯誤回報等 |
| `CLAUDE_CODE_ENABLE_TELEMETRY` | `1` 啟用 OpenTelemetry 擷取 |
| `DISABLE_TELEMETRY` | 非空即關閉遙測 |
| `DEBUG` | `1` 等同 `--debug`，日誌寫到 `~/.claude/debug/` |
| `CLAUDE_CODE_DEBUG_LOGS_DIR` | 改偵錯日誌檔案路徑 |
| `CLAUDE_CODE_DEBUG_LOG_LEVEL` | `verbose`、`debug`、`info`、`warn`、`error` |
| `CLAUDE_CODE_AUTO_CONNECT_IDE` | `false` 不自動連線 IDE |
| `CLAUDE_CODE_SYNTAX_HIGHLIGHT` | `false` 關閉 diff 語法醒目提示 |

---

## 特殊模式

### Vim 模式

透過 `/config` → Editor mode → `vim` 啟用，`/vim` 指令本身已在 v2.1.92 移除。支援 NORMAL 模式導覽（`h/j/k/l`、`w/e/b`、`0/$`、`gg/G`）、編輯（`dd`、`cc`、`x`、`dw`、`yy`、`p`、`u`、`.`）、文字物件（`iw/aw`、`i"/a"`）和視覺模式（`v`/`V`）。沒有區塊選取（`Ctrl+V` 仍是貼上圖片）；需要兩字元對應時用 `vimInsertModeRemaps`。

### Shell 模式

輸入前綴 `!` 直接執行 shell 指令，不經過 Claude。指令和輸出會加入對話上下文。支援 `Ctrl+B` 移到背景，`Tab` 自動補全歷史指令。

```
!git status
!npm test
!docker ps
```

### 背景任務

Claude 可以在背景非同步執行 bash 指令。`Ctrl+B` 把執行中的指令移到背景；`CLAUDE_AUTO_BACKGROUND_TASKS=1` 可讓長任務自動轉背景，`CLAUDE_CODE_DISABLE_BACKGROUND_TASKS=1` 則完全停用背景任務。結束時自動清理，輸出過大時會被終止。

### 全螢幕渲染

`/tui fullscreen` 切換到無閃爍的 alt-screen 渲染器，支援滑鼠捲動、`Ctrl+R` 歷史對話框、`/focus` 專注檢視；`/tui classic` 切回經典渲染器。全螢幕下轉錄檢視器的 `?`、`{`/`}`、`[`、`v` 等快速鍵才完整可用。

### 語音輸入

`/voice hold` 按住 `Space` 聽寫，`/voice tap` 改為點按，`/voice off` 關閉。需要 Claude.ai 帳號。

---

> **參考來源**：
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
