---
translationOf: /DevOps/Docker/
locale: zh-TW
sourceHash: d2f109e28d732025aeab91c2a876b6e93a9f2bbcd492ebdc0b086284350aa8ce
engine: deepseek-chat
translatedAt: '2026-12-13'
reviewed: false
title: Docker 容器化入門
description: Docker 容器化入門指南，從基礎概念到實戰操作，幫助你快速掌握容器化技術。
---
## 一、什麼是容器化

### 1. 簡介

**容器化**（Containerization）是一種**作業系統層級虛擬化技術**，它允許將應用程式及其完整的執行環境（包括程式碼、二進位檔、函式庫、設定檔等）打包到一個輕量級、可攜式、自包含的執行單元中，這個單元稱為**容器**（Container）。

與傳統虛擬機（Virtual Machine, VM）不同，容器**不模擬硬體，也不包含完整的客體作業系統**。相反地，容器直接執行在宿主機的作業系統核心之上，透過核心提供的機制實現**行程隔離**和**資源限制**。其核心技術包括：

- **Namespaces**（命名空間）：  
  提供隔離檢視，使每個容器擁有獨立的行程 ID、網路介面、掛載點、使用者 ID 和主機名稱等。例如，`pid` namespace 隔離行程清單，`net`namespace 隔離網路堆疊。

- **Control Groups**(cgroups)：  
  限制、記錄和隔離行程群組對 CPU、記憶體、磁碟 I/O 和網路頻寬等系統資源的使用，防止某個容器耗盡宿主機資源。

- **Union File Systems**(UnionFS)：  
  如 OverlayFS、AUFS，支援映像檔的分層儲存。每一層代表一次變更（如安裝軟體、複製檔案），多層疊加形成最終檔案系統，實現高效建置與共享。

容器一旦啟動，即作為一個獨立行程執行在宿主機上，具有**快速啟動**（毫秒級）、**低開銷**（幾乎無效能損耗）和**高密度部署**（單機可執行數百個容器）的特點。

---

### 2. 我們為什麼需要容器化？

#### 環境一致性

開發、測試、預發、生產環境往往存在差異（如作業系統版本、相依函式庫、設定檔）。容器將環境「固化」在映像檔中，確保應用程式在任何支援容器執行環境的平台上行為一致。

#### 相依隔離與衝突避免

多個應用程式可能相依於同一軟體的不同版本（如 jdk 1.8 與 17）。容器提供獨立的檔案系統和執行環境，徹底避免「相依性地獄」。

#### 快速部署與彈性伸縮

容器映像檔可預先建置並快取，部署僅需拉取映像檔並啟動行程，無需複雜的安裝腳本。結合編排系統（如 Kubernetes），可實現秒級擴縮容，應對流量高峰。

#### 資源利用率提升

相比虛擬機（每台需分配完整 OS 資源），容器共享宿主機核心，記憶體和 CPU 開銷極低，顯著提高伺服器資源利用率，降低基礎設施成本。

#### 支援現代架構範式

微服務、Serverless、CI/CD 等雲原生實踐高度依賴容器化：

- 每個微服務可獨立打包、部署、升級；
- CI 流水線可在一個乾淨、可重現的容器環境中執行測試；
- 應用程式交付單元從「套件 + 設定腳本」簡化為「一個映像檔」。

---

容器化是一種以**應用程式為中心**的交付與執行範式，透過作業系統層級隔離機制，實現了**輕量、可攜、一致、高效**的軟體部署。

> 容器不是「更小的虛擬機」，而是**將應用程式與其執行契約明確宣告並封裝的工程實踐**。

下面我將重點介紹目前最流行的容器化平台——**Docker**。

## 二、Docker 核心概念

### 2.1 Docker 簡介

**Docker** 是一個開源的**容器化平台**，用於將應用程式及其所有相依性（包括程式碼、執行環境、系統工具、函式庫和設定）打包到一個標準化的、可攜式的**容器**（Container）中，從而實現「**一次建置，隨處執行**」（Build Once, Run Anywhere）。

Docker 於 2013 年首次發布，迅速成為容器化技術的事實標準。它不僅提供了容器執行環境，還提供了一整套生態系統，包括映像檔建置、容器編排、服務探索等功能，極大地簡化了應用程式的開發、測試和部署流程。

Docker 的核心價值在於：

- **簡化部署**：將應用程式及其相依性打包到輕量級、可攜式的容器中
- **環境一致性**：確保應用程式在開發、測試、生產環境中的行為一致
- **資源利用率**：相較於虛擬機，容器共享主機核心，資源開銷更小
- **快速啟動**：容器啟動時間通常在秒級，適合彈性伸縮場景

