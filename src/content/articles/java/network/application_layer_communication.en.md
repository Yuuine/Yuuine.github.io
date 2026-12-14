---
translationOf: /other/application_layer_communication/
locale: en
sourceHash: c4ac9d0e21e9f5ada41b8f9db345a47789413cba41e139179472f505932de813
engine: deepseek-chat
translatedAt: '2026-12-14'
reviewed: false
codeMode: all
title: Java Network Communication
description: >-
  Introduces mainstream Java communication methods from an application-layer
  perspective, including the characteristics and applicable scenarios of
  protocols such as HTTP, WebSocket, and RPC.
---
## Preface

How does Java communicate with external services? How does it receive requests and send responses? What are the common communication methods? What are their respective characteristics and applicable scenarios?

The following introduction will present the mainstream communication methods currently used by Java systems from the perspective of the application layer. We do not care about transport layer details (TCP/UDP), but instead focus on application layer protocols and communication patterns, and will also introduce mainstream communication frameworks.

---

## Overview

| Communication Method | Synchronous/Asynchronous | Protocol/Style | Typical Use Cases | Main Characteristics |
|----------------|-------------|---------------------------|-------------------|-------------------|
| HTTP/REST      | Primarily synchronous (can be asynchronous)   | HTTP + JSON/XML           | Microservices, Web APIs, frontend-backend interaction | Simple, universal, mature toolchain, cross-language   |
| gRPC           | Synchronous / streaming (bidirectional) | HTTP/2 + Protocol Buffers | High-performance service-to-service calls, internal system communication   | High performance, strongly typed, supports streaming, multi-language   |
| WebSocket      | Full-duplex asynchronous       | WebSocket protocol              | Chat, real-time notifications, online collaboration      | Persistent connection, low latency, server can actively push |
| Message Queue (MQ)       | Asynchronous          | Custom protocols (AMQP, Kafka protocol, etc.)    | Decoupling, peak shaving, event-driven, log collection   | Reliable delivery, high throughput, supports publish/subscribe  |
| Custom TCP/UDP Protocol | Can be synchronous or asynchronous      | Application-defined                     | Gaming, IoT, high-frequency trading       | Flexible, efficient, but high development and operations cost    |

---

## HTTP

HTTP is currently the most commonly used communication method.

When Java uses HTTP communication, the essence is: acting as an HTTP Client or HTTP Server, constructing and parsing HTTP messages.

HTTP messages include:
> Request Line / Status Line
> Headers
> Body

### Java HTTP Client

1. JDK native HttpURLConnection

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
   Synchronous request:

```java
HttpClient client = HttpClient.newHttpClient();

HttpRequest request = HttpRequest.newBuilder()
    .uri(URI.create("https://api.example.com/data"))
    .GET()
    .build();

HttpResponse<String> response =
    client.send(request, HttpResponse.BodyHandlers.ofString());
```

Asynchronous request:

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

4. `Spring WebClient` (recommended)

```java
WebClient client = WebClient.create("https://api.example.com");

String body = client.get()
    .uri("/data")
    .retrieve()
    .bodyToMono(String.class)
    .block();
```

### Java HTTP Server

1. JDK native HttpServer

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

4. WebFlux (HTTP non-blocking Server)

```java
@GetMapping("/hello")
public Mono<String> hello() {
    return Mono.just("hello");
}
```

### HTTP Polling

HTTP polling is a communication pattern in which **the client periodically sends HTTP requests to the server to check whether there is new data**. It is the simplest and most traditional way to achieve "near real-time" updates in web applications.

> WebSocket and SSE can already provide true real-time communication. Polling, because it is **simple, highly compatible, and easy to debug**, can be used in simple scenarios.

#### Basic Principle

1. **The client** automatically sends an HTTP request at a fixed interval (e.g., every 2 seconds)
2. After **the server** receives the request, it immediately returns the current latest data (regardless of whether there are updates)
3. After **the client** receives the response, it processes the data and waits for the next poll

```mermaid
sequenceDiagram
    participant Client
    participant Server
    loop Every N seconds
        Client->>Server: GET /data
        Server-->>Client: { "items": [...] }
        Client->>Client: Update UI
    end
```

#### **Short Polling**

- The client initiates requests at fixed intervals, and the server **responds immediately** (regardless of whether there is new data)
- **The most common form**, i.e., what is usually called "HTTP polling"

