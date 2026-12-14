---
translationOf: /ai/mcp/introduceMCP/
locale: zh-TW
sourceHash: 5302773970460dd494fb9c59b98dadbfde12f78775567c7aca64ccc645303856
engine: deepseek-chat
translatedAt: '2026-12-14'
reviewed: false
codeMode: all
title: 什麼是 MCP ?
description: >-
  深入解析 Model Context Protocol (MCP)，了解這個被譽為 AI 領域 USB-C 介面的開放協定如何統一 LLM
  與外部工具的通訊規範。
---
## 一、引言

**Model Context Protocol (MCP)**，即模型上下文協定，是 Anthropic 於 2024 年提出的開放協定，被譽為 **「AI 領域的 USB-C 介面」**。它透過 JSON-RPC 2.0 統一了 LLM 與外部資料源、工具的通訊規範，解決了 AI 應用開發中的**複雜性和碎片化**問題。

在 MCP 出現之前，每當需要讓 LLM 存取新的資料源或呼叫新的工具時，開發者都需要為不同模型（Claude、GPT、DeepSeek）撰寫各自的適配程式碼。這導致了重複工作、高昂的維護成本和生態碎片化。

MCP 的核心價值在於**解耦和標準化**——一次開發的 MCP Server，之後所有支援 MCP 的 AI 應用都能直接重複使用，真正實現模型與外部世界的高效解耦。

---

## 二、為什麼需要 MCP？

### 1. 解決碎片化整合問題

| 問題 | 說明 | MCP 的解決方案 |
|------|------|----------------|
| **重複工作** | 同一功能需要為每個 LLM 重新實作 | 統一協定，一次開發多處重複使用 |
| **高昂維護成本** | API 變更需要多處同步修改 | 協定層統一抽象 |
| **生態碎片化** | 缺乏統一的工具介面標準 | 標準化介面規範 |
| **精確計算** | LLM 不擅長數值計算 | 透過 Tools 呼叫計算器 |
| **即時資訊** | 訓練資料有截止日期 | 透過 Resources 取得最新資料 |
| **系統互動** | 無法直接操作本機檔案/資料庫 | 透過 Tools 橋接系統 API |

### 2. MCP 與傳統整合方式對比

```
傳統方式：
每個 LLM → 各自的 Function Calling 格式 → 客製化適配程式碼 → 外部系統

使用 MCP 後：
多個 LLM → 統一的 MCP 協定 → 一次開發的 MCP Server → 外部系統
```

---

## 三、MCP 的四大核心能力

MCP 規範定義了四種核心能力類型：

| **能力** | **核心作用** | **實際場景舉例** | **注意事項** |
|----------|-------------|-----------------|-------------|
| **Resources** | **唯讀資料流**。讓模型能像讀取本機檔案一樣讀取外部資料 | 自動讀取 GitHub Repo 裡的文件、資料庫中的歷史記錄 | 大檔案需實作 Chunking 分塊載入（建議單塊 < 100KB） |
| **Tools** | **可執行動作**。模型可以主動觸發的程式碼或 API | 執行 Python 腳本、在 Slack 發送訊息、執行 SQL | **必須冪等設計**：防重試風暴；逾時需配置退避策略 |
| **Prompts** | **預設指令集**。伺服器提供給模型的「標準化操作指南」 | 「重構這段程式碼」、「產生週報」等特定業務場景的 Prompt 範本 | 範本轉譯失敗需回傳清楚的錯誤訊息 |
| **Sampling** | **讓 MCP Server 能夠請求 Host 端的 LLM 進行推理生成** | 日誌分析：Server 讀取日誌後請求 Host 的 LLM 總結錯誤模式 | 逾時需退避重試；使用者拒絕時需優雅降級 |

> **Sampling 機制說明**：這打破了傳統 MCP Server 的單向資料流，允許 Server 在取得資料後，利用 Host 強大的 LLM 能力進行總結、理解或生成，再將結果回傳給使用者。

```mermaid
flowchart TB
    subgraph MCP["MCP 四大核心能力"]
        direction TB
        A["Sampling\n請求 LLM 推理"] --> B["Transport Layer\n傳輸層"]
        C["Tools\n可執行動作"] --> B
        D["Resources\n唯讀資料"] --> B
        E["Prompts\n預設指令"] --> B
    end

    B <--> |"JSON-RPC 2.0"| F["MCP Host / Client"]

    style A fill:#E99151,color:#fff
    style B fill:#9B59B6,color:#fff
    style C fill:#00838F,color:#fff
    style D fill:#00838F,color:#fff
    style E fill:#00838F,color:#fff
```

