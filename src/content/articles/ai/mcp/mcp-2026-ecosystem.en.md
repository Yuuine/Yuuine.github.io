---
translationOf: /ai/mcp/mcp-2026-ecosystem/
locale: en
sourceHash: 81d25996086fb2a11869ac69dcb3698b6399bf8848874f137bd8ac4081ba0b95
engine: deepseek-chat
translatedAt: '2026-12-14'
reviewed: false
codeMode: all
title: MCP 2026 Ecosystem Overview
description: >-
  Based on first-hand research of official specifications and GitHub
  repositories, this article reviews the ecosystem evolution of MCP from its
  first version in 2024 to 2026: specification version changes, three major SDK
  versions, the official registry, interactive UI extensions, and governance
  structure.
---
If you learned about MCP in 2024, it was a tool-calling protocol based on JSON-RPC 2.0—"the USB-C port for AI."

But by June 2026, MCP has changed so much that it needs to be re-understood. The specification has gone through 8 iterations, all three major SDKs have released major versions simultaneously, there is now an official server registry, and it can even render interactive UI directly in a chat window.

This article is based on first-hand data from the official MCP specification site and GitHub repository, and explains clearly what MCP has become by 2026.

> The previous [What is MCP?](/ai/mcp/introduceMCP/) introduced the protocol basics; this article is the "update patch" for 2026.

---

## Specification Versions: From 2024-10-07 to Now

The MCP specification uses dates as version numbers (YYYY-MM-DD), and there are 8 versions so far:

| Version | Release Date | Description |
|------|---------|------|
| 2024-10-07 | 2024-11-06 | First public version, basic JSON-RPC + stdio |
| 2024-11-05 | 2025-01-17 | Protocol refinements |
| 2024-11-05-final | 2025-03-26 | Summary of backward-compatible patches |
| 2025-03-26 | 2025-03-26 | **Introduced Streamable HTTP** |
| 2025-06-18 | 2025-06-18 | Features such as structured output |
| **2025-11-25** | **2025-11-25** | **Current latest stable version**, OAuth enhancements, Tasks, governance structure |
| 2026-07-28-RC | Pre-release | Statelessness, MRTR, feature deprecation (major changes, covered separately later) |

