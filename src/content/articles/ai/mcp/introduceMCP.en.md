---
translationOf: /ai/mcp/introduceMCP/
locale: en
sourceHash: 5302773970460dd494fb9c59b98dadbfde12f78775567c7aca64ccc645303856
engine: deepseek-chat
translatedAt: '2026-12-13'
reviewed: false
title: What Is MCP?
description: >-
  An in-depth analysis of the Model Context Protocol (MCP), exploring how this
  open protocol, hailed as the USB-C interface of the AI field, unifies the
  communication standards between LLMs and external tools.
---
## I. Introduction

**Model Context Protocol (MCP)** is an open protocol proposed by Anthropic in 2024, hailed as the **"USB-C interface of the AI field"**. Through JSON-RPC 2.0, it unifies the communication specification between LLMs and external data sources and tools, solving the problems of **complexity and fragmentation** in AI application development.

Before MCP emerged, whenever an LLM needed to access a new data source or call a new tool, developers had to write separate adapter code for different models (Claude, GPT, DeepSeek). This led to duplicated work, high maintenance costs, and ecosystem fragmentation.

The core value of MCP lies in **decoupling and standardization**—an MCP Server developed once can then be directly reused by all AI applications that support MCP, truly achieving efficient decoupling between models and the external world.

---

## II. Why Do We Need MCP?

### 1. Solving the Fragmented Integration Problem

| Problem | Description | MCP's Solution |
|------|------|----------------|
| **Duplicate work** | The same functionality must be reimplemented for each LLM | A unified protocol enables development once and reuse in many places |
| **High maintenance costs** | API changes require synchronized modifications in multiple places | Unified abstraction at the protocol layer |
| **Ecosystem fragmentation** | Lack of a unified tool interface standard | Standardized interface specifications |
| **Precise computation** | LLMs are not good at numerical computation | Call a calculator through Tools |
| **Real-time information** | Training data has a cutoff date | Obtain the latest data through Resources |
| **System interaction** | Cannot directly operate local files/databases | Bridge system APIs through Tools |

### 2. Comparison Between MCP and Traditional Integration Methods

```
传统方式：
每个 LLM → 各自的 Function Calling 格式 → 定制化适配代码 → 外部系统

使用 MCP 后：
多个 LLM → 统一的 MCP 协议 → 一次开发的 MCP Server → 外部系统
```

---

## III. The Four Core Capabilities of MCP

The MCP specification defines four core capability types:

| **Capability** | **Core Function** | **Real-world Example** | **Considerations** |
|----------|-------------|-----------------|-------------|
| **Resources** | **Read-only data streams**. Allow the model to read external data as if it were reading local files | Automatically read documents in a GitHub Repo, historical records in a database | Large files require Chunking for chunked loading (recommended single chunk < 100KB) |
| **Tools** | **Executable actions**. Code or APIs that the model can actively trigger | Run Python scripts, send messages in Slack, execute SQL | **Must be designed to be idempotent**: prevent retry storms; timeouts require a backoff strategy |
| **Prompts** | **Preset instruction sets**. "Standardized operation guides" provided by the server to the model | Prompt templates for specific business scenarios such as "refactor this code" and "generate a weekly report" | Template rendering failures must return clear error messages |
| **Sampling** | **Enables the MCP Server to request the Host-side LLM for inference generation** | Log analysis: after reading logs, the Server requests the Host's LLM to summarize error patterns | Timeouts require backoff retries; graceful degradation is required when the user declines |

> **Sampling mechanism explanation**: This breaks the one-way data flow of traditional MCP Servers, allowing the Server, after obtaining data, to leverage the Host's powerful LLM capabilities for summarization, understanding, or generation, and then return the results to the user.

```mermaid
flowchart TB
    subgraph MCP["MCP 四大核心能力"]
        direction TB
        A["Sampling\n请求 LLM 推理"] --> B["Transport Layer\n传输层"]
        C["Tools\n可执行动作"] --> B
        D["Resources\n只读数据"] --> B
        E["Prompts\n预设指令"] --> B
    end

    B <--> |"JSON-RPC 2.0"| F["MCP Host / Client"]

    style A fill:#E99151,color:#fff
    style B fill:#9B59B6,color:#fff
    style C fill:#00838F,color:#fff
    style D fill:#00838F,color:#fff
    style E fill:#00838F,color:#fff
```