---

## 四、MCP、Function Calling 和 Agent 的區別

這是 MCP 學習過程中的高頻問題，需要從**定位、層次、關係**三個維度理解：

| 對比維度 | **MCP** | **Function Calling** | **Agent** |
|----------|-------------|---------------------|-----------|
| **定位** | **協定標準** | **呼叫機制** | **系統概念** |
| **本質** | 應用層網路協定（JSON-RPC 2.0） | LLM 推理層能力（NL→JSON 映射） | 任務執行系統 |
| **狀態模型** | 有狀態（持久連線，支援能力發現+執行） | 隱狀態（多輪對話中保持上下文） | 可鬆可緊 |
| **提出方** | Anthropic (2024) | 各模型廠商（OpenAI、Anthropic 等） | 學術界/工業界 |
| **耦合度** | 鬆耦合（跨平台） | 緊耦合（依賴特定模型） | 可鬆可緊 |
| **實作方式** | 統一的 JSON-RPC | 各廠商私有格式 | 多種技術組合 |
| **應用場景** | 工具整合標準化 | 單次/多次函式呼叫 | 複雜任務自動化 |

**典型場景舉例**：

| 場景 | 使用方案 | 說明 |
|------|---------|------|
| 讓 Claude 讀取本機檔案 | **MCP** | 需要標準化介面，可跨平台重複使用 |
| 呼叫 OpenAI 的 weather_tool | **Function Calling** | 模型原生能力，簡單直接 |
| 自動化分析程式碼並修復 Bug | **Agent** | 需要多步規劃和決策 |
| 建構團隊共享的知識庫工具 | **MCP** | 一次開發，多處使用 |

> **常見迷思**：認為「MCP 會取代 Function Calling」是錯誤的。Function Calling 屬於 LLM 的推理層能力（將自然語言映射為結構化 JSON）；MCP 是應用層的網路通訊協定（基於 JSON-RPC 2.0），提供標準化的跨平台能力發現和執行。兩者是**不同層次、不同維度的協作關係**。

---

## 五、MCP 架構詳解

### 1. 四層架構概覽

MCP 採用**分層架構設計**，包含四個核心元件：

```mermaid
flowchart TB
    classDef client fill:#00838F,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef infra fill:#9B59B6,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef business fill:#E99151,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef storage fill:#E4C189,color:#333333,stroke:none,rx:10,ry:10

    subgraph Host["MCP Host（AI 應用層）"]
        direction TB
        style Host fill:#F5F7FA,color:#333333,stroke:#005D7B,stroke-width:2px
        App["Claude Desktop\nVS Code / Cursor"]:::client
    end

    subgraph Layer["MCP 協定層"]
        direction LR
        style Layer fill:#F5F7FA,color:#333333,stroke:#005D7B,stroke-width:2px
        MCPClient["MCP Client\n（連線管理）"]:::infra --> MCPServer["MCP Server\n（功能介面）"]:::business
    end

    subgraph Data["資料/服務層"]
        direction LR
        style Data fill:#F5F7FA,color:#333333,stroke:#005D7B,stroke-width:2px
        LocalFiles["本機檔案\nGit 儲存庫"]:::storage
        ExternalAPI["外部 API\nGitHub / 天氣"]:::storage
    end

    App --> MCPClient
    MCPServer --> LocalFiles
    MCPServer --> ExternalAPI

    linkStyle default stroke-width:2px,stroke:#333333,opacity:0.8
```

### 2. 核心元件詳解

| 元件 | 定位 | 職責 | 代表產品 |
|------|------|------|---------|
| **MCP Host** | 使用者互動層 | 執行 AI 應用程式，託管 LLM，管理 MCP Client | Claude Desktop、VS Code (Cline)、Cursor |
| **MCP Client** | 連線管理層 | 與 MCP Server 建立 1:1 連線，轉發 JSON-RPC 請求 | 整合於 Host 內部 |
| **MCP Server** | 能力暴露層 | 實作 MCP 協定，暴露 Resources/Tools 等能力 | 開發者使用 SDK 開發 |
| **Data Source** | 資料/服務層 | 提供實際資料或執行操作 | 檔案系統、資料庫、外部 API |

