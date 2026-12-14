---
translationOf: /distributed/Elasticsearch/
locale: en
sourceHash: 0eddfaf7b7eafdd60e7ed307411d510ca184bce8782ff480064722bf696228e7
engine: deepseek-chat
translatedAt: '2026-12-14'
reviewed: false
codeMode: all
title: Distributed Search Engine Elasticsearch
description: >-
  Introduces the core concepts, architecture design, and application scenarios
  of the Elasticsearch distributed search engine, suitable for full-text search
  and log analysis.
---
## 1. What Is Elasticsearch

[Elasticsearch](https://github.com/elastic/elasticsearch) is a distributed, RESTful search and analytics engine based on Apache Lucene and the core component of the Elastic Stack. It supports real-time data ingestion, storage, search, and analytics, and is widely used in full-text search, log analysis, observability, and security. In 9.x, Elasticsearch is built on Lucene 10, further improving performance, vector search capabilities, and AI integration.

> A distributed system is a system composed of multiple interconnected independent computers (nodes) that collaborate over a network to complete tasks, rather than relying on a single centralized server. The core goals of a distributed architecture are high availability, scalability, and fault tolerance.

> [Apache Lucene](https://lucene.apache.org/) is an open-source, high-performance full-text search engine library written in Java that provides powerful indexing and search capabilities. It is the underlying engine for many search systems, including Elasticsearch.

### Key Features

- **Powerful search capabilities**: Supports full-text search, vector search (kNN), and hybrid search
- **Vector database support**: Built-in efficient approximate nearest neighbor (ANN) search, suitable for RAG and semantic search, with BBQ quantization enabled by default
- **ES|QL query language**: A piped query language that supports advanced analytics such as LOOKUP JOIN and cross-cluster queries
- **Data streams and time series optimization**: Built-in TSDB and LogsDB modes to optimize storage and queries
- **Failure store**: Data streams support redirection of ingestion failures to improve reliability
- **High availability and scalability**: Distributed architecture with support for horizontal scaling and real-time operations

### Core Components

- **Index**: The data storage unit, similar to a table in a database
- **Document**: The basic data unit in JSON format
- **Shard**: A partition of an index that supports distributed storage
- **Cluster**: A cluster of nodes that provides high availability
- **Mapping**: Field type definitions
- **Query DSL**: A structured query language

## 2. Basic Syntax of Elasticsearch

Elasticsearch uses a RESTful API for operations, primarily interacting with the `_api` endpoint through HTTP requests (such as PUT, POST, GET, DELETE).

### Creating an Index and Mapping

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
        "quantization": "bbq"  # 9.x default quantization
      }
    }
  }
}
```

### Indexing Documents

```bash
POST /books/_doc/1
{
  "title": "Elasticsearch Guide",
  "author": "Elastic",
  "publish_date": "2025-01-01",
  "embedding": [0.1, 0.2, ...]
}

# Batch indexing
POST /books/_bulk
{ "index": { "_id": "2" } }
{ "title": "Advanced Search", "author": "John Doe" }
```

### Basic Search

```bash
GET /books/_search
{
  "query": {
    "match": {
      "title": "Elasticsearch"
    }
  }
}

# Vector search (kNN)
GET /books/_search
{
  "knn": {
    "field": "embedding",
    "query_vector": [0.1, 0.2, ...],
    "k": 10,
    "num_candidates": 100
  }
}

# Hybrid search (combining text and vectors)
GET /books/_search
{
  "query": {
    "match": { "title": "Guide" }
  },
  "knn": { ... }
}
```

## 3. Advanced features of Elasticsearch

### ES|QL queries

ES|QL supports piped queries, LOOKUP JOIN, and cross-cluster search (CCS).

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

### Vector quantization (BBQ)

In 9.x, BBQ is enabled by default, significantly reducing memory usage and improving query speed.

```bash
# Enable quantization in field definitions
"embedding": {
  "type": "dense_vector",
  "dims": 1024,
  "index": true,
  "similarity": "cosine",
  "quantization": "bbq"
}
```

### Data Streams

Suitable for logs and time series, with support for failure stores.

```bash
PUT _data_stream/my-logs
{
  "data_stream_options": {
    "failure_store": { "enabled": true }
  }
}
```

### 4. ES 9.x

#### 4.1 Authentication and security (HTTP header examples)

ES clusters are usually deployed in protected environments and require authentication. Common methods include Basic, Bearer token, API Key, etc.:

- Basic (username: password)

```bash
# Basic Auth
curl -u elastic:password -XGET "https://es.example.com:9200/_cluster/health"
```

- API Key (recommended for service-to-service interaction)

```bash
# Create API Key (one-time, created by a user with permission)
POST /_security/api_key
{
  "name": "my-service-key",
  "role_descriptors": { }
}

