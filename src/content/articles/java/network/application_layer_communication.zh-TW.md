---
translationOf: /other/application_layer_communication/
locale: zh-TW
sourceHash: c4ac9d0e21e9f5ada41b8f9db345a47789413cba41e139179472f505932de813
engine: deepseek-chat
translatedAt: '2026-12-14'
reviewed: false
codeMode: all
title: Java 網路通訊
description: 從應用層角度介紹 Java 主流通訊方式，包括 HTTP、WebSocket、RPC 等協定的特點和適用場景。
---
## 前言

Java 是如何和外部服務進行通訊的？如何接受請求和發送回應？常見的通訊方式有哪些？它們各自的特點和適用場景是什麼？

下面介紹將從應用層的角度介紹目前 Java 系統使用的主流的通訊方式，我們不關心傳輸層細節（TCP/UDP），而是關注應用層協定和通訊模式，同時會介紹主流的通訊框架。

---

## 總覽

| 通訊方式           | 同步/非同步       | 協定/風格                     | 典型用途              | 主要特點              |
|----------------|-------------|---------------------------|-------------------|-------------------|
| HTTP/REST      | 以同步為主（可非同步）   | HTTP + JSON/XML           | 微服務、Web API、前後端互動 | 簡單、通用、工具鏈成熟、跨語言   |
| gRPC           | 同步 / 串流（雙向） | HTTP/2 + Protocol Buffers | 高效能服務間呼叫、內部系統通訊   | 高效能、強型別、支援串流、多語言   |
| WebSocket      | 全雙工非同步       | WebSocket 協定              | 聊天、即時通知、線上協作      | 持久連線、低延遲、伺服器可主動推送 |
| 訊息佇列（MQ）       | 非同步          | 自訂協定（AMQP, Kafka 協定等）    | 解耦、削峰、事件驅動、日誌收集   | 可靠投遞、高吞吐、支援發布/訂閱  |
| 自訂 TCP/UDP 協定 | 可同步可非同步      | 應用自訂                     | 遊戲、IoT、高頻交易       | 靈活、高效，但開發維運成本高    |

---

## HTTP

HTTP 是目前最常用的通訊方式。

Java 使用 HTTP 通訊，本質是：作為 HTTP Client 或 HTTP Server，建構和解析 HTTP 報文。

HTTP 報文包括：
> Request Line / Status Line
> Headers
> Body

### Java HTTP Client

1. JDK 原生 HttpURLConnection

```java
URL url = new URL("https://api.example.com/data");
HttpURLConnection conn = (HttpURLConnection) url.openConnection();

conn.setRequestMethod("GET");
conn.setConnectTimeout(3000);
conn.setReadTimeout(5000);

int code = conn.getResponseCode();
InputStream in = conn.getInputStream();
```

2. `java.net.http.HttpClient` (Java 11+)
   同步請求：

```java
HttpClient client = HttpClient.newHttpClient();

HttpRequest request = HttpRequest.newBuilder()
    .uri(URI.create("https://api.example.com/data"))
    .GET()
    .build();

HttpResponse<String> response =
    client.send(request, HttpResponse.BodyHandlers.ofString());
```

非同步請求：

```java
client.sendAsync(request, HttpResponse.BodyHandlers.ofString())
      .thenAccept(resp -> System.out.println(resp.body()));
```

3. `Apache HttpClient`

```java
CloseableHttpClient client = HttpClients.createDefault();
HttpGet get = new HttpGet("https://api.example.com/data");

CloseableHttpResponse resp = client.execute(get);
```

4. `Spring WebClient` (推薦使用)

```java
WebClient client = WebClient.create("https://api.example.com");

String body = client.get()
    .uri("/data")
    .retrieve()
    .bodyToMono(String.class)
    .block();
```

### Java HTTP Server

1. JDK 原生 HttpServer

```java
HttpServer server = HttpServer.create(new InetSocketAddress(8080), 0);
server.createContext("/hello", exchange -> {
    byte[] resp = "hello".getBytes();
    exchange.sendResponseHeaders(200, resp.length);
    exchange.getResponseBody().write(resp);
});
server.start();
```

2. Servlet API

```java
@WebServlet("/hello")
public class HelloServlet extends HttpServlet {
    protected void doGet(...) {
        resp.getWriter().write("hello");
    }
}
```