**重要特性**：

1. **一對多關係**：一個 Host 可以管理多個 Client，每個 Client 對應一個 Server
2. **解耦設計**：Client 和 Server 透過 JSON-RPC 通訊，不依賴具體實作
3. **多實例支援**：可以同時連接多個不同功能的 MCP Server

### 3. 完整工作流程

```mermaid
sequenceDiagram
    participant U as User
    participant H as Host (LLM)
    participant C as MCP Client
    participant S as MCP Server
    participant D as Data Source

    U->>H: 提問: "分析這個倉庫的最新提交"
    H->>H: 思考 (Chain of Thought)
    H->>C: Call Tool: list_commits()
    C->>S: JSON-RPC Request<br/>{method: "tools/call", params: ...}
    S->>D: Fetch Git Logs
    D-->>S: Return Logs
    S-->>C: JSON-RPC Response<br/>{result: ...}
    C-->>H: Tool Output
    H->>H: 思考與總結
    H-->>U: 返回分析結果
```

| 步驟 | 描述 | 關鍵點 |
|------|------|--------|
| **1. 使用者請求** | 使用者透過 Host 發送問題 | Host 首先接收使用者輸入 |
| **2. LLM 推理** | Host 內部的 LLM 判斷是否需要外部能力 | 使用 Chain of Thought 進行思考 |
| **3. 工具呼叫** | LLM 決定呼叫哪個 Tool | 透過 Client 發起呼叫 |
| **4. 協定轉換** | Client 將呼叫轉換為 JSON-RPC 請求 | 標準化的訊息格式 |
| **5. Server 處理** | MCP Server 解析請求並存取資料來源 | 業務邏輯的真正執行者 |
| **6. 資料回傳** | 結果沿原路返回給 LLM | JSON-RPC Response |
| **7. 最終生成** | LLM 結合工具結果生成最終回覆 | 使用者體驗的核心環節 |

---

## 六、通訊協定：JSON-RPC 2.0

### 1. 為什麼選擇 JSON-RPC 2.0？

| 優勢 | 說明 |
|------|------|
| **輕量級** | 無需 Protobuf 編譯，降低接入阻力；需依賴 JSON Schema 對 Tool 入參進行校驗 |
| **傳輸無關** | 可以運行在 stdio、HTTP、WebSocket 等多種傳輸層之上 |
| **易除錯** | 純文字格式，便於人工閱讀和除錯 |
| **廣泛支援** | 幾乎所有程式語言都有成熟的 JSON-RPC 函式庫 |

### 2. JSON-RPC 訊息格式

```json
// 請求
{
  "jsonrpc": "2.0",
  "method": "tools/call",
  "params": {
    "name": "read_file",
    "arguments": { "path": "/path/to/file.txt" }
  },
  "id": 1
}

// 回應
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "檔案內容..."
      }
    ]
  }
}
```

### 3. JSON-RPC vs RESTful

| 對比維度 | HTTP (RESTful) | JSON-RPC |
|---------|----------------|----------|
| **語意模型** | 面向資源 (Resource-Oriented) | 面向操作 (Action-Oriented) |
| **呼叫方式** | GET/POST/PUT/DELETE + URI | method 名 + 參數 |
| **資料格式** | 靈活 (JSON/XML/HTML) | 嚴格 JSON |
| **功能特性** | 豐富 (狀態碼/快取/重新導向) | 極簡 (僅 RPC 規範) |
| **適用場景** | 公開 API、Web 服務 | 內部通訊、工具呼叫 |

---

## 七、傳輸層詳解

### 1. stdio（標準輸入/輸出）

| 特性 | 說明 |
|------|------|
| **適用場景** | 本機程序間通訊 (IPC) |
| **實作方式** | Host 啟動 MCP Server 作為子程序，透過 stdin/stdout 通訊 |
| **優勢** | 極度輕量，無網路開銷，啟動快 |
| **典型應用** | Claude Desktop、本機 IDE 外掛 |

**安全提示**：stdio 模式下 MCP Server 與 Host 同權限，惡意 Server 可讀取任意檔案。生產環境必須採用以下防護措施：

