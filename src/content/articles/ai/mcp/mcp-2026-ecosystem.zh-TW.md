---
translationOf: /ai/mcp/mcp-2026-ecosystem/
locale: zh-TW
sourceHash: 81d25996086fb2a11869ac69dcb3698b6399bf8848874f137bd8ac4081ba0b95
engine: deepseek-chat
translatedAt: '2026-12-14'
reviewed: false
codeMode: all
title: MCP 2026 生態全景
description: >-
  基於官方規範與 GitHub 倉庫的一手調研，梳理 MCP 從 2024 年首版到 2026 年的生態演進：規範版本變更、三大 SDK
  大版本、官方註冊中心、互動式 UI 擴展與治理結構。
---
如果你在 2024 年了解過 MCP，當時它就是一個基於 JSON-RPC 2.0 的工具呼叫協定——「AI 的 USB-C 介面」。

但到了 2026 年 6 月，MCP 的變化已經大到需要重新認識了。規範迭代了 8 個版本，三大 SDK 同時發大版本，有了官方的伺服器註冊中心，甚至能在聊天視窗裡直接渲染互動式 UI。

這篇文章基於 MCP 官方規範網站和 GitHub 儲存庫的一手資料，把 MCP 到 2026 年變成了什麼樣子講清楚。

> 之前的 [什麼是 MCP？](/ai/mcp/introduceMCP/) 介紹了協定基礎，本文是 2026 年的「更新補丁」。

---

## 規範版本：從 2024-10-07 到現在

MCP 規範用日期做版本號（YYYY-MM-DD），到現在一共 8 個版本：

| 版本 | 發佈日期 | 說明 |
|------|---------|------|
| 2024-10-07 | 2024-11-06 | 首個公開版本，基礎 JSON-RPC + stdio |
| 2024-11-05 | 2025-01-17 | 協議完善 |
| 2024-11-05-final | 2025-03-26 | 向後相容補丁彙總 |
| 2025-03-26 | 2025-03-26 | **引入 Streamable HTTP** |
| 2025-06-18 | 2025-06-18 | 結構化輸出等特性 |
| **2025-11-25** | **2025-11-25** | **當前最新穩定版**，OAuth 增強、Tasks、治理結構 |
| 2026-07-28-RC | 預發佈 | 無狀態化、MRTR、功能廢棄（變化很大，後面單獨講） |

