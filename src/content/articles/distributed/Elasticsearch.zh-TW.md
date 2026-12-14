---
translationOf: /distributed/Elasticsearch/
locale: zh-TW
sourceHash: 0eddfaf7b7eafdd60e7ed307411d510ca184bce8782ff480064722bf696228e7
engine: deepseek-chat
translatedAt: '2026-12-14'
reviewed: false
codeMode: all
title: 分散式搜尋引擎 Elasticsearch
description: 介紹 Elasticsearch 分散式搜尋引擎的核心概念、架構設計及應用場景，適用於全文搜尋和日誌分析。
---
## 1. 什麼是 Elasticsearch

[Elasticsearch](https://github.com/elastic/elasticsearch) 是基於 Apache Lucene 的分散式、RESTful 搜尋與分析引擎，是 Elastic Stack 的核心元件。它支援即時資料攝取、儲存、搜尋與分析，廣泛應用於全文搜尋、日誌分析、可觀測性和安全等領域。在 9.x 中，Elasticsearch 建構於 Lucene 10 之上，進一步提升了效能、向量搜尋能力和 AI 整合。

> 分散式系統是指由多個相互連接的獨立電腦（節點）組成的系統，這些節點透過網路協作共同完成任務，而不是依賴單一中心化伺服器。分散式架構的核心目標是實現高可用性、可擴展性和容錯能力。

> [Apache Lucene](https://lucene.apache.org/) 是一個開源的高效能全文搜尋引擎函式庫，以 Java 撰寫，提供強大的索引和搜尋能力。它是許多搜尋系統的底層引擎，包括 Elasticsearch。

### 主要特性

- **強大的搜尋能力**：支援全文搜尋、向量搜尋（kNN）和混合搜尋
- **向量資料庫支援**：內建高效的近似最近鄰（ANN）搜尋，適用於 RAG 和語意搜尋，BBQ 量化預設啟用
- **ES|QL 查詢語言**：管道式查詢語言，支援 LOOKUP JOIN、跨叢集查詢等進階分析
- **資料流和時間序列最佳化**：內建 TSDB 和 LogsDB 模式，最佳化儲存和查詢
- **失敗儲存**：資料流支援攝取失敗重新導向，提升可靠性
- **高可用性和擴展性**：分散式架構，支援橫向擴展和即時操作

### 核心元件

- **Index**：資料儲存單元，類似於資料庫中的表
- **Document**：JSON 格式的基本資料單元
- **Shard**：索引的分片，支援分散式儲存
- **Cluster**：節點叢集，提供高可用
- **Mapping**：欄位類型定義
- **Query DSL**：結構化查詢語言

## 2. Elasticsearch 的基礎語法

Elasticsearch 使用 RESTful API 操作，主要透過 HTTP 請求（如 PUT、POST、GET、DELETE）與 `_api` 端點互動。

### 建立索引與對應

```bash
PUT /books
{
  "mappings": {
    "properties": {
      "title": { "type": "text" },
      "author": { "type": "keyword" },
      "publish_date": { "type": "date" },
      "embedding": {
        "type": "dense_vector",
        "dims": 768,
        "index": true,
        "similarity": "cosine",
        "quantization": "bbq"  # 9.x 預設量化
      }
    }
  }
}
```

### 索引文件

```bash
POST /books/_doc/1
{
  "title": "Elasticsearch Guide",
  "author": "Elastic",
  "publish_date": "2025-01-01",
  "embedding": [0.1, 0.2, ...]
}

# 批次索引
POST /books/_bulk
{ "index": { "_id": "2" } }
{ "title": "Advanced Search", "author": "John Doe" }
```

### 基本搜尋

```bash
GET /books/_search
{
  "query": {
    "match": {
      "title": "Elasticsearch"
    }
  }
}

# 向量搜尋（kNN）
GET /books/_search
{
  "knn": {
    "field": "embedding",
    "query_vector": [0.1, 0.2, ...],
    "k": 10,
    "num_candidates": 100
  }
}

# 混合搜尋（結合文字與向量）
GET /books/_search
{
  "query": {
    "match": { "title": "Guide" }
  },
  "knn": { ... }
}
```

## 3. Elasticsearch 的高階功能

### ES|QL 查詢

ES|QL 支援管道式查詢，支援 LOOKUP JOIN 和跨叢集搜尋（CCS）。

```bash
POST /_query
{
  "query": """
  FROM books
  | WHERE title LIKE "*Search*"
  | STATS COUNT(*) BY author
  """

  # LOOKUP JOIN
  FROM employees
  | LOOKUP JOIN departments ON dep_id
  | KEEP name, dep_name
  """
}
```

### 向量量化（BBQ）

9.x 中 BBQ 預設啟用，顯著降低記憶體佔用並提升查詢速度。

```bash
# 在欄位定義中啟用量化
"embedding": {
  "type": "dense_vector",
  "dims": 1024,
  "index": true,
  "similarity": "cosine",
  "quantization": "bbq"
}
```

### 資料流（Data Streams）

適用於日誌和時間序列，支援失敗儲存。

```bash
PUT _data_stream/my-logs
{
  "data_stream_options": {
    "failure_store": { "enabled": true }
  }
}
```

### 4. ES 9.x

#### 4.1 認證與安全（HTTP header 範例）

ES 叢集通常部署在受保護環境，需要身分驗證。常見方式包括 Basic、Bearer token、API Key 等：

- Basic（使用者名稱：密碼）

```bash
# Basic Auth
curl -u elastic:password -XGET "https://es.example.com:9200/_cluster/health"
```

- API Key（推薦用於服務間互動）

```bash
# 建立 API Key（一次性，由擁有權限的使用者建立）
POST /_security/api_key
{
  "name": "my-service-key",
  "role_descriptors": { }
}

# 使用時在 Header 中傳遞
Authorization: ApiKey <base64(id:api_key)>
```

- Bearer（OAuth 或 token）

```bash
Authorization: Bearer <access_token>
```

#### 4.2 索引與映射（向量欄位與量化）

9.x 中對向量搜尋能力繼續增強，並且 BBQ（block-based quantization）在許多場景下預設啟用，顯著降低記憶體並提升近似最近鄰（ANN）檢索效能。

```bash
PUT /books
{
  "mappings": {
    "properties": {
      "title": { "type": "text" },
      "content": { "type": "text" },
      "embedding": {
        "type": "dense_vector",
        "dims": 768,
        "index": true,
        "similarity": "cosine",
        "quantization": "bbq"     # 9.x 常見建議：啟用量化以節省記憶體
      }
    }
  }
}
```

注意：向量欄位索引通常會佔用較多資源；在生產中需要根據查詢吞吐量和精度做權衡（dims、num_candidates、量化參數等）。

#### 4.3 向量（kNN）檢索與混合檢索範例

- 純向量 kNN 查詢：

```bash
GET /books/_search
{
  "knn": {
    "field": "embedding",
    "query_vector": [0.01, -0.02, ...],
    "k": 10,
    "num_candidates": 100
  }
}
```

- 混合檢索（向量 + 文字評分）：常見作法是把向量檢索得分和文字檢索得分合併（script_score / rescore）來實現更好的排序。

```bash
GET /books/_search
{
  "query": {
    "bool": {
      "must": [
        { "match": { "title": "搜尋 相關 詞" } }
      ]
    }
  },
  "knn": {
    "field": "embedding",
    "query_vector": [0.01, -0.02, ...],
    "k": 50,
    "num_candidates": 200
  },
  "rescore": {
    "window_size": 50,
    "query": {
      "rescore_query": {
        "script_score": {
          "script": {
            "source": "_score + params.vs_score",
            "params": { "vs_score": 1.0 }
          }
        }
      }
    }
  }
}
```

（實際生產中常把向量得分正規化後用權重合併文字得分）

#### 4.4 高吞吐量檢索：Point-in-Time (PIT) + search_after

對於分頁深度較大或強一致性讀取的場景，推薦使用 PIT + search_after（在多數互動場景下替代 scroll）。

```bash
# 1) 建立 PIT（Point in Time）
POST /books/_pit?keep_alive=1m
# 傳回 pit_id

# 2) 使用 search with pit + search_after
GET /books/_search
{
  "pit": { "id": "<pit_id>" , "keep_alive": "1m" },
  "size": 100,
  "query": { "match_all": {} },
  "search_after": ["<last_sort_value>"]
}

# 3) 完成後關閉 PIT
DELETE /_pit
{
  "id": ["<pit_id>"]
}
```

PIT 保證分頁查詢在一個一致的快照上進行，避免 deep pagination 導致不穩定性。

#### 4.5 非同步搜尋（Async Search）

當查詢開銷大或需要在背景執行並稍後取回結果時使用非同步搜尋。

```bash
# 提交非同步搜尋（不等待完成）
POST /_async_search?wait_for_completion=false
{
  "query": { "match_all": {} },
  "size": 1000
}

# 查詢非同步任務結果
GET /_async_search/<id>

# 取消任務
DELETE /_async_search/<id>
```

#### 4.6 Bulk / Ingest / Pipeline（批次寫入與預處理）

- 使用 bulk API 進行高效批次寫入：

```bash
POST /_bulk
{ "index": { "_index": "books", "_id": "1" } }
{ "title": "A", "content": "...", "embedding": [ ... ] }
{ "index": { "_index": "books", "_id": "2" } }
{ "title": "B", "content": "...", "embedding": [ ... ] }
```

- 在寫入時組合 Ingest Pipeline（如文字處理、tokenization、去噪、擷取 metadata）：

```bash
PUT /_ingest/pipeline/my_pipeline
{
  "processors": [
    { "set": { "field": "ingested_at", "value": "{{_ingest.timestamp}}" } }
  ]
}

POST /books/_doc?pipeline=my_pipeline
{ "title": "..." }
```

#### 4.7 資料遷移：reindex 與 update_by_query

- reindex：把資料從一個索引複製到另一個索引（可在目的索引上調整映射）

```bash
POST _reindex
{
  "source": { "index": "old_index" },
  "dest": { "index": "new_index" }
}
```

- update_by_query：批次修改符合條件的文件

```bash
POST /books/_update_by_query
{
  "script": {
    "source": "ctx._source.views = params.views",
    "lang": "painless",
    "params": { "views": 0 }
  },
  "query": { "term": { "status": "draft" } }
}
```

#### 4.8 ES|QL（管道式 SQL-like 查詢）

ES|QL 提供類似 SQL 的語法並支援管道計算，適合做分析類查詢。

```bash
POST /_query
{
  "query": """
  FROM books
  | WHERE title LIKE '*搜尋*'
  | STATS COUNT(*) BY author
  """
}
```

---