---

## IV. Differences Between MCP, Function Calling, and Agent

This is a frequently asked question in the process of learning MCP, and it needs to be understood from three dimensions: **positioning, level, and relationship**:

| Comparison Dimension | **MCP** | **Function Calling** | **Agent** |
|----------|-------------|---------------------|-----------|
| **Positioning** | **Protocol standard** | **Invocation mechanism** | **System concept** |
| **Essence** | Application-layer network protocol (JSON-RPC 2.0) | LLM reasoning-layer capability (NL→JSON mapping) | Task execution system |
| **State model** | Stateful (persistent connection, supports capability discovery + execution) | Implicit state (maintains context across multi-turn conversations) | Can be loose or tight |
| **Proposer** | Anthropic (2024) | Various model vendors (OpenAI, Anthropic, etc.) | Academia/Industry |
| **Coupling** | Loose coupling (cross-platform) | Tight coupling (depends on a specific model) | Can be loose or tight |
| **Implementation** | Unified JSON-RPC | Vendor-specific private formats | A combination of multiple technologies |
| **Application scenarios** | Tool integration standardization | Single/multiple function calls | Complex task automation |

**Typical scenario examples**:

| Scenario | Solution | Description |
|------|---------|------|
| Have Claude read local files | **MCP** | Requires a standardized interface that can be reused across platforms |
| Call OpenAI's weather_tool | **Function Calling** | Native model capability, simple and direct |
| Automatically analyze code and fix bugs | **Agent** | Requires multi-step planning and decision-making |
| Build a knowledge base tool shared by the team | **MCP** | Develop once, use in multiple places |

> **Common misconception**: It is incorrect to think that "MCP will replace Function Calling." Function Calling belongs to the reasoning-layer capabilities of LLMs (mapping natural language to structured JSON); MCP is an application-layer network communication protocol (based on JSON-RPC 2.0) that provides standardized cross-platform capability discovery and execution. The two are a **collaborative relationship at different levels and in different dimensions**.

---

## V. Detailed Explanation of MCP Architecture

### 1. Overview of the Four-Layer Architecture

MCP adopts a **layered architecture design** and contains four core components:

```mermaid
flowchart TB
    classDef client fill:#00838F,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef infra fill:#9B59B6,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef business fill:#E99151,color:#FFFFFF,stroke:none,rx:10,ry:10
    classDef storage fill:#E4C189,color:#333333,stroke:none,rx:10,ry:10

    subgraph Host["MCP Host (AI 应用层)"]
        direction TB
        style Host fill:#F5F7FA,color:#333333,stroke:#005D7B,stroke-width:2px
        App["Claude Desktop\nVS Code / Cursor"]:::client
    end

    subgraph Layer["MCP 协议层"]
        direction LR
        style Layer fill:#F5F7FA,color:#333333,stroke:#005D7B,stroke-width:2px
        MCPClient["MCP Client\n(连接管理)"]:::infra --> MCPServer["MCP Server\n(功能接口)"]:::business
    end

    subgraph Data["数据/服务层"]
        direction LR
        style Data fill:#F5F7FA,color:#333333,stroke:#005D7B,stroke-width:2px
        LocalFiles["本地文件\nGit 仓库"]:::storage
        ExternalAPI["外部 API\nGitHub / 天气"]:::storage
    end

    App --> MCPClient
    MCPServer --> LocalFiles
    MCPServer --> ExternalAPI

    linkStyle default stroke-width:2px,stroke:#333333,opacity:0.8
```

### 2. Detailed Explanation of Core Components