> 來源：[github.com/modelcontextprotocol/specification/releases](https://github.com/modelcontextprotocol/specification/releases)

幾個關鍵節點：

**2025-03-26：Streamable HTTP 登場。** 在此之前遠端傳輸用的是 HTTP+SSE，2025-03-26 換成了 Streamable HTTP——單個 HTTP 端點支援 POST 和 GET，伺服端可以選擇性地用 SSE 串流回應，還支援會話管理和斷線重連。舊的 HTTP+SSE 在 2025-11-25 被正式廢棄。

**2025-11-25：治理結構建立。** 這個版本不只是技術更新，它標誌著 MCP 從「Anthropic 的專案」變成了「社群驅動的開放標準」。正式建立了治理結構（SEP-932）、工作組和興趣小組機制（SEP-1302）、SDK 分級系統（SEP-1730）。具體治理細節後面單獨講。

> 來源：[2025-11-25 Changelog](https://modelcontextprotocol.io/specification/2025-11-25/changelog)

---

## 草案版本：MCP 最大的一次「變臉」

2026-07-28-RC 是下一版規範的候選版本，草案已經在 [specification/draft](https://modelcontextprotocol.io/specification/draft) 公開了。這個版本的變化幅度遠超此前任何一次更新，說它是 MCP 的「變臉」一點也不過分。

### 無狀態化（SEP-2575）

最炸裂的變化。目前版本裡，客戶端和伺服器要先走一遍 `initialize`/`notifications/initialized` 握手建立會話，後面所有請求都依賴這個會話狀態。新版本把這個握手幹掉了。

之前：

```
Client → Server: InitializeRequest（帶能力宣告）
Server → Client: InitializeResponse（帶伺服器能力）
Client → Server: InitializedNotification
// 之後所有請求依賴工作階段
```

之後：

```
// 每個請求自帶完整上下文，隨發隨走
Client → Server: 任意請求
  _meta:
    io.modelcontextprotocol/protocolVersion: "2026-07-28"
    io.modelcontextprotocol/clientInfo: {name: "...", version: "..."}
    io.modelcontextprotocol/clientCapabilities: {...}
```

新增了一個 `server/discover` RPC 方法，伺服器必須實作，用來廣播自己支援的協定版本和能力。

講真，這個變化的影響比看起來大得多。無狀態意味著 MCP 伺服器可以像普通 HTTP API 一樣部署和水平擴展，不再需要維護會話，每個請求都是獨立的。對微服務架構來說簡直是天作之合。

> 來源：[Draft Changelog - SEP-2575](https://modelcontextprotocol.io/specification/draft/changelog)

### 移除協定級會話（SEP-2567）

跟無狀態化配套，`Mcp-Session-Id` HTTP header 直接移除。`tools/list`、`resources/list`、`prompts/list` 這些列表端點不再按連線變化。伺服器如果需要跨呼叫的狀態，得自己想办法——比如把狀態句柄當普通工具參數傳。

> 來源：[Draft Changelog - SEP-2567](https://modelcontextprotocol.io/specification/draft/changelog)

### MRTR 多往返請求模式（SEP-2322）

之前伺服器想從客戶端要額外資訊（比如讓使用者選個目錄、確認個操作），用的是 `roots/list`、`sampling/createMessage` 這些伺服器端發起的請求。新版本用 MRTR（Multi Round-Trip Requests）模式替換了這套機制。

MRTR 的思路是：伺服器在回應裡回傳 `inputRequests`（我還需要什麼資訊），客戶端在下一次請求裡透過 `inputResponses` 給你。比之前「伺服器端反向呼叫客戶端」的方式清晰多了。

> 來源：[Draft Changelog - SEP-2322](https://modelcontextprotocol.io/specification/draft/changelog)

### 功能廢棄（SEP-2577、SEP-2596）

新版本廢棄了一批功能：

| 廢棄功能 | 為什麼廢棄 | 替代方案 |
|---------|-----------|---------|
| **Roots** | 使用率低，增加了協定複雜度 | 透過工具參數、資源 URI 或伺服器設定傳遞 |
| **Sampling** | 伺服器端反向呼叫客戶端 LLM 的模式太繞 | 直接整合 LLM 供應商 API |
| **Logging** | 和 OpenTelemetry 生態重疊 | stderr（stdio）或 OpenTelemetry |
| **HTTP+SSE 傳輸** | 被 Streamable HTTP 替代 | 遷移到 Streamable HTTP |

MCP 現在有了正式的功能生命週期管理：Active → Deprecated → Removed，廢棄視窗最少 12 個月。老老實實遷移就好，不用慌。

> 來源：[Draft Changelog - SEP-2577](https://modelcontextprotocol.io/specification/draft/changelog)

### 其他值得留意的變化

- **Tasks 轉為擴充**（SEP-2663）：從核心協定移出，變成 `io.modelcontextprotocol/tasks` 擴充。如果你沒用過 Tasks，這條跟你沒關係
- **快取支援**（SEP-2549）：列表和讀取操作的回傳結果新增 `ttlMs`（新鮮度提示）和 `cacheScope`（`public`/`private`）欄位。客戶端可以快取結果，減少不必要的請求
- **HTTP 標準化**（SEP-2243）：Streamable HTTP POST 請求必須帶 `Mcp-Method`、`Mcp-Name` 標準 header，支援透過 `x-mcp-header` 從工具參數傳自訂 header
- **OpenTelemetry 整合**（SEP-414）：`_meta` 裡定義了 `traceparent`、`tracestate`、`baggage` 的傳播約定。對可觀測性有要求的團隊可以接入了
- **擴充欄位**：`ClientCapabilities` 和 `ServerCapabilities` 新增 `extensions` 欄位，為未來的核心協定之外的可選擴充留了口子

> 來源：[Draft Changelog](https://modelcontextprotocol.io/specification/draft/changelog)

---

## SDK 生態：三大 SDK 同時發大版本

2026 年是 MCP SDK 的「大版本年」。

### TypeScript SDK

| 項目 | 資訊 |
|------|------|
| 目前穩定版 | v1.27.2（2026-05-29） |
| v2 狀態 | v2.0.0-alpha.2，預計 Q3 2026 穩定 |
| Stars | 12.7k |
| 執行環境 | Node.js、Bun、Deno |

TypeScript SDK 是 monorepo 結構，拆成了幾個獨立的套件：

- `@modelcontextprotocol/server` — 建構 MCP 伺服器
- `@modelcontextprotocol/client` — 建構 MCP 用戶端
- `@modelcontextprotocol/node` — Node.js Streamable HTTP 傳輸
- `@modelcontextprotocol/express` — Express 整合
- `@modelcontextprotocol/hono` — Hono 整合

v2 的一個亮點是引入 **Standard Schema** 支援，工具和 prompt 的 schema 可以用 Zod v4、Valibot、ArkType，不再綁定 Zod。

> 來源：[github.com/modelcontextprotocol/typescript-sdk](https://github.com/modelcontextprotocol/typescript-sdk)

### Java SDK

這個對咱們 Java 後端開發者最相關。

| 項目 | 資訊 |
|------|------|
| 目前版本 | v2.0.0（2026-06-11，剛發沒幾天） |
| Stars | 3.5k |
| Java 版本 | Java 17+ |
| 授權條款 | MIT |

v2.0.0 是 1.x 以來的第一個大版本，跟 Spring AI 深度整合。模組拆分如下：

| 模組 | 用途 |
|------|------|
| `mcp-bom` | 相依版本管理（BOM） |
| `mcp-core` | 核心實作，支援 STDIO、JDK HttpClient、Servlet |
| `mcp-json-jackson2` | Jackson 2 JSON 綁定 |
| `mcp-json-jackson3` | Jackson 3 JSON 綁定（預設） |
| `mcp` | 便利 bundle（core + Jackson 3） |
| `mcp-test` | 測試工具 |
| `conformance-tests` | MCP 一致性測試套件 |

幾個設計決策值得關注：

- **響應式程式設計模型**：基於 Project Reactor 的 Reactive Streams，同時提供同步門面。跟 Spring WebFlux 天然契合
- **JSON 序列化抽象**：透過 `io.modelcontextprotocol.json` 套件抽象了 Jackson，不鎖死具體實作
- **可觀測性**：SLF4J 日誌 + Reactor Context 傳播，相容於 Micrometer 和 OpenTelemetry

**一致性測試結果**（v0.1.15）：

| 測試套件 | 結果 |
|---------|------|
| Server | ✅ 40/40 通過 |
| Client | 🟡 9/10 通過 |
| Auth（Spring） | 🟡 98.9% 通過 |

Server 端 100% 通過，說明協定實作的完整性沒問題。Client 和 Auth 的小差距應該會在後續版本補齊。

**Spring AI 整合**方面，Spring AI 2.0+ 提供了：

- MCP Annotations — 註解驅動的伺服器端/用戶端方法處理
- MCP Security — OAuth 2.0 和 API Key 安全支援
- Spring Boot Starter — 透過 [start.spring.io](https://start.spring.io) 直接引導

想快速上手的話，透過 Spring Initializr 建立專案，加 `spring-ai-starter-mcp-server` 相依，用 `@McpTool` 註解定義工具方法就行。

> 來源：[github.com/modelcontextprotocol/java-sdk](https://github.com/modelcontextprotocol/java-sdk)

### Python SDK

| 項目 | 資訊 |
|------|------|
| 目前穩定版 | v1.27.2（2026-05-29） |
| v2 預發布 | v2.0.0a1（2026-06-11），穩定版目標 2026-07-27 |
| Stars | 23.3k（三個 SDK 裡最高） |

Python SDK 的高階介面叫 `FastMCP`，支援 Resources、Tools、Prompts、Elicitation（表單模式和 URL 模式），認證方面實作了 OAuth 2.1 Resource Server（RFC 9728）。

傳輸方面，**Streamable HTTP** 已經是生產部署的推薦選擇了，SSE 基本可以退休了。

```python
# 安裝
uv add "mcp[cli]"

# 開發除錯
uv run mcp dev server.py

# 註冊到 Claude Desktop
uv run mcp install server.py
```

> 來源：[github.com/modelcontextprotocol/python-sdk](https://github.com/modelcontextprotocol/python-sdk)

### 還有 7 個官方 SDK

除了上面三個，官方還維護了 **C#、Go、Kotlin、PHP、Ruby、Rust、Swift** 的 SDK。加起來一共 10 種語言，覆蓋面相當廣了。

> 來源：[modelcontextprotocol.io/introduction](https://modelcontextprotocol.io/introduction)

---

## MCP Registry：找 MCP 伺服器不用再到處翻了

MCP Registry 是 MCP 伺服器的官方註冊中心，類似 npm 之於 Node.js 套件。以前想找一個 MCP 伺服器，得去 GitHub 上搜、去 awesome-mcp-servers 列表裡翻，現在有了統一的地方。

| 項目 | 資訊 |
|------|------|
| 位址 | [registry.modelcontextprotocol.io](https://registry.modelcontextprotocol.io) |
| GitHub | [github.com/modelcontextprotocol/registry](https://github.com/modelcontextprotocol/registry) |
| 狀態 | 預覽階段，API v0.1 已凍結 |
| 最新版本 | v1.7.9（2026-05-12） |
| 技術棧 | Go (92.6%) + PostgreSQL |

### 怎麼發布自己的 MCP 伺服器？

Registry 提供了 `mcp-publisher` CLI 工具，支援四種認證方式：

| 認證方式 | 說明 | 適合誰 |
|---------|------|--------|
| GitHub OAuth | 登入 GitHub 帳號發布 | 個人開發者 |
| GitHub OIDC | 從 GitHub Actions 發布 | CI/CD 自動化 |
| DNS 驗證 | 透過 DNS 記錄證明網域所有權 | 組織/企業 |
| HTTP 驗證 | 透過 HTTP 請求證明網域所有權 | 組織/企業 |

有個坑要注意：Registry 強制做**命名空間所有權驗證**。比如你要發布 `io.github.zhangsan/...` 的伺服器，必須以 `zhangsan` 這個 GitHub 帳號登入，或者在他的 Actions 裡跑。別想著冒名發布。

> 來源：[github.com/modelcontextprotocol/registry](https://github.com/modelcontextprotocol/registry)

---

## MCP Apps：在聊天視窗裡執行互動式 UI

這個擴充功能有點意思。MCP Apps 允許伺服器回傳**互動式 HTML 介面**，直接在聊天視窗裡渲染。以前 MCP 工具只能回傳文字、圖片、結構化資料，現在能回傳一個完整的互動式應用程式。

### 怎麼做到的？

當 LLM 呼叫一個支援 MCP Apps 的工具時：

1. 工具描述裡帶一個 `_meta.ui.resourceUri` 欄位，指向一個 `ui://` 資源
2. Host 從伺服器取得這個資源（HTML + JS + CSS）
3. 在聊天中以沙箱化的 `<iframe>` 渲染
4. App 和 Host 透過 postMessage 的 JSON-RPC 協定雙向通訊

App 可以呼叫 MCP 工具、發送訊息、更新上下文，但執行在沙箱裡——無法存取父頁面的 DOM、cookie、localStorage，也無法導覽父頁面。安全這塊不用擔心。

### 什麼場景用得上？

- **資料視覺化**：互動式地圖、圖表，點擊鑽取
- **複雜設定**：表單化的部署選項，帶驗證和預設值
- **富媒體預覽**：PDF 檢視器、3D 模型
- **即時監控**：儀表板持續更新
- **多步驟工作流程**：審批、程式碼審查

### 哪些用戶端支援？

目前支援 MCP Apps 的用戶端：**Claude**、**Claude Desktop**、**VS Code GitHub Copilot**、**Goose**、**Postman**、**MCPJam**、**Archestra.AI**。

框架方面，官方提供了 React、Vue、Svelte、Preact、Solid 和 vanilla JS 的範例範本。`@modelcontextprotocol/ext-apps` 套件裡的 `App` 類別是選用的，你也可以直接實作 postMessage 協定，零依賴。

> 來源：[modelcontextprotocol.io/extensions/apps/overview](https://modelcontextprotocol.io/extensions/apps/overview)

---

## 治理：MCP 不再是 Anthropic 的「私有專案」

MCP 現在由 **Linux Foundation** 託管，法律實體是 "Model Context Protocol, a Series of LF Projects, LLC"。程式碼採用 Apache License 2.0，文件採用 Creative Commons BY 4.0。

### 誰在管？

| 角色 | 做什麼 |
|------|--------|
| Lead Maintainers (BDFL) | 最終拍板，目前是 David Soria Parra 和 Den Delimarsky |
| Core Maintainers | 定方向，7 個人 |
| Maintainers | 管理各個工作組、SDK、元件 |
| Contributors | 提出 Issue、PR、參與討論 |

有個原則挺好：**治理成員身分基於個人能力，跟所屬公司無關**。沒有為任何公司保留的席位。

MCP 的聯合發明人 Justin Spahr-Summers 已經轉為榮譽退休（Emeritus）。

### SEP 流程

想給 MCP 規範提變更？走 SEP（Specification Enhancement Proposal）流程。目前一共 **42 個 SEP**，技術類的（JSON Schema、OAuth、HTTP 標準化）和治理類的（貢獻者階梯、工作組章程）都有。新功能進規範必須過 SEP，而且最終 SEP 必須通過一致性測試（SEP-2484）。

> 來源：[modelcontextprotocol.io/community/governance](https://modelcontextprotocol.io/community/governance)

---

## 寫在最後

MCP 花了不到兩年，從一個協議長成了一個完整的生態。幾個趨勢值得留意：

**協議在做減法，生態在做加法。** Draft 版本的方向很明確——無狀態、移除握手、廢棄低頻功能，讓協議本身更簡單。同時生態在快速擴展：MCP Apps 給了互動式 UI 能力，MCP Registry 統一了伺服器發現，42 個 SEP 在持續推進。

**治理跑在了技術前面。** 很多開源專案是先做技術再補治理，MCP 反過來了——Linux Foundation 託管、明確的角色定義、SEP 流程、功能生命週期管理，這些「非技術」的東西反而給 MCP 的長期生命力打了底。

**Java 開發者的窗口期。** Java SDK v2.0.0 剛發布，Spring AI 整合已經到位，一致性測試 Server 端 100% 通過。現在入場構建 MCP 伺服器，時機不錯。

2026-07-28 正式版發布、三大 SDK v2 穩定、MCP Apps 生態擴展——後面還有得看。

---

> **參考來源**：
> - [MCP 官方規範](https://modelcontextprotocol.io/specification)
> - [MCP 規範 GitHub 儲存庫](https://github.com/modelcontextprotocol/specification)
> - [MCP TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk)
> - [MCP Java SDK](https://github.com/modelcontextprotocol/java-sdk)
> - [MCP Python SDK](https://github.com/modelcontextprotocol/python-sdk)
> - [MCP Registry](https://github.com/modelcontextprotocol/registry)
> - [MCP Apps 文件](https://modelcontextprotocol.io/extensions/apps/overview)
> - [MCP 治理文件](https://modelcontextprotocol.io/community/governance)
> - [MCP SEPs](https://github.com/modelcontextprotocol/specification/tree/main/seps)
