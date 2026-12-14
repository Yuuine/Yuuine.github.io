---
translationOf: /DevOps/SpringBootConfigContainerAdaptation/
locale: zh-TW
sourceHash: 2b4bf82690b8cad596093aea86a09841d3f684569363f6c48fa81579d830ea6c
engine: deepseek-chat
translatedAt: '2026-12-14'
reviewed: false
codeMode: all
title: SpringBoot 設定載入機制與容器化適配
description: 深入解析 SpringBoot 設定載入優先級，以及如何在 Docker 容器化環境中適配設定管理。
---
## 一、SpringBoot 設定載入機制

### 1.1 設定檔載入順序

SpringBoot 有一套明確的設定檔載入順序，從優先級高到低依序為：

1. **命令列參數** - 透過 `--` 傳遞的參數（如 `--server.port=9090`）
2. **Java 系統屬性** - 透過 `-D` 設定的屬性（如 `-Dserver.port=9090`）
3. **系統環境變數** - 作業系統環境變數（如 `SERVER_PORT=9090`）
4. **`SPRING_APPLICATION_JSON`** - 內嵌 JSON 設定（環境變數或系統屬性）
5. **jar 包外 `config/` 目錄** - `./config/application.properties`
6. **jar 包外設定檔** - `./application.properties`
7. **jar 包內 `config/` 目錄** - `classpath:/config/application.properties`
8. **jar 包內設定檔** - `classpath:/application.properties`（預設）
9. **`@PropertySource` 註解** - 透過註解指定的自訂屬性檔
10. **預設屬性** - 透過 `SpringApplication.setDefaultProperties` 設定

### 1.2 設定檔類型

SpringBoot 支援多種設定檔格式（優先級從高到低）：

- **Properties 檔案**：`application.properties`
- **YAML 檔案**：`application.yml`

### 1.3 設定屬性綁定

SpringBoot 透過以下方式實現設定屬性綁定：

- **@Value 註解**：直接注入單一屬性值
- **@ConfigurationProperties 註解**：批次綁定設定屬性到物件
- **@PropertySource 註解**：指定自訂屬性檔

## 二、容器化環境中的配置適配

### 2.1 環境變數優先級

在容器化環境中，環境變數是配置管理的主要方式：

```yaml
# 在 Docker Compose 中使用環境變數
services:
  app:
    image: my-springboot-app:latest
    environment:
      - SPRING_PROFILES_ACTIVE=docker
      - SERVER_PORT=8080
      - SPRING_DATASOURCE_URL=jdbc:mysql://db:3306/myapp
      - SPRING_DATASOURCE_USERNAME=user
      - SPRING_DATASOURCE_PASSWORD=password
```

### 2.2 配置外部化策略

在容器化環境中，推薦使用配置外部化策略：

#### **環境變數配置**
```yaml
# application-docker.yml
spring:
  datasource:
    url: ${SPRING_DATASOURCE_URL:jdbc:h2:mem:testdb}
    username: ${SPRING_DATASOURCE_USERNAME:sa}
    password: ${SPRING_DATASOURCE_PASSWORD:}
```

#### **配置檔掛載**
```dockerfile
# 透過掛載卷方式載入設定
docker run -v /host/config:/app/config my-springboot-app
```

### 2.3 配置加密與安全

容器化環境中的安全配置管理：

- **敏感資訊加密**：使用 Jasypt 等工具加密敏感配置
- **金鑰管理**：使用 Kubernetes Secrets 或 HashiCorp Vault
- **存取控制**：限制配置檔的存取權限

## 三、容器化配置最佳實踐

### 3.1 設定檔分離

建議將設定檔依環境分離：

```
config/
├── application.yml                 # 公共設定
├── application-dev.yml             # 開發環境
├── application-test.yml            # 測試環境
├── application-prod.yml            # 生產環境
└── application-docker.yml          # 容器化環境
```

### 3.2 設定驗證

使用 `@Validated` 註解驗證設定屬性：

```java
@Component
@Validated
@ConfigurationProperties(prefix = "app")
public class AppConfig {
    @NotBlank
    private String name;
    
    @Min(1)
    @Max(65535)
    private int port;
    
    // getters and setters
}
```

### 3.3 設定熱更新

在容器化環境中實現設定熱更新：

- **Spring Cloud Config**：集中化設定管理
- **Spring Cloud Bus**：設定變更通知
- **Kubernetes ConfigMap**：動態設定掛載

## 四、監控與除錯

### 4.1 設定端點

利用 Spring Boot Actuator 監控設定：

```yaml
management:
  endpoints:
    web:
      exposure:
        include: env,configprops,refresh
```

### 4.2 設定除錯

在容器化環境中除錯設定問題：

```bash
# 檢視目前環境配置
curl http://localhost:8080/actuator/env

# 重新整理配置（需要 spring-boot-starter-actuator）
curl -X POST http://localhost:8080/actuator/refresh
```

---