Advantages: simple to implement, compatible with all browsers and servers  
Disadvantages:
- A large number of invalid requests (requests are made even when there is no new data)
- High latency (up to the polling interval)
- Wastes bandwidth and server resources

> Example: checking for messages every 5 seconds; even if there are no new messages for 1 hour, 720 requests will still be sent.

---

#### **Long Polling**
- After the client initiates a request, **the server does not respond immediately**; instead, it **suspends the request** until there is new data or a timeout occurs
- Once there is data, the server returns immediately; after the client receives it, it **immediately initiates the next request**

```mermaid
sequenceDiagram
    participant Client
    participant Server
    Client->>Server: GET /data (request 1)
    Note right of Server: No data, suspended
    Server-->>Client: { "new": true } (data available after 5 seconds)
    Client->>Client: Process data
    Client->>Server: GET /data (request 2, initiated immediately)
```

Advantages:
- Reduces invalid requests
- Lower latency (close to real-time)
Disadvantages:
- The server needs to maintain a large number of suspended connections (occupying threads/memory)
- More complex to implement than short polling
- Still based on the request-response model and cannot truly "push"

> Note: Long polling **is not WebSocket**; it is still an HTTP request, only the response is delayed.

---

## Spring MVC

**Spring MVC** is a Servlet-based Web MVC (Model-View-Controller) framework provided by the **Spring Framework**. It is currently the most mainstream Web framework, used to build Web applications and REST APIs, achieving separation of concerns and a loosely coupled architecture at the Web layer.

> REST (Representational State Transfer) is a software architectural style whose core idea is: **through a uniform interface, operate on the "representations" of "resources," achieving decoupling between client and server.**
> A RESTful API is a REST architectural style. The core of a RESTful API is: **through HTTP methods (GET, POST, PUT, DELETE, etc.), operate on resources, achieving decoupling between client and server.**

### 1. **MVC Layered Architecture: Separation of Concerns**
- **Model**: Encapsulates business data and logic (such as Service, DAO, and Domain objects), and does not care about how it is displayed.
- **View**: Responsible for presenting data, and contains no business logic.
- **Controller**: Receives user requests, invokes the Model to process business logic, and selects the appropriate View to render the result.

### 2. **Front Controller (DispatcherServlet) Unified Dispatch**
- All HTTP requests are first received by **`DispatcherServlet`**, which serves as the single entry point.
- It coordinates components such as **HandlerMapping** (finds the controller), **HandlerAdapter** (invokes the method), and **ViewResolver** (resolves the view) to complete the processing flow.

### 3. **Declarative Programming and Annotation-Driven**
- Use annotations such as `@Controller`, `@RequestMapping`, and `@ResponseBody` to define routes and behavior.
- No need to inherit specific classes or implement interfaces, making development simpler and more flexible.

### 4. **Deep Integration with the Spring Framework**
- Controllers, services, and data access objects can all be automatically wired through **Dependency Injection (DI)**.
- Naturally supports Spring features such as AOP, transaction management, internationalization, and validation.

### 5. **Flexible View and Data Format Support**
- Supports multiple view technologies such as Thymeleaf and Freemarker.
- Easily return RESTful responses such as JSON and XML through `HttpMessageConverter`.

> **The core idea of Spring MVC is to build on the MVC pattern, achieve decoupling, reuse, and efficient development at the Web layer through unified dispatch by the front controller, annotation-driven development, and seamless integration with the Spring container.**

---

## Spring WebFlux

Spring WebFlux is a **reactive, non-blocking, asynchronous** web framework introduced in Spring Framework 5.0 (2017) for building modern web applications with high concurrency and low resource consumption. It complements the traditional Servlet-based **Spring MVC (blocking)**.

### 1. Reactive Programming

WebFlux is built on the **Reactive Streams specification** (introduced in Java 9 `java.util.concurrent.Flow`), with the core goal:

> **Handle a large number of concurrent requests with a small number of threads, avoid thread blocking, and improve system throughput and resource utilization.**

**Key characteristics:**
- **Non-blocking I/O**: Does not wait for I/O (such as database or HTTP calls) to complete; instead, it registers callbacks.
- **Backpressure**: Consumers control the data flow rate to prevent producers from overwhelming the system.
- **Event-driven**: Handles requests based on the Event Loop model.

### 2. Two Programming Models