- **系統級隔離**：引入基於 cgroups 與 namespace 的沙箱（如 Docker/gVisor），建議限制 CPU < 10% 配額、記憶體 < 512MB
- **程序管理**：設定子程序的 SIGTERM/SIGKILL 優雅結束鉤子，防止殭屍程序
- **原始碼稽核**：審閱社群 Server 的原始碼，只使用可信來源

### 2. Streamable HTTP（推薦）

MCP 協定版本 `2025-03-26` 正式引入 Streamable HTTP 傳輸方式，取代了舊版的 HTTP+SSE。

| 特性 | 說明 |
|------|------|
| **適用場景** | 遠端部署、獨立服務、生產環境 |
| **實作方式** | 單一端點（如 `/mcp`），用戶端 POST 傳送 JSON-RPC 請求，伺服端視需要回傳 JSON 回應或 SSE 串流 |
| **優勢** | 標準相容性好（負載平衡器、API 閘道、CORS 中介軟體開箱即用），每條請求獨立驗證 |
| **典型應用** | Web 應用、團隊共用的 MCP 服務、雲端託管 MCP Server |

**Streamable HTTP 核心機制**：

| 能力 | 說明 |
|------|------|
| **單一端點互動** | 所有用戶端→伺服端訊息透過 POST 傳送到同一個端點 |
| **彈性回應** | 伺服端回傳 `application/json`（簡單請求-回應）或 `text/event-stream`（串流推送） |
| **工作階段管理** | 透過 `Mcp-Session-Id` 回應標頭分配工作階段 ID，用戶端在後續請求中攜帶 |
| **可恢復性** | 基於 SSE 事件 ID + `Last-Event-ID` 請求標頭實現斷線重連後訊息補發 |

**Streamable HTTP vs 舊版 HTTP+SSE**：

| 對比維度 | 舊版 HTTP+SSE（已廢棄） | Streamable HTTP（目前推薦） |
|---------|----------------------|---------------------------|
| **端點數量** | 兩個（`/sse` + `/sse/messages`） | 一個（如 `/mcp`） |
| **連線模型** | 必須維護持久 SSE 連線 | 標準 HTTP 請求-回應，SSE 可選 |
| **驗證** | 僅連線建立時校驗 | 每條 POST 請求攜帶 `Authorization` 標頭，逐條驗證 |
| **基礎設施** | 需要黏性工作階段 | 與標準 HTTP 基礎設施天然相容 |

### 3. 傳輸方式選擇

| 場景 | 推薦傳輸方式 |
|------|-------------|
| 本機開發、除錯 | stdio |
| Claude Desktop / 本機 IDE 外掛 | stdio |
| 生產環境 Web 應用 | Streamable HTTP |
| 團隊共用的 MCP 服務 | Streamable HTTP |
| 需要 OAuth 2.0 / API Key 驗證 | Streamable HTTP |

---

## 八、工程實踐

### 1. 工具粒度設計

**原則：單一職責，語義明確**

| 反面示例 | 正面示例 |
|---------|---------|
| `execute_sql(sql)` | `get_user_by_id(id)` / `list_active_orders()` |
| `file_operation(op, path, data)` | `read_file(path)` / `write_file(path, content)` |
| `database(action, params)` | `query_userByEmail(email)` / `updateUserProfile(id, data)` |

**設計建議**：

- 工具名稱使用**動詞+名詞**形式：`get_`、`list_`、`create_`、`update_`、`delete_`
- 參數類型要**明確且可驗證**：使用 JSON Schema 定義
- 避免過度抽象：不要把多個操作塞進一個工具

### 2. Context Window 管理

| 問題 | 後果 | 解決方案 |
|------|------|---------|
| 上下文溢出 | LLM 無法處理完整內容 | 實現**分塊 (Chunking)** 邏輯 |
| 中間丟失 | LLM 忽略上下文中間的內容 | 提供**摘要 (Summarization)** |
| Token 消耗過大 | 成本過高 | 實現**按需載入**和**增量同步** |
| **OOM 風險** | 記憶體溢出導致 Server 被 Kill | 嚴格限制單條資源大小（如 < 10MB） |

> **注意**：由於 MCP Server 是模型無感知的，嚴禁硬編碼特定模型的 Tokenizer（如 `tiktoken`）進行預計算。

### 3. 錯誤處理

