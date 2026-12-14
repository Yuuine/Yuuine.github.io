---
translationOf: /ai/rag/LangChain4j/
locale: zh-TW
sourceHash: f5d222fdaa3acdf5551270c2f5c28b94fd52297c8bdb544de6b0b2166caab88a
engine: deepseek-chat
translatedAt: '2026-12-14'
reviewed: false
codeMode: all
title: 詳解 LangChain4j
description: >-
  LangChain4j 是 Java 版本的 LangChain
  函式庫，本文詳解如何使用它建構基於大型語言模型的應用程式，包括多模型支援、鏈式呼叫和工具整合。
---
## 一、什麼是 LangChain4j？

LangChain4j 是 Java 版本的 LangChain 函式庫，為 Java 開發者提供了建構基於大型語言模型（LLM）應用程式的框架。它提供了豐富的元件和工具，簡化了 LLM 應用程式的開發流程。

### 1.1 主要特性

- **多模型支援**：支援 OpenAI、Anthropic、Google、Azure OpenAI 等多種 LLM 服務
- **鏈式呼叫**：提供鏈式 API，便於建構複雜的 LLM 應用程式
- **記憶體管理**：內建對話記憶功能，支援多輪對話
- **工具整合**：支援函式呼叫和外部工具整合
- **向量儲存**：整合多種向量資料庫，支援 RAG 應用程式
- **Agent 智慧代理**：支援智慧代理模式，可自主決策和執行任務

### 1.2 核心元件

- **LanguageModel**：語言模型介面，支援各種 LLM
- **EmbeddingModel**：嵌入模型，用於向量化文字
- **ChatMemory**：對話記憶，維護對話歷史
- **Tool**：工具介面，支援外部功能呼叫
- **Retriever**：檢索器，支援 RAG 應用程式

## 二、環境準備與依賴配置

### 2.1 Maven 依賴配置

推薦使用 langchain4j-bom 管理版本。

在 `pom.xml` 中配置：
```xml
<dependencyManagement>
    <dependencies>
        <dependency>
            <groupId>dev.langchain4j</groupId>
            <artifactId>langchain4j-bom</artifactId>
            <version>1.16.2</version>
            <type>pom</type>
            <scope>import</scope>
        </dependency>
    </dependencies>
</dependencyManagement>

<dependencies>
    <!-- LangChain4j 核心程式庫 -->
    <dependency>
        <groupId>dev.langchain4j</groupId>
        <artifactId>langchain4j</artifactId>
    </dependency>
    
    <!-- OpenAI 整合 -->
    <dependency>
        <groupId>dev.langchain4j</groupId>
        <artifactId>langchain4j-open-ai</artifactId>
    </dependency>
    
    <!-- 向量儲存 - Chroma -->
    <dependency>
        <groupId>dev.langchain4j</groupId>
        <artifactId>langchain4j-chroma</artifactId>
    </dependency>
    
    <!-- 向量儲存 - Qdrant -->
    <dependency>
        <groupId>dev.langchain4j</groupId>
        <artifactId>langchain4j-qdrant</artifactId>
    </dependency>
    
    <!-- Spring Boot 整合 -->
    <dependency>
        <groupId>dev.langchain4j</groupId>
        <artifactId>langchain4j-spring-boot-starter</artifactId>
    </dependency>
</dependencies>
```

### 2.2 環境變數配置

在 `.env` 檔案或系統環境中配置 API 金鑰：

```bash
OPENAI_API_KEY=your_openai_api_key
ANTHROPIC_API_KEY=your_anthropic_api_key
QDRANT_HOST=your_qdrant_host
QDRANT_API_KEY=your_qdrant_api_key
```

## 三、基礎用法

### 3.1 簡單聊天模型呼叫

```java
import dev.langchain4j.model.chat.ChatLanguageModel;
import dev.langchain4j.model.openai.OpenAiChatModel;

public class SimpleChatExample {
    public static void main(String[] args) {
        ChatLanguageModel model = OpenAiChatModel.builder()
                .apiKey(System.getenv("OPENAI_API_KEY"))
                .modelName("gpt-4o-mini")
                .build();
        
        String response = model.generate("你好，介紹一下自己");
        System.out.println(response);
    }
}
```

### 3.2 使用串流回應

```java
import dev.langchain4j.model.chat.StreamingChatLanguageModel;
import dev.langchain4j.model.openai.OpenAiStreamingChatModel;

public class StreamingChatExample {
    public static void main(String[] args) {
        StreamingChatLanguageModel model = OpenAiStreamingChatModel.builder()
                .apiKey(System.getenv("OPENAI_API_KEY"))
                .modelName("gpt-4o-mini")
                .build();
        
        model.generate("請寫一首詩", token -> System.out.print(token));
    }
}
```