3. Spring MVC

```java
@GetMapping("/hello")
public String hello() {
    return "hello";
}
```

4. WebFlux（HTTP 非阻塞 Server）

```java
@GetMapping("/hello")
public Mono<String> hello() {
    return Mono.just("hello");
}
```

### HTTP 輪詢

HTTP 輪詢（Polling）是一種**用戶端定期向伺服器發起 HTTP 請求，以檢查是否有新資料**的通訊模式。它是 Web 應用中實現「近似即時」更新的最簡單、最傳統的方式。

> WebSocket、SSE 已能提供真正的即時通訊，輪詢因其**簡單、相容性好、除錯方便**，可在簡單場景使用

#### 基本原理

1. **用戶端**每隔固定時間（如 2 秒）自動發送一次 HTTP 請求
2. **伺服器**收到請求後，立即返回當前最新的資料（無論是否有更新）
3. **用戶端**收到回應後，處理資料，並等待下一次輪詢

```mermaid
sequenceDiagram
    participant Client
    participant Server
    loop 每隔 N 秒
        Client->>Server: GET /data
        Server-->>Client: { "items": [...] }
        Client->>Client: 更新 UI
    end
```

#### **短輪詢（Short Polling）**

- 用戶端定時發起請求，伺服器**立即回應**（無論有無新資料）
- **最常見形式**，即通常所說的「HTTP 輪詢」

優點：實現簡單、相容所有瀏覽器和伺服器  
缺點：
- 大量無效請求（無新資料時也請求）
- 延遲高（最長可達輪詢間隔）
- 浪費頻寬和伺服器資源

> 範例：每 5 秒查一次訊息，即使 1 小時沒新訊息，也會發 720 次請求。

---

#### **長輪詢（Long Polling）**
- 用戶端發起請求後，**伺服器不立即回應**，而是**掛起請求**，直到有新資料或逾時
- 一旦有資料，伺服器立刻返回；用戶端收到後**立即發起下一次請求**

```mermaid
sequenceDiagram
    participant Client
    participant Server
    Client->>Server: GET /data (請求1)
    Note right of Server: 無資料，掛起
    Server-->>Client: { "new": true } (5秒後有資料)
    Client->>Client: 處理資料
    Client->>Server: GET /data (請求2，立即發起)
```

優點：
- 減少無效請求
- 延遲更低（接近即時）
缺點：
- 伺服器需維持大量掛起連線（佔用執行緒/記憶體）
- 實現比短輪詢複雜
- 仍基於請求-回應模型，無法真正「推送」

> 注意：長輪詢**不是 WebSocket**，它仍是 HTTP 請求，只是回應被延遲了。

---

## Spring MVC

**Spring MVC** 是 **Spring Framework** 提供的基於 Servlet 的 Web MVC（Model-View-Controller）框架，是當前最主流的 Web 框架，用於建構 Web 應用程式和 REST API，實現 Web 層的職責分離與鬆耦合架構。

> REST（Representational State Transfer，表述性狀態轉移）是一種軟體架構風格，其核心思想是：**透過統一介面，對「資源」的「表述」進行操作，實現客戶端與伺服器的解耦。**
> RESTful API 是一種 REST 架構風格，RESTful API 的核心是：**透過 HTTP 方法（GET、POST、PUT、DELETE 等）對資源進行操作，實現客戶端與伺服器的解耦。**

### 1. **MVC 分層架構：關注點分離**
- **Model（模型）**：封裝業務資料和邏輯（如 Service、DAO、Domain 領域物件），不關心如何展示。
- **View（視圖）**：負責資料呈現，不包含業務邏輯。
- **Controller（控制器）**：接收使用者請求，呼叫 Model 處理業務，並選擇合適的 View 渲染結果。

### 2. **前端控制器（DispatcherServlet）統一調度**
- 所有 HTTP 請求首先由 **`DispatcherServlet`** 接收，作為唯一入口。
- 它協調 **HandlerMapping**（找控制器）、**HandlerAdapter**（呼叫方法）、**ViewResolver**（解析視圖）等元件完成處理流程。