WebFlux supports **two development styles**, but both are reactive under the hood:

**Annotated Controllers (@Controller)**

The syntax is almost identical to Spring MVC, but the return values are reactive types.

```java
@RestController
public class UserController {

    @GetMapping("/users/{id}")
    public Mono<User> getUser(@PathVariable String id) {
        return userService.findById(id); // Return Mono (0 or 1 element)
    }

    @GetMapping("/users")
    public Flux<User> getAllUsers() {
        return userService.findAll(); // Return Flux (0 to N elements)
    }
}
```
Note: The method body must use reactive dependencies (such as R2DBC or WebClient); otherwise, it will still block.

**Functional Endpoints**

APIs are defined using Lambda expressions and routing functions, which is more functional and more flexible.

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

Advantages: no reflection, faster startup, and suitable for dynamic routing or DSL scenarios.

### 3. Reactive Ecosystem (Core)

WebFlux itself does not handle I/O; it relies on **end-to-end reactive components** to deliver its advantages:

| Feature          | Reactive Solution                          | Blocking Solution (incompatible with WebFlux)                    |
|------------------|--------------------------------------------|------------------------------------------------------------------|
| HTTP Client      | **WebClient** (recommended)                | RestTemplate (officially recommended to replace with WebClient)  |
| Database Access  | **R2DBC** (relational), MongoDB Reactive Driver | JDBC, JPA/Hibernate                                         |
| Message Queue    | Reactor Kafka, Reactive RabbitMQ           | JMS, Spring Kafka (blocking)                                     |
| Network Layer    | **Netty** (default), Undertow              | Tomcat, Jetty (Servlet-only, cannot be used in WebFlux non-blocking mode) |

> **Key principle: The entire call chain must be non-blocking!**
> If you call `Thread.sleep()` or JDBC in WebFlux, it will block the Event Loop thread and cause a severe performance degradation.

### 4. Runtime Containers

WebFlux **does not depend on the Servlet API**, so it can run on the following servers:

- **Netty** (default, high-performance asynchronous network framework)
- **Undertow**
- **Servlet 3.1+ containers** (such as Tomcat, Jetty) — but in this case it only "runs compatibly" and cannot take advantage of non-blocking benefits

### 5. Typical Use Cases

1. **API Gateway** (e.g., Spring Cloud Gateway is based on WebFlux)
2. **Real-time data push** (combined with WebSocket + Flux streams)
3. **High-concurrency microservices** (e.g., lightweight services handling tens of thousands of requests per second)
4. **Event-driven architecture** (reactive integration with Kafka, RabbitMQ)

> **Spring WebFlux is the reactive web framework in the Spring ecosystem for high-concurrency, low-latency scenarios. Through non-blocking I/O and reactive streams, it handles massive numbers of connections with very few threads, but it requires the entire chain (database, client, middleware) to support reactivity. It is not a replacement for MVC, but a powerful complement in specific scenarios.**

---

## SSE

**SSE** (Server-Sent Events) is a unidirectional, real-time, text-streaming communication technology based on the HTTP protocol that allows the server to proactively push data to the client (usually a browser) without the client needing to poll.

Defined by the HTML5 specification, it is a lightweight solution for implementing "server-initiated notifications" in modern web development.

In essence:
> Over a single HTTP connection, the server can continuously push data to the client without the client repeatedly sending requests.

**Features**

| Feature            | Description                                                    |
|---------------|-------------------------------------------------------|
| Unidirectional communication          | Only server → client; the client cannot send messages to the server via SSE                       |
| Based on HTTP/HTTPS | Uses the standard HTTP protocol, requiring no special ports or protocols (unlike WebSocket, which requires `ws://`)        |
| Automatic reconnection          | Automatically attempts to reconnect after the client disconnects (retry interval is configurable)                                |
| Text stream format         | Data is pushed line by line as UTF-8 text, supporting JSON, plain text, etc.                       |
| Native browser support       | Modern browsers (Chrome, Firefox, Edge, Safari) have a built-in `EventSource` API |
| No IE support        | Not supported by any version of Internet Explorer (can be degraded via polyfill)           |
| No binary data support      | Text only; large files or audio/video require other solutions (such as WebSocket)                       |



SSE response:
```http
HTTP/1.1 200 OK
Content-Type: text/event-stream
Cache-Control: no-cache
Connection: keep-alive
```