### 2.2 Docker 核心元件

Docker 系統由多個核心元件構成，形成了完整的容器化生態系統：

#### 2.2.1 **Docker Engine**

- **定義**：Docker 的核心守護程序，負責容器的生命週期管理
- **功能**：
    - 映像檔建置與管理（build, pull, push）
    - 容器建立與執行（run, start, stop）
    - 網路與儲存管理
    - 安全策略執行
- **架構**：
    - **Server**：守護程序（dockerd），接收 API 請求並管理物件
    - **REST API**：定義與 Docker 守護程序通訊的介面
    - **Client**：命令列工具（docker CLI），向守護程序發送請求

#### 2.2.2 **Docker Images**（映像檔）

- **定義**：唯讀範本，包含執行應用程式所需的所有內容（程式碼、執行環境、函式庫、環境變數、設定檔）
- **特性**：
    - **分層儲存**：基於 Union File System，每層代表一次變更
    - **可共享**：多個映像檔可共享公共層，節省儲存空間
    - **不可變性**：映像檔一旦建置，內容無法修改，只能基於其建置新映像檔
- **映像檔識別**：
    - 格式：`[registry/][namespace/]repository[:tag]`
    - 範例：`nginx:latest`、`mycompany/myapp:v1.2.3`

#### 2.2.3 **Docker Containers**（容器）

- **定義**：映像檔的執行實例，是真正執行應用程式的實體
- **生命週期**：
    - 建立（create）→ 啟動（start）→ 執行（running）→ 停止（stop）→ 刪除（rm）
- **特性**：
    - **隔離性**：獨立的檔案系統、網路堆疊、行程空間
    - **資源限制**：可透過 cgroups 控制 CPU、記憶體、I/O 使用
    - **臨時性**：除非使用資料卷，否則容器刪除後資料遺失

#### 2.2.4 **Docker Registry**（映像檔倉庫）

- **作用**：儲存和分發 Docker 映像檔的中央倉庫
- **類型**：
    - **公共倉庫**：Docker Hub（官方）、Quay.io
    - **私有倉庫**：Harbor、Docker Trusted Registry、自建倉庫
    - **雲端廠商倉庫**：AWS ECR、Google GCR、Azure ACR
- **功能**：
    - 映像檔版本管理（標籤系統）
    - 存取控制與安全掃描
    - 映像檔快取與加速

### 2.3 Docker 映像檔建置機制

Docker 映像檔的建置基於**分層儲存**和**寫時複製**（Copy-on-Write）機制，這是其高效性的核心：

#### 2.3.1 **映像檔分層結構**

```text
┌─────────────────┐  
│    Container    │  ← 容器层（可写）
├─────────────────┤
│    Layer N      │  ← 应用层（只读）
├─────────────────┤
│    Layer N-1    │  ← 运行时层（只读）
├─────────────────┤
│    Layer ...    │  ← 依赖层（只读）
├─────────────────┤
│    Layer 1      │  ← 基础系统层（只读）
├─────────────────┤
│    Base Layer   │  ← 操作系统层（只读）
└─────────────────┘
```

- **基礎層**：通常是作業系統（如 Ubuntu、Alpine Linux）
- **中間層**：安裝相依套件、執行環境
- **應用層**：應用程式程式碼與設定
- **容器層**：執行時產生的修改（臨時）

#### 2.3.2 **Dockerfile 指令詳解**

Dockerfile 是建置映像檔的文字檔，包含一系列建置指令：

| 指令             | 作用                | 範例                                              |
|----------------|-------------------|-------------------------------------------------|
| **FROM**       | 指定基礎映像檔            | `FROM ubuntu:20.04`                             |
| **RUN**        | 執行命令並建立新層         | `RUN apt-get update && apt-get install -y curl` |
| **COPY**       | 從本機複製檔案到映像檔        | `COPY . /app`                                   |
| **ADD**        | 進階複製（支援 URL、自動解壓縮） | `ADD app.tar.gz /app/`                          |
| **CMD**        | 指定容器啟動時的預設命令      | `CMD ["python", "app.py"]`                      |
| **ENTRYPOINT** | 設定容器啟動進入點         | `ENTRYPOINT ["/usr/local/bin/python"]`          |
| **ENV**        | 設定環境變數            | `ENV NODE_ENV=production`                       |
| **EXPOSE**     | 宣告容器監聽埠          | `EXPOSE 8080`                                   |
| **VOLUME**     | 建立掛載點             | `VOLUME ["/data"]`                              |
| **WORKDIR**    | 設定工作目錄            | `WORKDIR /app`                                  |
| **LABEL**      | 新增中繼資料標籤           | `LABEL version="1.0"`                           |