> Source: [github.com/modelcontextprotocol/specification/releases](https://github.com/modelcontextprotocol/specification/releases)

A few key milestones:

**2025-03-26: Streamable HTTP arrives.** Before this, the remote transport used HTTP+SSE; on 2025-03-26 it was replaced by Streamable HTTP—a single HTTP endpoint supports POST and GET, the server can optionally respond with SSE streaming, and it also supports session management and reconnection after disconnection. The old HTTP+SSE was officially deprecated in 2025-11-25.

**2025-11-25: Governance structure established.** This version is not just a technical update; it marks MCP's transformation from "Anthropic's project" into a "community-driven open standard." It formally established the governance structure (SEP-932), the working group and interest group mechanism (SEP-1302), and the SDK tiering system (SEP-1730). The specific governance details are covered separately later.

> Source: [2025-11-25 Changelog](https://modelcontextprotocol.io/specification/2025-11-25/changelog)

---

## Draft Version: MCP's Biggest "Facelift"

2026-07-28-RC is the release candidate for the next version of the specification, and the draft has been published at [specification/draft](https://modelcontextprotocol.io/specification/draft). The scope of changes in this version far exceeds any previous update—calling it a "facelift" for MCP is no exaggeration.

### Statelessness (SEP-2575)

The most explosive change. In the current version, the client and server must first go through an `initialize`/`notifications/initialized` handshake to establish a session, and all subsequent requests depend on that session state. The new version eliminates this handshake.

Before:

```
Client → Server: InitializeRequest (with capability declaration)
Server → Client: InitializeResponse (with server capabilities)
Client → Server: InitializedNotification
// All subsequent requests depend on the session
```

After:

```
// Each request carries its own complete context and is sent on the fly
Client → Server: any request
  _meta:
    io.modelcontextprotocol/protocolVersion: "2026-07-28"
    io.modelcontextprotocol/clientInfo: {name: "...", version: "..."}
    io.modelcontextprotocol/clientCapabilities: {...}
```

A new `server/discover` RPC method has been added, which servers must implement to broadcast the protocol versions and capabilities they support.

Honestly, the impact of this change is much bigger than it looks. Statelessness means MCP servers can be deployed and horizontally scaled like ordinary HTTP APIs, with no need to maintain sessions—every request is independent. For microservice architectures, it's a perfect match.

> Source: [Draft Changelog - SEP-2575](https://modelcontextprotocol.io/specification/draft/changelog)

### Removal of Protocol-Level Sessions (SEP-2567)

As a companion to statelessness, the `Mcp-Session-Id` HTTP header is removed entirely. List endpoints such as `tools/list`, `resources/list`, and `prompts/list` no longer vary by connection. If a server needs state across calls, it has to figure that out itself—for example, by passing a state handle as an ordinary tool parameter.

> Source: [Draft Changelog - SEP-2567](https://modelcontextprotocol.io/specification/draft/changelog)

### MRTR Multi Round-Trip Requests Pattern (SEP-2322)

Previously, when a server wanted extra information from the client (for example, asking the user to choose a directory or confirm an operation), it used server-initiated requests such as `roots/list` and `sampling/createMessage`. The new version replaces this mechanism with the MRTR (Multi Round-Trip Requests) pattern.

The idea behind MRTR is: the server returns `inputRequests` in its response (what information I still need), and the client provides it in the next request via `inputResponses`. This is much clearer than the previous approach of "the server calling back into the client."

> Source: [Draft Changelog - SEP-2322](https://modelcontextprotocol.io/specification/draft/changelog)

### Feature Deprecations (SEP-2577, SEP-2596)

The new version deprecates a batch of features:

| Deprecated Feature | Why It's Deprecated | Replacement |
|---------|-----------|---------|
| **Roots** | Low usage, adds protocol complexity | Pass via tool parameters, resource URIs, or server configuration |
| **Sampling** | The pattern of the server calling back into the client's LLM is too convoluted | Integrate LLM vendor APIs directly |
| **Logging** | Overlaps with the OpenTelemetry ecosystem | stderr (stdio) or OpenTelemetry |
| **HTTP+SSE transport** | Replaced by Streamable HTTP | Migrate to Streamable HTTP |

MCP now has formal feature lifecycle management: Active → Deprecated → Removed, with a deprecation window of at least 12 months. Just migrate accordingly—no need to panic.

> Source: [Draft Changelog - SEP-2577](https://modelcontextprotocol.io/specification/draft/changelog)

### Other Changes Worth Noting

- **Tasks moved to an extension** (SEP-2663): Removed from the core protocol and turned into the `io.modelcontextprotocol/tasks` extension. If you've never used Tasks, this doesn't concern you
- **Cache support** (SEP-2549): Results of list and read operations gain new `ttlMs` (freshness hint) and `cacheScope` (`public`/`private`) fields. Clients can cache results to reduce unnecessary requests
- **HTTP standardization** (SEP-2243): Streamable HTTP POST requests must carry the standard `Mcp-Method` and `Mcp-Name` headers, and custom headers can be passed from tool parameters via `x-mcp-header`
- **OpenTelemetry integration** (SEP-414): `_meta` defines propagation conventions for `traceparent`, `tracestate`, and `baggage`. Teams with observability requirements can now integrate
- **Extension fields**: `ClientCapabilities` and `ServerCapabilities` gain a new `extensions` field, leaving room for future optional extensions outside the core protocol

> Source: [Draft Changelog](https://modelcontextprotocol.io/specification/draft/changelog)

---

## SDK Ecosystem: Three Major SDKs Release Major Versions Simultaneously

2026 is the "major version year" for MCP SDKs.

### TypeScript SDK

| Item | Information |
|------|------|
| Current stable version | v1.27.2 (2026-05-29) |
| v2 status | v2.0.0-alpha.2, stable expected in Q3 2026 |
| Stars | 12.7k |
| Runtimes | Node.js, Bun, Deno |

The TypeScript SDK is structured as a monorepo, split into several independent packages:

- `@modelcontextprotocol/server` — build MCP servers
- `@modelcontextprotocol/client` — build MCP clients
- `@modelcontextprotocol/node` — Node.js Streamable HTTP transport
- `@modelcontextprotocol/express` — Express integration
- `@modelcontextprotocol/hono` — Hono integration

One highlight of v2 is the introduction of **Standard Schema** support: schemas for tools and prompts can use Zod v4, Valibot, or ArkType, no longer tied to Zod.

> Source: [github.com/modelcontextprotocol/typescript-sdk](https://github.com/modelcontextprotocol/typescript-sdk)

### Java SDK

This one is most relevant to us Java backend developers.

| Item | Information |
|------|------|
| Current version | v2.0.0 (2026-06-11, released just a few days ago) |
| Stars | 3.5k |
| Java version | Java 17+ |
| License | MIT |

v2.0.0 is the first major version since 1.x, with deep integration with Spring AI. The modules are split as follows:

| Module | Purpose |
|------|------|
| `mcp-bom` | Dependency version management (BOM) |
| `mcp-core` | Core implementation, supporting STDIO, JDK HttpClient, Servlet |
| `mcp-json-jackson2` | Jackson 2 JSON binding |
| `mcp-json-jackson3` | Jackson 3 JSON binding (default) |
| `mcp` | Convenience bundle (core + Jackson 3) |
| `mcp-test` | Testing utilities |
| `conformance-tests` | MCP conformance test suite |

Several design decisions are worth noting:

- **Reactive programming model**: Based on Project Reactor's Reactive Streams, while also providing a synchronous facade. A natural fit with Spring WebFlux
- **JSON serialization abstraction**: Jackson is abstracted through the `io.modelcontextprotocol.json` package, without locking in a specific implementation
- **Observability**: SLF4J logging + Reactor Context propagation, compatible with Micrometer and OpenTelemetry

**Conformance test results** (v0.1.15):

| Test suite | Result |
|---------|------|
| Server | ✅ 40/40 passed |
| Client | 🟡 9/10 passed |
| Auth (Spring) | 🟡 98.9% passed |

The server side passes 100%, showing that the protocol implementation is complete. The small gaps in Client and Auth should be closed in subsequent versions.

**Spring AI integration** — Spring AI 2.0+ provides:

- MCP Annotations — annotation-driven server/client method handling
- MCP Security — OAuth 2.0 and API Key security support
- Spring Boot Starter — bootstrap directly via [start.spring.io](https://start.spring.io)

To get started quickly, create a project via Spring Initializr, add the `spring-ai-starter-mcp-server` dependency, and define tool methods with the `@McpTool` annotation.

> Source: [github.com/modelcontextprotocol/java-sdk](https://github.com/modelcontextprotocol/java-sdk)

### Python SDK

| Item | Information |
|------|------|
| Current stable version | v1.27.2 (2026-05-29) |
| v2 pre-release | v2.0.0a1 (2026-06-11), stable target 2026-07-27 |
| Stars | 23.3k (highest among the three SDKs) |

The Python SDK's high-level interface is called `FastMCP`, supporting Resources, Tools, Prompts, and Elicitation (form mode and URL mode); for authentication it implements OAuth 2.1 Resource Server (RFC 9728).

On the transport side, **Streamable HTTP** is now the recommended choice for production deployments, and SSE can basically be retired.

```python
# Install
uv add "mcp[cli]"

# Development and debugging
uv run mcp dev server.py

# Register to Claude Desktop
uv run mcp install server.py
```

> Source: [github.com/modelcontextprotocol/python-sdk](https://github.com/modelcontextprotocol/python-sdk)

### And 7 More Official SDKs

In addition to the three above, the official project also maintains SDKs for **C#, Go, Kotlin, PHP, Ruby, Rust, and Swift**. That makes 10 languages in total, with quite broad coverage.

> Source: [modelcontextprotocol.io/introduction](https://modelcontextprotocol.io/introduction)

---

## MCP Registry: No More Searching Everywhere for MCP Servers

MCP Registry is the official registry for MCP servers, similar to what npm is for Node.js packages. In the past, finding an MCP server meant searching on GitHub or digging through the awesome-mcp-servers list; now there is a unified place for it.

| Item | Information |
|------|------|
| URL | [registry.modelcontextprotocol.io](https://registry.modelcontextprotocol.io) |
| GitHub | [github.com/modelcontextprotocol/registry](https://github.com/modelcontextprotocol/registry) |
| Status | Preview stage, API v0.1 is frozen |
| Latest version | v1.7.9 (2026-05-12) |
| Tech stack | Go (92.6%) + PostgreSQL |

### How do you publish your own MCP server?

The Registry provides a `mcp-publisher` CLI tool that supports four authentication methods:

| Authentication method | Description | Who it's for |
|---------|------|--------|
| GitHub OAuth | Log in with a GitHub account to publish | Individual developers |
| GitHub OIDC | Publish from GitHub Actions | CI/CD automation |
| DNS verification | Prove domain ownership through DNS records | Organizations/enterprises |
| HTTP verification | Prove domain ownership through HTTP requests | Organizations/enterprises |

One pitfall to note: the Registry enforces **namespace ownership verification**. For example, if you want to publish a server for `io.github.zhangsan/...`, you must log in with the GitHub account `zhangsan`, or run it in their Actions. Don't think about publishing under someone else's name.

> Source: [github.com/modelcontextprotocol/registry](https://github.com/modelcontextprotocol/registry)

---

## MCP Apps: Running Interactive UIs in the Chat Window

This extension is quite interesting. MCP Apps allows servers to return **interactive HTML interfaces** that render directly in the chat window. Previously, MCP tools could only return text, images, and structured data; now they can return a complete interactive application.

### How does it work?

When an LLM calls a tool that supports MCP Apps:

1. The tool description includes a `_meta.ui.resourceUri` field pointing to a `ui://` resource
2. The Host fetches this resource (HTML + JS + CSS) from the server
3. It renders in the chat using a sandboxed `<iframe>`
4. The App and Host communicate bidirectionally via a postMessage JSON-RPC protocol

The App can call MCP tools, send messages, and update context, but it runs in a sandbox—it cannot access the parent page's DOM, cookies, or localStorage, nor can it navigate the parent page. No need to worry about security here.

### What scenarios is it useful for?

- **Data visualization**: Interactive maps and charts with click-to-drill-down
- **Complex configuration**: Form-based deployment options with validation and defaults
- **Rich media previews**: PDF viewers, 3D models
- **Real-time monitoring**: Continuously updating dashboards
- **Multi-step workflows**: Approvals, code reviews

### Which clients support it?

Clients that currently support MCP Apps: **Claude**, **Claude Desktop**, **VS Code GitHub Copilot**, **Goose**, **Postman**, **MCPJam**, **Archestra.AI**.

On the framework side, official example templates are provided for React, Vue, Svelte, Preact, Solid, and vanilla JS. The `App` class in the `@modelcontextprotocol/ext-apps` package is optional; you can also implement the postMessage protocol directly with zero dependencies.

> Source: [modelcontextprotocol.io/extensions/apps/overview](https://modelcontextprotocol.io/extensions/apps/overview)

---

## Governance: MCP Is No Longer Anthropic's "Private Project"

MCP is now hosted by the **Linux Foundation**, with the legal entity "Model Context Protocol, a Series of LF Projects, LLC". The code uses the Apache License 2.0, and the documentation uses Creative Commons BY 4.0.

### Who's in charge?

| Role | Responsibility |
|------|--------|
| Lead Maintainers (BDFL) | Final decision-makers; currently David Soria Parra and Den Delimarsky |
| Core Maintainers | Set direction; 7 people |
| Maintainers | Manage the various working groups, SDKs, and components |
| Contributors | File issues, submit PRs, and participate in discussions |

There's a good principle here: **governance membership is based on individual ability, not on the company you work for**. No seats are reserved for any company.

MCP co-inventor Justin Spahr-Summers has transitioned to Emeritus status.

### The SEP Process

Want to propose a change to the MCP specification? Go through the SEP (Specification Enhancement Proposal) process. There are currently **42 SEPs** in total, covering both technical ones (JSON Schema, OAuth, HTTP standardization) and governance ones (contributor ladder, working group charters). New features must go through a SEP to enter the specification, and final SEPs must pass conformance tests (SEP-2484).

> Source: [modelcontextprotocol.io/community/governance](https://modelcontextprotocol.io/community/governance)

---

## Final Thoughts

It took MCP less than two years to grow from a protocol into a complete ecosystem. A few trends are worth noting:

**The protocol is subtracting, while the ecosystem is adding.** The direction of the draft version is clear: stateless, removal of the handshake, deprecation of low-frequency features, making the protocol itself simpler. At the same time, the ecosystem is expanding rapidly: MCP Apps provides interactive UI capabilities, MCP Registry unifies server discovery, and 42 SEPs are steadily moving forward.

**Governance has run ahead of technology.** Many open-source projects build the technology first and then add governance; MCP is the reverse: Linux Foundation hosting, clear role definitions, the SEP process, and feature lifecycle management. These "non-technical" things have instead laid the foundation for MCP's long-term vitality.

**A window of opportunity for Java developers.** The Java SDK v2.0.0 has just been released, Spring AI integration is already in place, and the server side passes conformance tests 100%. Now is a good time to enter and build MCP servers.

With the official release on 2026-07-28, the three major SDKs v2 stabilizing, and the MCP Apps ecosystem expanding, there is more to come.

---

> **References**:
> - [MCP Official Specification](https://modelcontextprotocol.io/specification)
> - [MCP Specification GitHub Repository](https://github.com/modelcontextprotocol/specification)
> - [MCP TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk)
> - [MCP Java SDK](https://github.com/modelcontextprotocol/java-sdk)
> - [MCP Python SDK](https://github.com/modelcontextprotocol/python-sdk)
> - [MCP Registry](https://github.com/modelcontextprotocol/registry)
> - [MCP Apps Documentation](https://modelcontextprotocol.io/extensions/apps/overview)
> - [MCP Governance Documentation](https://modelcontextprotocol.io/community/governance)
> - [MCP SEPs](https://github.com/modelcontextprotocol/specification/tree/main/seps)