| 錯誤類型 | 處理方式 |
|---------|---------|
| **參數驗證失敗** | 返回清晰的錯誤提示和建議 |
| **權限不足** | 說明所需權限和申請方式（錯誤碼 `-32003`） |
| **資源不存在** | 返回錯誤碼 `-32004` |
| **服務暫時不可用** | 提供重試機制和預計恢復時間 |
| **部分失敗** | 明確哪些操作成功、哪些失敗 |

### 4. 安全防護

| 風險 | 防護措施 |
|------|---------|
| **路徑遍歷攻擊** | 驗證檔案路徑，限制存取目錄 |
| **SQL 注入** | 使用參數化查詢，禁止拼接 SQL |
| **敏感資訊洩露** | 脫敏處理，避免返回完整憑證 |
| **資源濫用** | 實現速率限制和配額管理 |

### 5. 除錯工具

- **MCP Inspector**：官方除錯工具，可模擬 Host 發送請求

  ```bash
  npx @modelcontextprotocol/inspector node my-server.js
  ```

---

## 九、快速入門

### 1. 安裝 MCP SDK

```bash
# Python
pip install mcp

# Node.js
npm install @modelcontextprotocol/sdk
```

### 2. 建立 MCP Server (Python)

```python
from mcp.server import Server
from mcp.types import Tool, TextContent

# 建立 Server 執行個體
server = Server("my-mcp-server")

# 定義 Tool
@server.tool()
async def get_weather(city: str) -> str:
    """取得指定城市的天氣資訊"""
    return f"{city} 今天晴天，溫度 25°C"

# 定義 Resource
@server.resource("weather://forecast")
async def weather_forecast() -> str:
    """回傳未來一週天氣預報"""
    return "未來七天天氣預報..."

# 啟動 Server
if __name__ == "__main__":
    server.run()
```

### 3. 設定範例 (Claude Desktop)

```json
{
  "mcpServers": {
    "my-server": {
      "command": "python",
      "args": ["/path/to/my_server.py"],
      "env": {
        "API_KEY": "your-api-key"
      }
    }
  }
}
```

> **工程提示**：在生產環境中，請使用虛擬環境中的 Python 解譯器路徑，或推薦使用 `uvx`：
>
> ```json
> {
>   "command": "uvx",
>   "args": ["--from", "mcp", "python", "/path/to/my_server.py"]
> }
> ```

---

## 十、應用場景

| 場景 | 描述 | MCP 優勢 |
|------|------|---------|
| **資料庫問答** | LLM 連接企業資料庫進行查詢 | 標準化 SQL 工具呼叫 |
| **文件處理** | 檢索和分析大量文件 | 統一資源存取介面 |
| **API 整合** | 呼叫外部 API 取得即時資料 | 宣告式工具定義 |
| **程式碼助理** | 存取程式碼庫、檔案系統 | 安全沙箱化的資源存取 |
| **多模型編排** | 協調多個 LLM 的協作 | 集中化的上下文管理 |

---

## 十一、總結

MCP 協定把 AI 應用開發中碎片化的工具接入問題，拉到了統一的協定層上。

**核心要點回顧**：

1. **MCP 是什麼**：AI 領域的「USB-C 介面」，透過 JSON-RPC 2.0 統一了 LLM 與外部工具的通訊規範
2. **四大核心能力**：Resources（唯讀資料）、Tools（可執行動作）、Prompts（預設指令）、Sampling（請求 LLM 推理）
3. **四層架構**：Host → Client → Server → Data Source，一對多連接，模型無感知
4. **傳輸方式**：stdio（本機）、Streamable HTTP（遠端），各有適用場景
5. **與其他概念的區別**：MCP 是協定標準，Function Calling 是 LLM 能力，Agent 是應用層系統

**學習建議**：

1. **動手實踐**：寫一個簡單的 MCP Server，理解 Host-Client-Server 的互動流程
2. **閱讀官方文件**：MCP 規範還在快速演進，保持對官方文件的關注
3. **關注生態**：Awesome MCP Servers 收集了大量開源實作，是學習的好素材

---

## 參考資料

- [MCP 官方文件](https://modelcontextprotocol.io/)
- [MCP GitHub 儲存庫](https://github.com/modelcontextprotocol)
- [MCP 中文站](https://mcpcn.com/)
