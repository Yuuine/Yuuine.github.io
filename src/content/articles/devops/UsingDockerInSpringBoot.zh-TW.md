---
translationOf: /DevOps/UsingDockerInSpringBoot/
locale: zh-TW
sourceHash: b89ab3412548288ead1812fd98df4b3104077665bffa996fed8651bb52de4174
engine: deepseek-chat
translatedAt: '2026-12-13'
reviewed: false
title: 在 SpringBoot 中使用 Docker
description: 實戰指南：如何在 SpringBoot 專案中整合 Docker，實現環境一致性和快速部署。
---
## 一、為什麼要在 SpringBoot 中使用 Docker？

### 1.1 環境一致性

在傳統的 SpringBoot 開發流程中，開發、測試、預發和生產環境往往存在差異（如 JDK 版本、作業系統、依賴函式庫等）。將 SpringBoot 應用容器化後，應用程式及其完整執行環境被「固化」在映像檔中，確保在任何支援 Docker 的平台上行為一致。

### 1.2 依賴隔離

SpringBoot 應用通常依賴特定版本的 JDK、系統函式庫和環境變數。容器提供了獨立的檔案系統和執行環境，徹底避免了不同應用程式間的依賴衝突。

### 1.3 快速部署與彈性伸縮

容器映像檔可預先建置並快取，部署僅需拉取映像檔並啟動容器。結合編排系統（如 Kubernetes），可實現秒級擴縮容，應對流量高峰。

### 1.4 微服務架構支援

SpringBoot 是微服務架構的主流選擇，而 Docker 天然支援微服務的獨立部署、升級和管理，每個微服務可獨立打包、部署、擴展。

---

## 二、SpringBoot 應用容器化基礎

### 2.1 SpringBoot 應用打包特點

SpringBoot 應用通常被打包為可執行 JAR 檔案，內建了 Tomcat/Jetty/Undertow 等嵌入式 Web 伺服器。這種打包方式使得應用可以在任何安裝了 JRE 的環境中執行，而 Docker 則進一步將 JRE 和應用打包在一起，實現完全的环境隔離。

### 2.2 容器化最佳實踐

在將 SpringBoot 應用容器化時，需要考慮以下關鍵點：

- **JVM 調優**：容器環境下的記憶體和 CPU 限制與傳統環境不同
- **健康檢查**：利用 Spring Boot Actuator 提供健康檢查端點
- **配置外部化**：透過環境變數或設定檔實現配置外部化
- **日誌管理**：將應用日誌輸出到標準輸出串流，便於容器日誌收集

---

## 三、SpringBoot Docker 實務操作

### 3.1 基礎 Dockerfile

為 SpringBoot 應用程式撰寫 Dockerfile 是容器化的第一步：

```
# 使用官方 Eclipse Temurin 基础镜像
FROM eclipse-temurin:21-jre-alpine

# 设置工作目录
WORKDIR /app

# 复制 JAR 文件到容器中
COPY target/*.jar app.jar

# 暴露应用端口（默认 8080）
EXPOSE 8080

# 设置 JVM 参数并运行应用
ENTRYPOINT ["java", "-Djava.security.egd=file:/dev/./urandom", "-jar", "/app/app.jar"]
```

#### **Dockerfile 關鍵設定說明**

- **基礎映像檔選擇**：推薦使用 `eclipse-temurin:21-jre-alpine`（LTS 版本），體積更小
- **JAR 檔案複製**：將 Maven/Gradle 建置產生的 JAR 檔案複製到容器
- **JVM 參數最佳化**：`-Djava.security.egd=file:/dev/./urandom` 解決容器中隨機數產生緩慢的問題
- **啟動指令**：使用 `ENTRYPOINT` 而非 `CMD`，確保參數傳遞正確

### 3.2 Dockerfile 多階段建置

為了縮小映像檔大小並提高安全性，可以使用多階段建置：

```
# 构建阶段
FROM maven:3.9-eclipse-temurin-21 AS build

# 设置工作目录
WORKDIR /app

# 复制项目文件
COPY pom.xml .
COPY src ./src

# 编译构建
RUN mvn clean package -DskipTests

# 运行阶段
FROM eclipse-temurin:21-jre-alpine

# 创建非 root 用户
RUN addgroup -g 1001 -S appuser && \
    adduser -u 1001 -S appuser -G appuser

WORKDIR /app

# 从构建阶段复制 JAR 文件
COPY --from=build /app/target/*.jar app.jar

# 更改文件所有者
RUN chown appuser:appuser /app/app.jar

# 切换到非 root 用户
USER appuser

# 暴露端口
EXPOSE 8080

# 启动应用
ENTRYPOINT ["java", "-Djava.security.egd=file:/dev/./urandom", "-jar", "/app/app.jar"]
```

#### **多階段建置優勢**

- **映像檔體積更小**：執行階段映像檔不包含建置工具與原始碼
- **安全性更高**：使用非 root 使用者執行應用程式
- **建置快取最佳化**：利用 Docker 建置快取機制提升建置速度

### 3.3 Docker Compose 整合

在實際專案中，SpringBoot 應用程式通常需要連線資料庫、快取等外部服務，使用 Docker Compose 可以方便地管理多容器應用程式：