### 3. **宣告式程式設計與註解驅動**
- 使用 `@Controller`、`@RequestMapping`、`@ResponseBody` 等註解定義路由和行為。
- 無需繼承特定類別或實作介面，開發更簡潔靈活。

### 4. **與 Spring 框架深度整合**
- 控制器、服務、資料存取物件均可透過 **依賴注入（DI）** 自動裝配。
- 天然支援 AOP、交易管理、國際化、驗證等 Spring 特性。

### 5. **靈活的視圖與資料格式支援**
- 支援 Thymeleaf、Freemarker 等多種視圖技術。
- 透過 `HttpMessageConverter` 輕鬆回傳 JSON、XML 等 RESTful 回應。

> **Spring MVC 的核心思想是以 MVC 模式為基礎，透過前端控制器統一調度、註解驅動開發、與 Spring 容器無縫整合，實現 Web 層的解耦、複用與高效開發。**

---

## Spring WebFlux

Spring WebFlux 是 Spring Framework 5.0（2017 年）引入的**響應式、非阻塞、非同步**的 Web 框架，用於建構高併發、低資源消耗的現代 Web 應用程式，是對傳統基於 Servlet 的 **Spring MVC（阻塞式）** 的補充。

### 1. 響應式程式設計（Reactive Programming）

WebFlux 基於 **響應式流（Reactive Streams）規範**（由 Java 9 引入 `java.util.concurrent.Flow`），核心目標是：

> **用少量執行緒處理大量併發請求，避免執行緒阻塞，提升系統輸送量和資源利用率。**

**關鍵特性：**
- **非阻塞 I/O**：不等待 I/O（如資料庫、HTTP 呼叫）完成，而是註冊回呼。
- **背壓（Backpressure）**：消費者控制資料流速，防止生產者壓垮系統。
- **事件驅動**：基於事件迴圈（Event Loop）模型處理請求。

### 2. 兩種程式設計模型

WebFlux 支援 **兩種開發風格**，但底層都是響應式的：

**註解式控制器（@Controller）**

語法與 Spring MVC 幾乎一致，但回傳值為響應式型別。

```java
@RestController
public class UserController {

    @GetMapping("/users/{id}")
    public Mono<User> getUser(@PathVariable String id) {
        return userService.findById(id); // 傳回 Mono（0 或 1 個元素）
    }

    @GetMapping("/users")
    public Flux<User> getAllUsers() {
        return userService.findAll(); // 傳回 Flux（0 到 N 個元素）
    }
}
```
注意：方法內部必須使用響應式相依元件（如 R2DBC、WebClient），否則仍會阻塞。

**函式式端點（Functional Endpoints）**

使用 Lambda 表達式和路由函式定義 API，更函式式、更靈活。

```java
@Configuration
public class UserRouter {

    @Bean
    public RouterFunction<ServerResponse> userRoutes(UserHandler handler) {
        return route(GET("/users/{id}"), handler::getUser)
               .andRoute(GET("/users"), handler::getAllUsers);
    }
}

@Component
public class UserHandler {
    public Mono<ServerResponse> getUser(ServerRequest request) {
        String id = request.pathVariable("id");
        return userService.findById(id)
                .flatMap(user -> ok().bodyValue(user))
                .switchIfEmpty(notFound().build());
    }
}
```

優點：無反射、啟動更快、適合動態路由或 DSL 場景。

### 3. 響應式生態（核心）

WebFlux 本身不處理 I/O，它依賴**全鏈路響應式元件**才能發揮優勢：

| 功能       | 響應式方案                                  | 阻塞式方案（不相容 WebFlux）                           |
|----------|----------------------------------------|----------------------------------------------|
| HTTP 用戶端 | **WebClient**（推薦）                      | RestTemplate（官方推薦 WebClient 替代）                |
| 資料庫存取    | **R2DBC**（關聯式）、MongoDB Reactive Driver | JDBC、JPA/Hibernate                           |
| 訊息佇列     | Reactor Kafka、Reactive RabbitMQ        | JMS、Spring Kafka（阻塞）                         |
| 網路層      | **Netty**（預設）、Undertow                 | Tomcat、Jetty（僅支援 Servlet，不能用於 WebFlux 非阻塞模式） |