| Component | Role | Responsibility | Representative Products |
|------|------|------|---------|
| **MCP Host** | User interaction layer | Runs AI applications, hosts the LLM, and manages MCP Clients | Claude Desktop, VS Code (Cline), Cursor |
| **MCP Client** | Connection management layer | Establishes a 1:1 connection with the MCP Server and forwards JSON-RPC requests | Integrated inside the Host |
| **MCP Server** | Capability exposure layer | Implements the MCP protocol and exposes capabilities such as Resources/Tools | Developed by developers using the SDK |
| **Data Source** | Data/service layer | Provides actual data or performs operations | File system, database, external API |

**Important Features**:

1. **One-to-many relationship**: One Host can manage multiple Clients, and each Client corresponds to one Server
2. **Decoupled design**: The Client and Server communicate via JSON-RPC and do not depend on specific implementations
3. **Multi-instance support**: Multiple MCP Servers with different functions can be connected at the same time

### 3. Complete Workflow

```mermaid
sequenceDiagram
    participant U as User
    participant H as Host (LLM)
    participant C as MCP Client
    participant S as MCP Server
    participant D as Data Source

    U->>H: 提问: "分析这个仓库的最新提交"
    H->>H: 思考 (Chain of Thought)
    H->>C: Call Tool: list_commits()
    C->>S: JSON-RPC Request<br/>{method: "tools/call", params: ...}
    S->>D: Fetch Git Logs
    D-->>S: Return Logs
    S-->>C: JSON-RPC Response<br/>{result: ...}
    C-->>H: Tool Output
    H->>H: 思考与总结
    H-->>U: 返回分析结果
```

| Step | Description | Key Point |
|------|------|--------|
| **1. User request** | The user sends a question through the Host | The Host first receives the user input |
| **2. LLM reasoning** | The LLM inside the Host determines whether external capabilities are needed | Uses Chain of Thought for reasoning |
| **3. Tool invocation** | The LLM decides which Tool to invoke | Initiates the invocation through the Client |
| **4. Protocol conversion** | The Client converts the invocation into a JSON-RPC request | Standardized message format |
| **5. Server processing** | The MCP Server parses the request and accesses the data source | The actual executor of business logic |
| **6. Data return** | The result is returned to the LLM along the original path | JSON-RPC Response |
| **7. Final generation** | The LLM combines the tool results to generate the final reply | The core part of the user experience |

---

## VI. Communication Protocol: JSON-RPC 2.0

### 1. Why Choose JSON-RPC 2.0?

| Advantage | Description |
|------|------|
| **Lightweight** | No Protobuf compilation required, lowering the barrier to integration; JSON Schema is needed to validate Tool input parameters |
| **Transport-agnostic** | Can run on top of various transport layers such as stdio, HTTP, and WebSocket |
| **Easy to debug** | Plain-text format, convenient for manual reading and debugging |
| **Widely supported** | Almost all programming languages have mature JSON-RPC libraries |

### 2. JSON-RPC Message Format

```json
// 请求
{
  "jsonrpc": "2.0",
  "method": "tools/call",
  "params": {
    "name": "read_file",
    "arguments": { "path": "/path/to/file.txt" }
  },
  "id": 1
}

// 响应
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "文件内容..."
      }
    ]
  }
}
```

### 3. JSON-RPC vs RESTful

| Comparison Dimension | HTTP (RESTful) | JSON-RPC |
|---------|----------------|----------|
| **Semantic model** | Resource-Oriented | Action-Oriented |
| **Invocation method** | GET/POST/PUT/DELETE + URI | method name + parameters |
| **Data format** | Flexible (JSON/XML/HTML) | Strict JSON |
| **Features** | Rich (status codes/caching/redirects) | Minimal (RPC specification only) |
| **Use cases** | Public APIs, web services | Internal communication, tool invocation |

---

## VII. Transport Layer Details

### 1. stdio (Standard Input/Output)

| Feature | Description |
|------|------|
| **Use Cases** | Local inter-process communication (IPC) |
| **Implementation** | The Host launches the MCP Server as a child process and communicates via stdin/stdout |
| **Advantages** | Extremely lightweight, no network overhead, fast startup |
| **Typical Applications** | Claude Desktop, local IDE plugins |