```yaml
services:
  # SpringBoot 应用服务
  app:
    build: .
    ports:
      - "8080:8080"
    environment:
      - SPRING_PROFILES_ACTIVE=docker
      - SPRING_DATASOURCE_URL=jdbc:mysql://db:3306/myapp
      - SPRING_DATASOURCE_USERNAME=root
      - SPRING_DATASOURCE_PASSWORD=password
    depends_on:
      - db
      - redis
    networks:
      - app-network

  # mysql 数据库服务
  db:
    image: mysql:8.0
    environment:
      MYSQL_ROOT_PASSWORD: password
      MYSQL_DATABASE: myapp
    ports:
      - "3306:3306"
    volumes:
      - db-data:/var/lib/mysql
    networks:
      - app-network

  # Redis 缓存服务
  redis:
    image: redis:8-alpine
    ports:
      - "6379:6379"
    networks:
      - app-network

volumes:
  db-data:

networks:
  app-network:
    driver: bridge
```

#### **Docker Compose 設定說明**

- **環境變數**：透過環境變數傳遞設定資訊，實現設定外部化
- **服務相依性**：使用 `depends_on` 確保服務啟動順序
- **網路隔離**：使用自訂網路實現服務間通訊
- **資料持久化**：使用具名磁碟區持久化資料庫資料

### 3.4 SpringBoot 應用程式設定最佳化

為了更好地適應容器化環境，需要對 SpringBoot 應用程式進行一些設定最佳化：

#### **application-docker.yml 設定範例**

```
server:
  port: 8080

# JVM 和容器相关配置
management:
  endpoints:
    web:
      exposure:
        include: health,info,metrics
  endpoint:
    health:
      show-details: when-authorized
  health:
    probes:
      enabled: true

# 数据库连接池配置
spring:
  datasource:
    url: ${SPRING_DATASOURCE_URL:jdbc:mysql://localhost:3306/myapp}
    username: ${SPRING_DATASOURCE_USERNAME:root}
    password: ${SPRING_DATASOURCE_PASSWORD:password}
    hikari:
      maximum-pool-size: 10
      minimum-idle: 2
      connection-timeout: 30000
      idle-timeout: 600000
      max-lifetime: 1800000

  # Redis 配置
  redis:
    host: ${SPRING_REDIS_HOST:localhost}
    port: ${SPRING_REDIS_PORT:6379}
    timeout: 2000ms
    lettuce:
      pool:
        max-active: 20
        max-idle: 10
        min-idle: 5

# 日志配置
logging:
  level:
    com.yourpackage: INFO
  pattern:
    console: "%d{yyyy-MM-dd HH:mm:ss} - %msg%n"
```
> SpringBoot 的設定載入機制可以參考這份文件： [SpringBoot 設定載入機制與容器化適配](https://www.yuuine.cn/DevOps/SpringBootConfigContainerAdaptation/)

#### **容器化相關的 JVM 參數**

在容器環境中，需要特別注意 JVM 的記憶體與 CPU 設定：

```
ENTRYPOINT ["java",
  "-Djava.security.egd=file:/dev/./urandom",
  "-XX:+UseContainerSupport",           # JDK 10+ 默认启用，感知容器内存/CPU 限制
  "-XX:MaxRAMPercentage=75.0",         # 使用容器内存的 75% 作为堆内存
  "-XX:InitialRAMPercentage=25.0",     # 使用容器内存的 25% 作为初始堆内存
  "-XX:+UseG1GC",                      # 使用 G1 垃圾收集器
  "-Dspring.profiles.active=docker",
  "-jar", "/app/app.jar"]
```

## 四、進階實務與監控

### 4.1 健康檢查設定

SpringBoot Actuator 提供了豐富的監控端點，可以設定 Docker 健康檢查：

```
HEALTHCHECK --interval=30s --timeout=3s --start-period=60s --retries=3 \
  CMD wget -q --spider http://localhost:8080/actuator/health || exit 1
```

### 4.2 建置與部署腳本

建立建置腳本 `build.sh`：

```
#!/bin/bash

# 构建 SpringBoot 应用
./mvnw clean package -DskipTests

# 构建 Docker 镜像
docker build -t my-springboot-app:latest .

# 可选：推送镜像到仓库
# docker push my-springboot-app:latest
```

### 4.3 CI/CD 整合

在 CI/CD 流程中整合 Docker 建置：

```
# GitHub Actions 示例
name: Build and Push Docker Image

on:
  push:
    branches: [ main ]

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v4

    - name: Set up JDK 21
      uses: actions/setup-java@v4
      with:
        java-version: '21'
        distribution: 'temurin'
    
    - name: Build with Maven
      run: ./mvnw clean package -DskipTests
    
    - name: Build Docker image
      run: |
        docker build -t my-springboot-app:${{ github.sha }} .
        docker tag my-springboot-app:${{ github.sha }} my-springboot-app:latest
    
    - name: Push Docker image
      run: |
        echo ${{ secrets.DOCKER_PASSWORD }} | docker login -u ${{ secrets.DOCKER_USERNAME }} --password-stdin
        docker push my-springboot-app:${{ github.sha }}
        docker push my-springboot-app:latest
```

---