> **關鍵原則：整個呼叫鏈必須是非阻塞的！**  
> 如果在 WebFlux 中呼叫 `Thread.sleep()` 或 JDBC，會阻塞 Event Loop 執行緒，導致效能嚴重下降。

### 4. 執行時容器

WebFlux **不依賴 Servlet API**，因此可在以下伺服器執行：

- **Netty**（預設，高效能非同步網路框架）
- **Undertow**
- **Servlet 3.1+ 容器**（如 Tomcat、Jetty）—— 但此時只是「相容執行」，無法發揮非阻塞優勢

### 5. 典型應用場景

1. **API 閘道**（如 Spring Cloud Gateway 基於 WebFlux）
2. **即時資料推送**（結合 WebSocket + Flux 流）
3. **高併發微服務**（如每秒數萬請求的輕量服務）
4. **事件驅動架構**（與 Kafka、RabbitMQ 響應式整合）

> **Spring WebFlux 是 Spring 生態中面向高併發、低延遲場景的響應式 Web 框架。它透過非阻塞 I/O 和響應式流，用極少執行緒處理海量連線，但要求全鏈路（資料庫、用戶端、中介軟體）都支援響應式。它不是 MVC 的替代品，而是特定場景下的有力補充。**

---

## SSE

**SSE**（Server-Sent Events，伺服器傳送事件）是一種基於 HTTP 協定的單向、即時、文字串流通訊技術，允許伺服器主動向用戶端（通常是瀏覽器）推送資料，而無需用戶端輪詢。

由 HTML5 規範定義，是現代 Web 開發中實現「伺服器主動通知」的輕量級方案。

本質是：
> 在一個 HTTP 連線上，伺服器可以不斷向用戶端推送資料，而不需要用戶端反覆發請求。

**特點**

| 特性            | 說明                                                    |
|---------------|-------------------------------------------------------|
| 單向通訊          | 僅 伺服器 → 用戶端，用戶端不能透過 SSE 向伺服器發送訊息                       |
| 基於 HTTP/HTTPS | 使用標準 HTTP 協定，無需特殊連接埠或協定（如 WebSocket 需要 `ws://`）        |
| 自動重連          | 用戶端斷開後會自動嘗試重連（可設定重試間隔）                                |
| 文字串流格式         | 資料以 UTF-8 文字形式按行推送，支援 JSON、純文字等                       |
| 瀏覽器原生支援       | 現代瀏覽器（Chrome、Firefox、Edge、Safari）內建 `EventSource` API |
| 不支援 IE        | Internet Explorer 所有版本均不支援（可透過 polyfill 降級）           |
| 不支援二進位資料      | 僅限文字，大檔案或影音需用其他方案（如 WebSocket）                       |



SSE 的回應：
```http
HTTP/1.1 200 OK
Content-Type: text/event-stream
Cache-Control: no-cache
Connection: keep-alive
```

按照 SSE 協定格式發送文字區塊，每則訊息以 `data:` 開頭，以兩個換行符 `\n\n` 結尾：
```text
data: {"time": "15:30", "msg": "新訂單到達"}\n\n
data: {"time": "16:30", "msg": "新訂單到達"}\n\n

data: {"time": "17:30", "msg": "新訂單到達"}\n\n
```

斷線自動重連：

若連線中斷，瀏覽器預設每 3 秒重試一次（可透過 `retry: 5000` 自訂）。

### SSE 協定規範

每則訊息由若干欄位組成，空行表示訊息結束：

```text
event: notification        // 可選：自訂事件類型（預設為 "message"）
id: 123                    // 可選：訊息 ID，用於斷線後恢復（Last-Event-ID）
data: 這是一則訊息         // 必填：訊息內容（可多行）
data: 支援多行拼接
retry: 5000                // 可選：重連間隔（毫秒）
```

### Spring MVC 中的 SSE

Spring 提供了 `SseEmitter`，作為**SSE 協定編碼器 + HTTP 串流寫入器**。

在 Java 中呼叫
```java
emitter.send("hello");
```

Spring 會在底層格式化為：
```kotiln
data: hello\n\n
```

Spring 中使用範例：
```java
@GetMapping("/stream")
public SseEmitter stream() {
    SseEmitter emitter = new SseEmitter();
    new Thread(() -> {
        emitter.send("A");
        emitter.send("B");
        emitter.send("C");
    }).start();
    return emitter;
}
```