**Security Note**: In stdio mode, the MCP Server has the same permissions as the Host, and a malicious Server can read arbitrary files. Production environments must adopt the following protective measures:

- **System-level isolation**: Introduce sandboxes based on cgroups and namespaces (such as Docker/gVisor); it is recommended to limit CPU to < 10% quota and memory to < 512MB
- **Process management**: Configure SIGTERM/SIGKILL graceful exit hooks for child processes to prevent zombie processes
- **Source code audit**: Review the source code of community Servers and only use trusted sources

### 2. Streamable HTTP (Recommended)

MCP protocol version `2025-03-26` officially introduced the Streamable HTTP transport method, replacing the old HTTP+SSE.

| Feature | Description |
|------|------|
| **Use Cases** | Remote deployment, standalone services, production environments |
| **Implementation** | Single endpoint (e.g., `/mcp`); the client sends JSON-RPC requests via POST, and the server returns JSON responses or SSE streams as needed |
| **Advantages** | Good standards compatibility (load balancers, API gateways, and CORS middleware work out of the box), with independent authentication per request |
| **Typical Applications** | Web applications, team-shared MCP services, cloud-hosted MCP Servers |

**Core Mechanisms of Streamable HTTP**:

| Capability | Description |
|------|------|
| **Single-endpoint interaction** | All client-to-server messages are sent to the same endpoint via POST |
| **Flexible responses** | The server returns `application/json` (simple request-response) or `text/event-stream` (streaming push) |
| **Session management** | A session ID is assigned via the `Mcp-Session-Id` response header, and the client includes it in subsequent requests |
| **Resumability** | Based on SSE event IDs + the `Last-Event-ID` request header, message redelivery after reconnection is implemented |

**Streamable HTTP vs. Legacy HTTP+SSE**:

| Comparison Dimension | Legacy HTTP+SSE (Deprecated) | Streamable HTTP (Currently Recommended) |
|---------|----------------------|---------------------------|
| **Number of endpoints** | Two (`/sse` + `/sse/messages`) | One (e.g., `/mcp`) |
| **Connection model** | A persistent SSE connection must be maintained | Standard HTTP request-response, with SSE optional |
| **Authentication** | Verified only when the connection is established | Each POST request carries an `Authorization` header and is authenticated individually |
| **Infrastructure** | Requires sticky sessions | Naturally compatible with standard HTTP infrastructure |

### 3. Choosing a Transport Method

| Scenario | Recommended Transport Method |
|------|-------------|
| Local development and debugging | stdio |
| Claude Desktop / local IDE plugins | stdio |
| Production web applications | Streamable HTTP |
| Team-shared MCP services | Streamable HTTP |
| Requires OAuth 2.0 / API Key authentication | Streamable HTTP |

---

## VIII. Engineering Practice

### 1. Tool Granularity Design

**Principle: Single responsibility, clear semantics**

| Negative Example | Positive Example |
|---------|---------|
| `execute_sql(sql)` | `get_user_by_id(id)` / `list_active_orders()` |
| `file_operation(op, path, data)` | `read_file(path)` / `write_file(path, content)` |
| `database(action, params)` | `query_userByEmail(email)` / `updateUserProfile(id, data)` |

**Design Recommendations**:

- Tool names should use the **verb + noun** form: `get_`, `list_`, `create_`, `update_`, `delete_`
- Parameter types should be **explicit and verifiable**: define them using JSON Schema
- Avoid over-abstraction: do not cram multiple operations into a single tool

### 2. Context Window Management

| Problem | Consequence | Solution |
|------|------|---------|
| Context overflow | LLM cannot process the full content | Implement **Chunking** logic |
| Lost in the middle | LLM ignores content in the middle of the context | Provide **Summarization** |
| Excessive token consumption | Costs too high | Implement **on-demand loading** and **incremental synchronization** |
| **OOM risk** | Memory overflow causes the Server to be killed | Strictly limit the size of a single resource (e.g., < 10MB) |

> **Note**: Since the MCP Server is model-agnostic, it is strictly forbidden to hardcode a specific model's Tokenizer (such as `tiktoken`) for precomputation.

