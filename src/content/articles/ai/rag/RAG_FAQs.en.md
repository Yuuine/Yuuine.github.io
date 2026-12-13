---
translationOf: /ai/rag/RAG_FAQs/
locale: en
sourceHash: 02418006c974969e58b95924ba4518079916cfa54aac015891affeecaffc588f
engine: deepseek-chat
translatedAt: '2026-12-13'
reviewed: false
title: RAG Frequently Asked Questions
description: >-
  Answers to frequently asked questions about RAG (Retrieval-Augmented
  Generation), covering core concepts such as workflows, offline construction,
  and online inference.
---
## I. RAG Workflow

The overall RAG process can be divided into two stages: **offline construction** and **online inference**.

### 1. Offline Stage (Knowledge Base Construction)

1. **Document Collection and Cleaning**

    * Collect structured or unstructured documents (PDF, Markdown, databases, etc.)
    * Denoise, deduplicate, and unify formats

2. **Document Chunking**

    * Split documents into segments by semantics or length
    * Can incorporate titles and section information as context

3. **Embedding**

    * Use an embedding model to convert each chunk into a vector representation

4. **Vector Storage**

    * Store vectors, original text content, and metadata in a vector database

### 2. Online Stage (Question Answering Process)

1. **User Query Preprocessing**

    * Query rewriting, expansion, and disambiguation

2. **Query Embedding**

    * Convert the user query into a vector

3. **Similarity Retrieval (Recall)**

    * Perform TopK similarity search in the vector database or KNN + BM25 hybrid retrieval
    * Can combine keywords or structured conditions for multi-route recall

4. **Context Construction**

    * Organize the recalled documents into a context prompt

5. **LLM Generation**

    * Input the prompt into the LLM
    * Generate the final answer

## II. Hybrid Search

**Hybrid Search** refers to **using multiple retrieval strategies simultaneously** (typically vector retrieval + keyword retrieval) and fusing and ranking the results, thereby balancing **semantic recall capability** and **exact matching capability**.

### 1. Why is hybrid search needed?

* Vector retrieval is insensitive to numbers and proper nouns, and the retrieved documents are prone to being "semantically similar but irrelevant"

### 2. Overall workflow of hybrid search

```text
用户问题
   ↓
Query 预处理
   ↓
并行召回
   ├─ 向量检索（Embedding + 向量库）
   └─ 关键词检索（BM25）
   ↓
候选结果合并
   ↓
融合排序（Score Fusion）
   ↓
TopK 文档
```

---

## III. How Is Hybrid Retrieval Implemented?

### 1. Vector Retrieval Implementation

* Use an embedding model to vectorize the query
* Perform ANN retrieval in the vector store
* Return TopK + similarity scores

### 2. Keyword Retrieval Implementation

* Based on an inverted index
* Uses BM25
* Exact matching of keywords, numbers, and IDs

### 3. Result Fusion

#### 1. Why Can't Results Be Concatenated Directly?

* Scores from different retrieval channels are on different scales
* Results from different retrieval channels cannot be compared by ranking

#### 2. Common Fusion Methods

##### Method 1: Score Normalization + Weighting

```text
final_score = α * vector_score + β * bm25_score
```

* α and β are adjusted according to the actual situation

##### Method 2: Rank Fusion (RRF)

* Based on ranking rather than scores
* Insensitive to scores

##### Method 3: Rerank Model

* Hybrid recall → Rerank fine-ranking

> Hybrid retrieval runs vector retrieval and keyword retrieval in parallel, supplementing semantic recall with exact matching capability, and obtains the final result through fusion ranking or Rerank.

---

### RRF

* **RRF (Reciprocal Rank Fusion)** is a **result fusion algorithm** used to **fuse candidates by rank** obtained from multiple retrieval paths (vector retrieval, keyword retrieval, etc.) to produce the final ranking result.
* Core idea: **Documents ranked higher contribute more, but it does not strongly depend on the absolute values of scores**.

The main reasons for choosing RRF are as follows:
1. TopK rankings are relatively stable and less susceptible to interference from anomalous scores
2. Simple to implement and stable in effect

> RRF is often used for **coarse recall fusion**, and the result is then sent to Rerank for fine-ranking.

Implementation approach reference

* Multi-path retrieval results: List<List<SearchResult>>

    * Each path's results are sorted by score
    * Each `SearchResult` contains `docId` and the original score

Core algorithm
```java
double k = 60.0; // 平滑常数
Map<String, Double> fusedScores = new HashMap<>();

for (List<SearchResult> results : allChannels) {
    for (int rank = 0; rank < results.size(); rank++) {
        SearchResult r = results.get(rank);
        fusedScores.merge(r.getDocId(), 1.0 / (k + rank + 1), Double::sum);
    }
}

// 按分数排序，取 TopN
List<SearchResult> finalResults = fusedScores.entrySet().stream()
        .sorted(Map.Entry.<String, Double>comparingByValue().reversed())
        .limit(topN)
        .map(entry -> fetchDocument(entry.getKey()))
        .collect(Collectors.toList());
```

---

## IV. How to Optimize RAG to Improve Recall

The essence of improving recall is to ensure that the user's question and the relevant documents in the knowledge base are retrieved as much as possible.

The optimization points are mainly concentrated in six aspects: **query rewriting, vector quality, document chunking, retrieval strategy, TopK adjustment, and multi-route retrieval**.

---

### 1. Query Rewrite / Expansion

* User questions are usually too short, colloquial, or contain references ("it", "this")
* Expand queries through an LLM or rules:

    * Original question → multiple rewritten queries
    * Add synonyms and contextual information
* **Effect**: Increases candidate document coverage

### 2. Vector Quality Optimization

* Use an embedding model in the same language/domain as the documents
* Perform synonym mapping for proper nouns and business terms
* Ensure that query vectors and document vectors are in the same semantic space
* **Effect**: Reduces missed detections in semantic matching

### 3. Document Chunking Strategy

* Document chunks too large → similarity is diluted
* Document chunks too small → semantics are incomplete
* For Chinese, 300–800 characters is a commonly used range
* Preserve title and section information, and add overlap
* **Effect**: Improves the hit rate of semantic recall

### 4. Hybrid / Mixed Retrieval

* Do not rely only on vector retrieval; you can also add:

    * Keyword retrieval (BM25 / Elasticsearch)
    * Structured attributes / tags / time
* Merge candidate sets (deduplication + score fusion)
* **Effect**: Improves recall

### 5. TopK Adjustment and Recall Optimization

* The TopK for vector retrieval should not be too small
* A slightly larger candidate set → subsequent Rerank fine ranking
* Combine filtering conditions (such as time and category) to reduce noise
* **Effect**: More relevant documents enter the candidate set, improving recall

### 6. Other Optimization Methods

* **Embedding fine-tuning**: Use business Q&A data for vector fine-tuning
* **Cache hot query results**: Ensure that repeated queries do not miss documents
