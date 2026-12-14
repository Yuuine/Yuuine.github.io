---
translationOf: /ai/rag/LangChain4j/
locale: en
sourceHash: f5d222fdaa3acdf5551270c2f5c28b94fd52297c8bdb544de6b0b2166caab88a
engine: deepseek-chat
translatedAt: '2026-12-14'
reviewed: false
codeMode: all
title: A Detailed Guide to LangChain4j
description: >-
  LangChain4j is the Java version of the LangChain library. This article
  explains in detail how to use it to build applications based on large language
  models, including multi-model support, chained calls, and tool integration.
---
## I. What Is LangChain4j?

LangChain4j is the Java version of the LangChain library, providing Java developers with a framework for building applications based on large language models (LLMs). It offers a rich set of components and tools that simplify the development process of LLM applications.

### 1.1 Key Features

- **Multi-model support**: Supports multiple LLM services such as OpenAI, Anthropic, Google, and Azure OpenAI
- **Chained calls**: Provides a chained API for building complex LLM applications
- **Memory management**: Built-in conversation memory that supports multi-turn dialogues
- **Tool integration**: Supports function calling and external tool integration
- **Vector storage**: Integrates with multiple vector databases and supports RAG applications
- **Agent**: Supports the agent pattern, enabling autonomous decision-making and task execution

### 1.2 Core Components

- **LanguageModel**: Language model interface that supports various LLMs
- **EmbeddingModel**: Embedding model used to vectorize text
- **ChatMemory**: Conversation memory that maintains dialogue history
- **Tool**: Tool interface that supports external function calls
- **Retriever**: Retriever that supports RAG applications

## II. Environment Preparation and Dependency Configuration

### 2.1 Maven Dependency Configuration

It is recommended to use langchain4j-bom for version management.

Configure in `pom.xml`:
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
    <!-- LangChain4j core library -->
    <dependency>
        <groupId>dev.langchain4j</groupId>
        <artifactId>langchain4j</artifactId>
    </dependency>
    
    <!-- OpenAI integration -->
    <dependency>
        <groupId>dev.langchain4j</groupId>
        <artifactId>langchain4j-open-ai</artifactId>
    </dependency>
    
    <!-- Vector store - Chroma -->
    <dependency>
        <groupId>dev.langchain4j</groupId>
        <artifactId>langchain4j-chroma</artifactId>
    </dependency>
    
    <!-- Vector store - Qdrant -->
    <dependency>
        <groupId>dev.langchain4j</groupId>
        <artifactId>langchain4j-qdrant</artifactId>
    </dependency>
    
    <!-- Spring Boot integration -->
    <dependency>
        <groupId>dev.langchain4j</groupId>
        <artifactId>langchain4j-spring-boot-starter</artifactId>
    </dependency>
</dependencies>
```

### 2.2 Environment Variable Configuration

Configure the API key in the `.env` file or system environment:

```bash
OPENAI_API_KEY=your_openai_api_key
ANTHROPIC_API_KEY=your_anthropic_api_key
QDRANT_HOST=your_qdrant_host
QDRANT_API_KEY=your_qdrant_api_key
```

## III. Basic Usage

### 3.1 Simple Chat Model Invocation

```java
import dev.langchain4j.model.chat.ChatLanguageModel;
import dev.langchain4j.model.openai.OpenAiChatModel;

public class SimpleChatExample {
    public static void main(String[] args) {
        ChatLanguageModel model = OpenAiChatModel.builder()
                .apiKey(System.getenv("OPENAI_API_KEY"))
                .modelName("gpt-4o-mini")
                .build();
        
        String response = model.generate("Hello, introduce yourself");
        System.out.println(response);
    }
}
```

### 3.2 Using Streaming Responses

```java
import dev.langchain4j.model.chat.StreamingChatLanguageModel;
import dev.langchain4j.model.openai.OpenAiStreamingChatModel;

public class StreamingChatExample {
    public static void main(String[] args) {
        StreamingChatLanguageModel model = OpenAiStreamingChatModel.builder()
                .apiKey(System.getenv("OPENAI_API_KEY"))
                .modelName("gpt-4o-mini")
                .build();
        
        model.generate("Please write a poem", token -> System.out.print(token));
    }
}
```

### 3.3 Conversation Memory Feature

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
        
        System.out.println(assistant.chat("Hello"));
        System.out.println(assistant.chat("My name is Zhang San"));
        System.out.println(assistant.chat("Do you still remember my name?"));
    }
}
```

## IV. Advanced Features

### 4.1 Function Calling (Tool Calling)

```java
import dev.langchain4j.agent.tool.Tool;
import dev.langchain4j.service.AiServices;
import dev.langchain4j.service.UserMessage;

public class ToolExample {
    static class Calculator {
        @Tool("Calculate the sum of two numbers")
        public double add(double a, double b) {
            return a + b;
        }
        
        @Tool("Calculate the product of two numbers")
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
        
        System.out.println(assistant.chat("Please calculate the result of 23.5 + 17.8"));
    }
}
```

### 4.2 RAG (Retrieval-Augmented Generation)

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
        
        List<TextSegment> segments = document.toTextSegments(); // Simplified example; in practice, a splitter can be used
        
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
        
        String answer = assistant.answer("What content is mentioned in the document?");
        System.out.println(answer);
    }
}
```

### 4.3 Agent

```java
import dev.langchain4j.agent.tool.Tool;
import dev.langchain4j.memory.chat.MessageWindowChatMemory;
import dev.langchain4j.model.openai.OpenAiChatModel;
import dev.langchain4j.service.AiServices;

import java.util.Date;

public class AgentExample {
    static class Calculator {
        @Tool("Calculate the sum of two numbers")
        public double add(double a, double b) {
            return a + b;
        }
        
        @Tool("Get the current time")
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
        
        System.out.println(agent.chat("What time is it now?"));
        System.out.println(agent.chat("Please calculate the result of 15.5 + 24.7"));
    }
}
```

## V. Spring Boot Integration

### 5.1 Configuration File

Configure LangChain4j in `application.yml`:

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

### 5.2 Service Class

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

### 5.3 Controller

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

## VI. Best Practices

### 6.1 Error Handling

```java
import dev.langchain4j.model.output.Response;

public class ErrorHandlingExample {
    public static void main(String[] args) {
        ChatLanguageModel model = OpenAiChatModel.builder()
                .apiKey(System.getenv("OPENAI_API_KEY"))
                .build();
        
        try {
            Response<String> response = model.generate("Hello");
            System.out.println("Result: " + response.content());
        } catch (Exception e) {
            System.err.println("Call failed: " + e.getMessage());
        }
    }
}
```

### 6.2 Performance Optimization

- **Connection pool configuration**: Properly configure the HTTP client connection pool
- **Caching mechanism**: Cache the results of frequent queries
- **Asynchronous processing**: Use asynchronous APIs to improve concurrency performance
- **Batch processing**: Use batch processing mechanisms for bulk operations

### 6.3 Security Considerations

- **API key management**: Use environment variables or a key management service
- **Input validation**: Strictly validate user input
- **Access control**: Implement appropriate access control policies
- **Logging**: Record key operation logs for auditing purposes

## VII. Common Issues and Solutions

### 7.1 API Rate Limiting Handling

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

### 7.2 Memory Management

For long-running conversational applications, memory management needs attention:

```java
ChatMemory chatMemory = MessageWindowChatMemory.builder()
        .maxMessages(20)
        .build();
```