### 3.3 對話記憶功能

```java
import dev.langchain4j.memory.ChatMemory;
import dev.langchain4j.memory.chat.MessageWindowChatMemory;
import dev.langchain4j.service.AiServices;

public class ChatMemoryExample {
    interface Assistant {
        String chat(String userMessage);
    }
    
    public static void main(String[] args) {
        ChatLanguageModel model = OpenAiChatModel.builder()
                .apiKey(System.getenv("OPENAI_API_KEY"))
                .build();
        
        ChatMemory chatMemory = MessageWindowChatMemory.builder()
                .maxMessages(10)
                .build();
        
        Assistant assistant = AiServices.builder(Assistant.class)
                .chatLanguageModel(model)
                .chatMemory(chatMemory)
                .build();
        
        System.out.println(assistant.chat("你好"));
        System.out.println(assistant.chat("我的名字是張三"));
        System.out.println(assistant.chat("還記得我的名字嗎？"));
    }
}
```

## 四、進階功能

### 4.1 函式呼叫（工具呼叫）

```java
import dev.langchain4j.agent.tool.Tool;
import dev.langchain4j.service.AiServices;
import dev.langchain4j.service.UserMessage;

public class ToolExample {
    static class Calculator {
        @Tool("計算兩個數字的和")
        public double add(double a, double b) {
            return a + b;
        }
        
        @Tool("計算兩個數字的乘積")
        public double multiply(double a, double b) {
            return a * b;
        }
    }
    
    interface Assistant {
        String chat(@UserMessage String userMessage);
    }
    
    public static void main(String[] args) {
        ChatLanguageModel model = OpenAiChatModel.builder()
                .apiKey(System.getenv("OPENAI_API_KEY"))
                .build();
        
        Assistant assistant = AiServices.builder(Assistant.class)
                .chatLanguageModel(model)
                .tools(new Calculator())
                .build();
        
        System.out.println(assistant.chat("請計算 23.5 + 17.8 的結果"));
    }
}
```

### 4.2 RAG（檢索增強生成）

```java
import dev.langchain4j.data.document.Document;
import dev.langchain4j.data.document.loader.FileSystemDocumentLoader;
import dev.langchain4j.data.document.parser.TextDocumentParser;
import dev.langchain4j.data.embedding.Embedding;
import dev.langchain4j.data.segment.TextSegment;
import dev.langchain4j.memory.chat.MessageWindowChatMemory;
import dev.langchain4j.model.embedding.AllMiniLmL6V2EmbeddingModel;
import dev.langchain4j.model.openai.OpenAiChatModel;
import dev.langchain4j.rag.content.retriever.ContentRetriever;
import dev.langchain4j.rag.content.retriever.EmbeddingStoreContentRetriever;
import dev.langchain4j.service.AiServices;
import dev.langchain4j.store.embedding.EmbeddingStore;
import dev.langchain4j.store.embedding.inmemory.InMemoryEmbeddingStore;
import java.util.List;

public class RagExample {
    interface Assistant {
        String answer(String question);
    }
    
    public static void main(String[] args) {
        Document document = FileSystemDocumentLoader.loadDocument(
                "path/to/your/document.txt", 
                new TextDocumentParser()
        );
        
        AllMiniLmL6V2EmbeddingModel embeddingModel = new AllMiniLmL6V2EmbeddingModel();
        
        List<TextSegment> segments = document.toTextSegments(); // 簡化範例，實際可使用 splitter
        
        EmbeddingStore<TextSegment> embeddingStore = new InMemoryEmbeddingStore<>();
        
        List<Embedding> embeddings = embeddingModel.embedAll(segments).content();
        embeddingStore.addAll(embeddings, segments);
        
        ContentRetriever contentRetriever = EmbeddingStoreContentRetriever.builder()
                .embeddingStore(embeddingStore)
                .embeddingModel(embeddingModel)
                .maxResults(2)
                .minScore(0.7)
                .build();
        
        ChatLanguageModel model = OpenAiChatModel.builder()
                .apiKey(System.getenv("OPENAI_API_KEY"))
                .build();
        
        Assistant assistant = AiServices.builder(Assistant.class)
                .chatLanguageModel(model)
                .chatMemory(MessageWindowChatMemory.withMaxMessages(10))
                .contentRetriever(contentRetriever)
                .build();
        
        String answer = assistant.answer("文件中提到了什麼內容？");
        System.out.println(answer);
    }
}
```

### 4.3 Agent 智慧代理