### 3. Error Handling

| Error Type | Handling Method |
|---------|---------|
| **Parameter validation failure** | Return a clear error message and suggestions |
| **Insufficient permissions** | Explain the required permissions and how to apply for them (error code `-32003`) |
| **Resource does not exist** | Return error code `-32004` |
| **Service temporarily unavailable** | Provide a retry mechanism and estimated recovery time |
| **Partial failure** | Clearly state which operations succeeded and which failed |

### 4. Security Protection

| Risk | Protection Measure |
|------|---------|
| **Path traversal attack** | Validate file paths and restrict accessible directories |
| **SQL injection** | Use parameterized queries and prohibit SQL concatenation |
| **Sensitive information leakage** | Apply desensitization and avoid returning complete credentials |
| **Resource abuse** | Implement rate limiting and quota management |

### 5. Debugging Tools

- **MCP Inspector**: The official debugging tool, which can simulate a Host sending requests

  ```bash
  npx @modelcontextprotocol/inspector node my-server.js
  ```

---

## IX. Quick Start

### 1. Install the MCP SDK

```bash
# Python
pip install mcp

# Node.js
npm install @modelcontextprotocol/sdk
```

### 2. Create an MCP Server (Python)

```python
from mcp.server import Server
from mcp.types import Tool, TextContent

# 创建 Server 实例
server = Server("my-mcp-server")

# 定义 Tool
@server.tool()
async def get_weather(city: str) -> str:
    """获取指定城市的天气信息"""
    return f"{city} 今天晴天，温度 25°C"

# 定义 Resource
@server.resource("weather://forecast")
async def weather_forecast() -> str:
    """返回未来一周天气预报"""
    return "未来七天天气预报..."

# 启动 Server
if __name__ == "__main__":
    server.run()
```

### 3. Configuration Example (Claude Desktop)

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

> **Engineering tip**: In a production environment, use the Python interpreter path from your virtual environment, or preferably use `uvx`:
>
> ```json
> {
>   "command": "uvx",
>   "args": ["--from", "mcp", "python", "/path/to/my_server.py"]
> }
> ```

---

## X. Application Scenarios

| Scenario | Description | MCP Advantages |
|------|------|---------|
| **Database Q&A** | LLM connects to enterprise databases for queries | Standardized SQL tool invocation |
| **Document Processing** | Retrieve and analyze large volumes of documents | Unified resource access interface |
| **API Integration** | Call external APIs to obtain real-time data | Declarative tool definitions |
| **Code Assistant** | Access code repositories and file systems | Secure sandboxed resource access |
| **Multi-Model Orchestration** | Coordinate collaboration among multiple LLMs | Centralized context management |

---

## XI. Summary

The MCP protocol brings the fragmented problem of tool integration in AI application development onto a unified protocol layer.

**Review of key points**:

1. **What MCP is**: The "USB-C interface" of the AI field, which unifies the communication specification between LLMs and external tools through JSON-RPC 2.0
2. **Four core capabilities**: Resources (read-only data), Tools (executable actions), Prompts (preset instructions), Sampling (requesting LLM inference)
3. **Four-layer architecture**: Host → Client → Server → Data Source, one-to-many connections, transparent to the model
4. **Transport methods**: stdio (local), Streamable HTTP (remote), each with its own applicable scenarios
5. **Differences from other concepts**: MCP is a protocol standard, Function Calling is an LLM capability, and Agent is an application-layer system

**Learning suggestions**:

1. **Get hands-on**: Write a simple MCP Server to understand the Host-Client-Server interaction flow
2. **Read the official documentation**: The MCP specification is still evolving rapidly, so keep an eye on the official documentation
3. **Follow the ecosystem**: Awesome MCP Servers collects a large number of open-source implementations and is great material for learning

---

## References

- [MCP Official Documentation](https://modelcontextprotocol.io/)
- [MCP GitHub Repository](https://github.com/modelcontextprotocol)
- [MCP Chinese Site](https://mcpcn.com/)