# Pass in the Header when using
Authorization: ApiKey <base64(id:api_key)>
```

- Bearer (OAuth or token)

```bash
Authorization: Bearer <access_token>
```

#### 4.2 Indexing and mapping (vector fields and quantization)

In 9.x, vector search capabilities continue to be enhanced, and BBQ (block-based quantization) is enabled by default in many scenarios, significantly reducing memory and improving approximate nearest neighbor (ANN) retrieval performance.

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
        "quantization": "bbq"     # Common recommendation for 9.x: enable quantization to save memory
      }
    }
  }
}
```

Note: Vector field indexing usually consumes considerable resources; in production, you need to trade off based on query throughput and accuracy (dims, num_candidates, quantization parameters, etc.).

#### 4.3 Vector (kNN) retrieval and hybrid retrieval examples

- Pure vector kNN query:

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

- Hybrid retrieval (vector + text scoring): a common approach is to combine vector retrieval scores and text retrieval scores (script_score / rescore) to achieve better ranking.

```bash
GET /books/_search
{
  "query": {
    "bool": {
      "must": [
        { "match": { "title": "Search related words" } }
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

(In actual production, vector scores are often normalized and then combined with text scores using weights)

#### 4.4 High-throughput retrieval: Point-in-Time (PIT) + search_after

For scenarios with deep pagination or strongly consistent reads, PIT + search_after is recommended (replacing scroll in most interactive scenarios).

```bash
# 1) Create PIT (Point in Time)
POST /books/_pit?keep_alive=1m
# Return pit_id

# 2) Use search with pit + search_after
GET /books/_search
{
  "pit": { "id": "<pit_id>" , "keep_alive": "1m" },
  "size": 100,
  "query": { "match_all": {} },
  "search_after": ["<last_sort_value>"]
}

# 3) Close PIT after completion
DELETE /_pit
{
  "id": ["<pit_id>"]
}
```

PIT ensures that paginated queries run on a consistent snapshot, avoiding instability caused by deep pagination.

#### 4.5 Async Search

Use asynchronous search when queries are expensive or need to be executed in the background and retrieved later.

```bash
# Submit asynchronous search (do not wait for completion)
POST /_async_search?wait_for_completion=false
{
  "query": { "match_all": {} },
  "size": 1000
}

# Query asynchronous task result
GET /_async_search/<id>

# Cancel task
DELETE /_async_search/<id>
```

#### 4.6 Bulk / Ingest / Pipeline (batch writing and preprocessing)

- Use the bulk API for efficient batch writing:

```bash
POST /_bulk
{ "index": { "_index": "books", "_id": "1" } }
{ "title": "A", "content": "...", "embedding": [ ... ] }
{ "index": { "_index": "books", "_id": "2" } }
{ "title": "B", "content": "...", "embedding": [ ... ] }
```

- Combine Ingest Pipelines at write time (e.g., text processing, tokenization, denoising, metadata extraction):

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

#### 4.7 Data migration: reindex and update_by_query

- reindex: copy data from one index to another (mappings can be adjusted on the destination index)

```bash
POST _reindex
{
  "source": { "index": "old_index" },
  "dest": { "index": "new_index" }
}
```

- update_by_query: batch modify documents that match a condition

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

#### 4.8 ES|QL (piped SQL-like queries)

ES|QL provides SQL-like syntax and supports piped computation, making it suitable for analytical queries.

```bash
POST /_query
{
  "query": """
  FROM books
  | WHERE title LIKE '*search*'
  | STATS COUNT(*) BY author
  """
}
```

---