**SSE 在 Spring MVC 中的執行緒模型**

基本執行緒模型：Servlet 容器執行緒 + 長時間佔用

**請求處理流程**：
- 用戶端發起 SSE 請求
- Servlet 容器（如 Tomcat）從**執行緒池**中分配一個工作執行緒（Worker Thread）處理該請求
- Controller 方法回傳 `SseEmitter`（或 `ResponseBodyEmitter`）
- Spring **不立即結束回應**，而是保持 `HttpServletResponse.getOutputStream()` 開啟
- 該執行緒**持續持有連線**，用於後續呼叫 `emitter.send(...)` 向用戶端寫入資料

每個 SSE 連線獨佔一個 Servlet 執行緒，執行緒長時間阻塞，不會被釋放回池，直到連線關閉。 

這與 **WebFlux + Netty** 的模型形成鮮明對比：
- WebFlux 使用少量 Event Loop 執行緒（如 4 個）可支撐數萬 SSE 連線
- 因為 Netty 是非阻塞 I/O，連線不綁定執行緒

**Spring MVC 中的 SSE 是「偽非同步」——它利用 Servlet 非同步特性延長回應，但底層仍依賴阻塞 I/O 和執行緒綁定，無法實現真正的高併發。若需支援大量 SSE 連線，需要優先考慮 WebFlux。**

---

## WebSocket

WebSocket 是一種**在單一 TCP 連線上實現全雙工、雙向、即時通訊**的網路協定，專為 Web 應用程式設計。它解決了傳統 HTTP 協定在即時互動場景下的根本性限制（如輪詢開銷大、延遲高、無法由伺服器主動推送等）。

**傳統 HTTP 的侷限：**
- **請求-回應模型**：用戶端必須先發起請求，伺服器才能回應。
- **無狀態**：每次請求獨立，無法維持會話上下文（除非靠 Cookie/Session）。
- **高延遲 & 高開銷**：
    - 輪詢（Polling）：頻繁的空請求浪費頻寬和 CPU。
    - 長輪詢（Long Polling）：連線掛起佔用伺服器資源。
- **無法真正「推送」**：伺服器有新資料時，不能主動通知用戶端。

> **WebSocket 的目標**：建立一個**持久、低延遲、雙向、輕量**的通訊通道。

### WebSocket 核心特性

| 特性               | 說明                                      |
|------------------|-----------------------------------------|
| **全雙工通訊**        | 用戶端和伺服器可**同時、獨立地傳送資料**，互不阻塞             |
| **單一 TCP 連線**     | 建立後複用同一個連線，避免重複握手開銷                     |
| **低延遲**          | 資料可立即傳送，無需等待請求                          |
| **輕量級協定標頭**       | 資料幀標頭僅 2~14 位元組（HTTP 標頭通常幾百位元組）            |
| **相容 HTTP 基礎設施** | 使用 `ws://`（80）或 `wss://`（443），可穿透防火牆和代理 |
| **支援文字 & 二進位**   | 可傳輸 JSON、Protobuf、音視訊串流等                 |

---

### WebSocket 生命週期

#### 階段 1：**握手（Handshake）**
用戶端透過 HTTP 發起「協定升級」請求：

```http
GET /chat HTTP/1.1
Host: example.com
Upgrade: websocket          // 請求升級為 WebSocket
Connection: Upgrade         // 表示要切換協定
Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==  // 隨機 Base64 字串
Sec-WebSocket-Version: 13   // 協定版本
```

伺服器驗證並回應：

```http
HTTP/1.1 101 Switching Protocols
Upgrade: websocket
Connection: Upgrade
Sec-WebSocket-Accept: s3pPLMBiTxaQ9kYGzzhZRbK+xOo=  // Key 經 SHA1+Base64 計算得出
```

> - 握手是標準的 HTTP 請求/回應
> - 狀態碼 `101` 表示「協定切換成功」
> - 此後，**TCP 連線被「接管」為 WebSocket 連線**


#### 階段 2：**資料傳輸（Data Framing）**
握手成功後，雙方透過 **WebSocket 幀（Frame）** 交換資料：

開發者通常**無需關心幀細節**，由瀏覽器/函式庫自動處理。