```java
import dev.langchain4j.agent.tool.Tool;
import dev.langchain4j.memory.chat.MessageWindowChatMemory;
import dev.langchain4j.model.openai.OpenAiChatModel;
import dev.langchain4j.service.AiServices;

import java.util.Date;

public class AgentExample {
    static class Calculator {
        @Tool("計算兩個數字的和")
        public double add(double a, double b) {
            return a + b;
        }
        
        @Tool("取得目前時間")
        public String getCurrentTime() {
            return new Date().toString();
        }
    }
    
    interface Agent {
        String chat(String userMessage);
    }
    
    public static void main(String[] args) {
        ChatLanguageModel model = OpenAiChatModel.builder()
                .apiKey(System.getenv("OPENAI_API_KEY"))
                .build();
        
        Agent agent = AiServices.builder(Agent.class)
                .chatLanguageModel(model)
                .chatMemory(MessageWindowChatMemory.withMaxMessages(10))
                .tools(new Calculator())
                .build();
        
        System.out.println(agent.chat("現在是幾點？"));
        System.out.println(agent.chat("請計算 15.5 + 24.7 的結果"));
    }
}
```

## 五、Spring Boot 整合

### 5.1 設定檔

在 `application.yml` 中設定 LangChain4j：

```yaml
langchain4j:
  open-ai:
    chat-model:
      api-key: ${OPENAI_API_KEY}
      model-name: gpt-4o-mini
      temperature: 0.7
    embedding-model:
      model-name: text-embedding-3-small
  qdrant:
    host: ${QDRANT_HOST}
    api-key: ${QDRANT_API_KEY}
    port: 6333
    https-enabled: true
```

### 5.2 服務類別

```java
import dev.langchain4j.model.chat.ChatLanguageModel;
import dev.langchain4j.service.AiServices;
import org.springframework.stereotype.Service;

@Service
public class AiAssistantService {
    
    private final Assistant assistant;
    
    public AiAssistantService(ChatLanguageModel chatLanguageModel) {
        this.assistant = AiServices.builder(Assistant.class)
                .chatLanguageModel(chatLanguageModel)
                .build();
    }
    
    public String respond(String input) {
        return assistant.chat(input);
    }
    
    interface Assistant {
        String chat(String input);
    }
}
```

### 5.3 控制器

```java
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/ai")
public class AiController {
    
    private final AiAssistantService aiAssistantService;
    
    public AiController(AiAssistantService aiAssistantService) {
        this.aiAssistantService = aiAssistantService;
    }
    
    @PostMapping("/chat")
    public ResponseEntity<String> chat(@RequestBody ChatRequest request) {
        String response = aiAssistantService.respond(request.getMessage());
        return ResponseEntity.ok(response);
    }
    
    static class ChatRequest {
        private String message;
        
        public String getMessage() {
            return message;
        }
        
        public void setMessage(String message) {
            this.message = message;
        }
    }
}
```

## 六、最佳實踐

### 6.1 錯誤處理

```java
import dev.langchain4j.model.output.Response;

public class ErrorHandlingExample {
    public static void main(String[] args) {
        ChatLanguageModel model = OpenAiChatModel.builder()
                .apiKey(System.getenv("OPENAI_API_KEY"))
                .build();
        
        try {
            Response<String> response = model.generate("你好");
            System.out.println("結果: " + response.content());
        } catch (Exception e) {
            System.err.println("呼叫失敗: " + e.getMessage());
        }
    }
}
```

### 6.2 效能最佳化

- **連線池設定**：合理設定 HTTP 用戶端連線池
- **快取機制**：對頻繁查詢的結果進行快取
- **非同步處理**：使用非同步 API 提高並行效能
- **批次處理**：對批次操作使用批次處理機制

### 6.3 安全考量

- **API 金鑰管理**：使用環境變數或金鑰管理服務
- **輸入驗證**：對使用者輸入進行嚴格驗證
- **存取控制**：實施適當的存取控制策略
- **日誌記錄**：記錄關鍵操作日誌，便於稽核

## 七、常見問題與解決方案

### 7.1 API 限流處理

```java
import java.time.Duration;

public class RateLimitExample {
    public static void main(String[] args) {
        ChatLanguageModel model = OpenAiChatModel.builder()
                .apiKey(System.getenv("OPENAI_API_KEY"))
                .timeout(Duration.ofSeconds(60))
                .maxRetries(3)
                .build();
    }
}
```

### 7.2 記憶體管理

對於長時間執行的對話應用，需要注意記憶體管理：

```java
ChatMemory chatMemory = MessageWindowChatMemory.builder()
        .maxMessages(20)
        .build();
```