Text chunks are sent in the SSE protocol format, with each message starting with `data:` and ending with two newline characters `\n\n`:
```text
data: {"time": "15:30", "msg": "New order arrived"}\n\n
data: {"time": "16:30", "msg": "New order arrived"}\n\n

data: {"time": "17:30", "msg": "New order arrived"}\n\n
```

Automatic reconnection after disconnection:

If the connection is interrupted, the browser retries once every 3 seconds by default (customizable via `retry: 5000`).

### SSE Protocol Specification

Each message consists of several fields, and a blank line indicates the end of the message:

```text
event: notification        // Optional: custom event type (defaults to "message")
id: 123                    // Optional: message ID, used for recovery after disconnection (Last-Event-ID)
data: This is a message         // Required: message content (can be multiple lines)
data: supports multi-line concatenation
retry: 5000                // Optional: reconnect interval (milliseconds)
```

### SSE in Spring MVC

Spring provides `SseEmitter` as an **SSE protocol encoder + HTTP stream writer**.

Calling in Java
```java
emitter.send("hello");
```

Spring formats it at the underlying level as:
```kotiln
data: hello\n\n
```

Example usage in Spring:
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

**Thread model of SSE in Spring MVC**

Basic thread model: Servlet container thread + long-term occupation

**Request processing flow**:
- The client initiates an SSE request
- The Servlet container (such as Tomcat) allocates a worker thread from the **thread pool** to handle the request
- The Controller method returns `SseEmitter` (or `ResponseBodyEmitter`)
- Spring **does not end the response immediately**, but keeps `HttpServletResponse.getOutputStream()` open
- The thread **continues to hold the connection** for subsequent calls to `emitter.send(...)` to write data to the client

Each SSE connection exclusively occupies one Servlet thread; the thread blocks for a long time and is not released back to the pool until the connection is closed.

This contrasts sharply with the **WebFlux + Netty** model:
- WebFlux uses a small number of Event Loop threads (e.g., 4) to support tens of thousands of SSE connections
- Because Netty uses non-blocking I/O, connections are not bound to threads

**SSE in Spring MVC is "pseudo-asynchronous"—it uses the Servlet asynchronous feature to extend the response, but the underlying layer still relies on blocking I/O and thread binding, so true high concurrency cannot be achieved. If you need to support a large number of SSE connections, WebFlux should be given priority.**

---

## WebSocket

WebSocket is a network protocol that **enables full-duplex, bidirectional, real-time communication over a single TCP connection**, designed specifically for web applications. It addresses the fundamental limitations of the traditional HTTP protocol in real-time interactive scenarios (such as high polling overhead, high latency, and the inability of the server to push data proactively).

**Limitations of traditional HTTP:**
- **Request-response model**: The client must initiate a request before the server can respond.
- **Stateless**: Each request is independent, and session context cannot be maintained (unless relying on Cookies/Sessions).
- **High latency & high overhead**:
    - Polling: Frequent empty requests waste bandwidth and CPU.
    - Long Polling: Suspended connections occupy server resources.
- **No true "push"**: When the server has new data, it cannot proactively notify the client.

> **Goal of WebSocket**: Establish a **persistent, low-latency, bidirectional, lightweight** communication channel.

### Core Features of WebSocket

| Feature               | Description                                      |
|------------------|-----------------------------------------|
| **Full-duplex communication**        | The client and server can **send data simultaneously and independently** without blocking each other             |
| **Single TCP connection**     | After establishment, the same connection is reused, avoiding repeated handshake overhead                     |
| **Low latency**          | Data can be sent immediately without waiting for a request                          |
| **Lightweight protocol header**       | Data frame headers are only 2–14 bytes (HTTP headers are typically several hundred bytes)            |
| **Compatible with HTTP infrastructure** | Uses `ws://` (80) or `wss://` (443), and can traverse firewalls and proxies |
| **Supports text & binary**   | Can transmit JSON, Protobuf, audio/video streams, etc.                 |

---

### WebSocket Lifecycle

#### Phase 1: **Handshake**
The client initiates a "protocol upgrade" request via HTTP:

```http
GET /chat HTTP/1.1
Host: example.com
Upgrade: websocket          // Request upgrade to WebSocket
Connection: Upgrade         // Indicates a protocol switch is requested
Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==  // Random Base64 string
Sec-WebSocket-Version: 13   // Protocol version
```

The server validates and responds:

```http
HTTP/1.1 101 Switching Protocols
Upgrade: websocket
Connection: Upgrade
Sec-WebSocket-Accept: s3pPLMBiTxaQ9kYGzzhZRbK+xOo=  // Key is computed via SHA1+Base64
```

> - The handshake is a standard HTTP request/response
> - Status code `101` indicates "protocol switch successful"
> - After this, **the TCP connection is "taken over" as a WebSocket connection**


#### Phase 2: **Data Framing**
After a successful handshake, both parties exchange data via **WebSocket frames**:

Developers usually **do not need to care about frame details**, as they are handled automatically by the browser/library.


#### Phase 3: **Closing Handshake**
Either party can send a **close frame**, and the other party should respond with the same frame to achieve a graceful close.

```javascript
// JavaScript example
socket.close(1000, "Normal closure"); // 1000 is the standard close code
```

Common close codes:
- `1000`: Normal closure
- `1001`: Endpoint leaving (e.g., page closed)
- `1006`: Abnormal connection interruption (no close frame)

> **WebSocket is a revolutionary protocol born for real-time web applications**:
> - It establishes a persistent TCP channel through a single HTTP handshake,
> - Enabling **low-latency, full-duplex, bidirectional communication** between the client and server,
> - Completely breaking free from the constraints of the HTTP request-response model,
> - Becoming the **de facto standard** for real-time scenarios such as chat, gaming, finance, and IoT.


Although it increases server complexity, in modern cloud-native architectures (such as Kubernetes + WebSocket Gateway), it can already efficiently support millions of concurrent connections.

### Using WebSocket in Spring

The Spring Framework provides native support for WebSocket, mainly through the `spring-boot-starter-websocket` module. Two main approaches are supported:

1. **WebSocket based on the STOMP protocol** (recommended): Provides message broker support and implements the publish/subscribe pattern, suitable for complex real-time applications.
2. **Native WebSocket API** (JSR-356): Lower-level, suitable for simple scenarios.

**The following focuses on Spring native WebSocket (including STOMP)**

#### 1. Add dependencies

Add the following to `pom.xml`:

```xml
    <!-- Spring WebSocket support -->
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

#### 2. Configure WebSocket

Create a configuration class that implements `WebSocketConfigurer`, registers STOMP endpoints, and enables SockJS.

```java
@Configuration
@EnableWebSocketMessageBroker  // Enable STOMP message broker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        // Register the WebSocket endpoint; clients will connect to this path
        // Enable the SockJS fallback option for compatibility with browsers that do not support WebSocket
        registry.addEndpoint("/ws").withSockJS();
    }

    @Override
    public void configureMessageBroker(MessageBrokerRegistry registry) {
        // Enable a simple built-in message broker for broadcasting messages
        // The prefixes that clients subscribe to are "/topic" and "/queue"
        registry.enableSimpleBroker("/topic", "/queue");

        // Application prefix: the destination prefix for messages sent by clients
        registry.setApplicationDestinationPrefixes("/app");
    }
}
```

#### 3. Create a message handling controller

Use `@Controller` and STOMP annotations to handle messages.

```java
@Controller
public class WebSocketController {

    // This method is triggered when the client sends a message to "/app/hello"
    // The returned message is automatically broadcast to "/topic/greetings"
    @MessageMapping("/hello")
    @SendTo("/topic/greetings")
    public String handleGreeting(String message) {
        return "Server received: " + message;
    }
}
```

---

## WebSocket vs HTTP vs SSE

| Feature | WebSocket | HTTP (short/long polling) | SSE (Server-Sent Events) |
|-----------|-----------------|----------------|--------------------------|
| **Communication direction** | Bidirectional | Unidirectional (client→server) | Unidirectional (server→client) |
| **Protocol layer** | Application layer (standalone protocol) | Application layer | Based on HTTP stream |
| **Connection persistence** | Persistent | Short connection / suspended connection | Persistent HTTP stream |
| **Data format** | Text + binary | Arbitrary | Text only (UTF-8) |
| **Browser support** | IE11+ | All | Not supported in IE |
| **Server load** | Low (single connection reuse) | High (polling) / Medium (long polling) | Medium (each connection occupies a thread) |
| **Use cases** | Chat, games, collaborative editing, real-time trading | Low-frequency updates, legacy system compatibility | Real-time notifications, log streaming, stock quotes |

---