#### 2.3.3 **建置快取與最佳化**

Docker 在建置過程中運用快取機制提升效率：

- **快取原理**：每條指令會與前一層進行比較，若完全一致則重複使用快取
- **最佳化策略**：
    - 將變化較少的層放在 Dockerfile 前面
    - 將 `COPY package.json .` 和 `RUN npm install` 放在一起，利用相依性快取
    - 使用 `.dockerignore` 檔案排除不必要的檔案
    - 採用多階段建置（Multi-stage Build）減少最終映像檔大小

### 2.4 Docker 網路機制

Docker 提供多種網路模式以滿足不同場景需求：

#### 2.4.1 **內建網路驅動程式**

- **Bridge**（橋接網路）：
    - 預設網路模式，容器透過虛擬網路橋接器連接
    - 容器間可透過 IP 通訊，外部需連接埠對應存取
    - 適用於單機部署場景

- **Host**（主機網路）：
    - 容器直接使用主機網路堆疊
    - 無網路效能損耗，但需注意連接埠衝突
    - 適用於效能敏感場景

- **None**（無網路）：
    - 容器無網路介面，完全隔離
    - 適用於安全隔離場景

- **Overlay**（覆蓋網路）：
    - 支援跨主機容器通訊
    - 用於 Docker Swarm 叢集

#### 2.4.2 **自訂網路**

自訂網路提供了更靈活的容器間通訊方案，可以實現網路隔離和更精細的控制。

### 2.5 Docker 資料管理

容器的臨時性要求我們妥善處理資料持久化：

#### 2.5.1 **資料卷（Volumes）**

- **特點**：
    - Docker 管理的持久化資料儲存
    - 跨容器共享，獨立於容器生命週期
    - 支援效能最佳化和備份

#### 2.5.2 **綁定掛載（Bind Mounts）**

- **特點**：
    - 直接掛載主機目錄到容器
    - 適合開發除錯和設定檔共享
    - 主機路徑必須存在

#### 2.5.3 **臨時檔案系統（tmpfs）**

- **特點**：
    - 資料僅儲存在主機記憶體中
    - 容器停止後資料遺失
    - 適合儲存敏感資訊（如金鑰）

## 三、Docker 實務操作

### 3.1 Docker 容器管理

Docker 容器的生命週期管理是日常操作的核心：

#### 3.1.1 **容器生命週期**

```mermaid
graph LR
    A[Created] --> B[Running]
    B --> C[Paused]
    B --> D[Stopped]
    C -.-> B
    D -.-> B
    D --> E[Removed]
    B --> F[Restarted]
    F --> B
    F --> D
```

#### 3.1.2 **常用管理指令**

| 指令                 | 作用         | 範例                                    |
|--------------------|------------|---------------------------------------|
| **docker run**     | 建立並啟動容器    | `docker run -d -p 80:80 nginx`        |
| **docker start**   | 啟動已停止的容器    | `docker start container_name`         |
| **docker stop**    | 優雅地停止容器     | `docker stop container_name`          |
| **docker kill**    | 強制終止容器     | `docker kill container_name`          |
| **docker ps**      | 檢視執行中的容器    | `docker ps -a` (檢視所有)                 |
| **docker exec**    | 在執行中的容器內執行指令 | `docker exec -it container_name bash` |
| **docker logs**    | 檢視容器日誌     | `docker logs -f container_name`       |
| **docker inspect** | 檢視容器詳細資訊   | `docker inspect container_name`       |

#### 3.1.3 **資源限制與監控**

Docker 提供多種資源限制選項：

```bash
# 限制 CPU 和内存
# --memory-swap 设置的是 内存+swap 的总量，1g - 512m = 512m swap
docker run -m 512m --cpus=1.5 --memory-swap=1g myapp

# 限制磁盘 I/O
docker run --blkio-weight=300 myapp

# 查看容器资源使用情况
docker stats container_name
```

### 3.2 Docker 網路實務

#### 3.2.1 **自訂網路操作**

```bash
# 创建自定义桥接网络
docker network create --driver bridge mynetwork

# 容器连接到网络
docker run --network mynetwork myapp

# 查看网络列表
docker network ls
```

### 3.3 Docker 資料管理實務

#### 3.3.1 **資料卷操作**

```bash
# 创建并使用数据卷
docker volume create mydata
docker run -v mydata:/app/data myapp
```

#### 3.3.2 **綁定掛載操作**

```bash
# 绑定挂载示例
docker run -v /host/path:/container/path myapp
```

#### 3.3.3 **tmpfs 掛載操作**

```bash
# tmpfs 挂载示例
docker run --tmpfs /tmp:rw,noexec,nosuid,size=100m myapp
```