#### 階段 3：**連線關閉（Closing Handshake）**
任一方可傳送 **關閉幀**，對方應回應相同幀，實現優雅關閉。

```javascript
// JavaScript 範例
socket.close(1000, "正常關閉"); // 1000 是標準關閉碼
```

常見關閉碼：
- `1000`：正常關閉
- `1001`：終端離開（如頁面關閉）
- `1006`：連線異常中斷（無關閉幀）

> **WebSocket 是為即時 Web 應用而生的革命性協定**：
> - 它透過一次 HTTP 握手建立持久化 TCP 通道，
> - 實現用戶端與伺服器之間的**低延遲、全雙工、雙向通訊**，
> - 徹底擺脫了 HTTP 請求-回應模型的束縛，
> - 成為聊天、遊戲、金融、IoT 等即時場景的**事實標準**。


雖然增加了伺服器複雜度，但在現代雲原生架構（如 Kubernetes + WebSocket Gateway）下，已能高效支撐百萬級並行連線。

### Spring 中使用 WebSocket

Spring Framework 提供了對 WebSocket 的原生支援，主要透過 `spring-boot-starter-websocket` 模組實現。支援兩種主要方式：

1. **基於 STOMP 協定的 WebSocket**（推薦方式）：提供訊息代理（Broker）支援，實現發布/訂閱模式，適合複雜即時應用。
2. **原生 WebSocket API**（JSR-356）：更底層，適合簡單場景。

**下面重點介紹 Spring 原生 WebSocket （含 STOMP）**

#### 1. 新增依賴

在 `pom.xml` 中新增：

```xml
    <!-- Spring WebSocket 支援 -->
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-websocket</artifactId>
</dependency>
        <!-- Spring Boot Web Starter -->
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-web</artifactId>
</dependency>
```

#### 2. 設定 WebSocket

建立一個設定類別，實現 `WebSocketConfigurer`，註冊 STOMP 端點並啟用 SockJS。

```java
@Configuration
@EnableWebSocketMessageBroker  // 啟用 STOMP 訊息代理
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        // 註冊 WebSocket 端點，用戶端將連線此路徑
        // 啟用 SockJS 回退選項，相容不支援 WebSocket 的瀏覽器
        registry.addEndpoint("/ws").withSockJS();
    }

    @Override
    public void configureMessageBroker(MessageBrokerRegistry registry) {
        // 啟用簡單內建訊息代理，用於廣播訊息
        // 用戶端訂閱的前綴為 "/topic" 和 "/queue"
        registry.enableSimpleBroker("/topic", "/queue");

        // 應用前綴：用戶端傳送訊息的目標前綴
        registry.setApplicationDestinationPrefixes("/app");
    }
}
```

#### 3. 建立訊息處理控制器

使用 `@Controller` 和 STOMP 註解處理訊息。

```java
@Controller
public class WebSocketController {

    // 客戶端傳送訊息到 "/app/hello" 時觸發此方法
    // 返回的訊息會自動廣播到 "/topic/greetings"
    @MessageMapping("/hello")
    @SendTo("/topic/greetings")
    public String handleGreeting(String message) {
        return "Server received: " + message;
    }
}
```

---

## WebSocket vs HTTP vs SSE

| 特性        | WebSocket       | HTTP (短/長輪詢)   | SSE (Server-Sent Events) |
|-----------|-----------------|----------------|--------------------------|
| **通訊方向**  | 雙向              | 單向（客戶端→伺服器）    | 單向（伺服器→客戶端）              |
| **協定層級**  | 應用層（獨立協定）       | 應用層            | 基於 HTTP 串流                |
| **連線持續性** | 持久              | 短連線 / 掛起連線     | 持久 HTTP 串流                |
| **資料格式**  | 文字 + 二進位        | 任意             | 僅文字（UTF-8）               |
| **瀏覽器支援** | IE11+           | 全部             | IE 不支援                   |
| **伺服器壓力** | 低（單連線複用）        | 高（輪詢） / 中（長輪詢） | 中（每個連線佔執行緒）               |
| **適用場景**  | 聊天、遊戲、協同編輯、即時交易 | 低頻更新、相容舊系統     | 即時通知、日誌串流、股票行情            |

---
