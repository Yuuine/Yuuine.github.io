---
translationOf: /ai/rag/RAG_FAQs/
locale: zh-TW
sourceHash: 02418006c974969e58b95924ba4518079916cfa54aac015891affeecaffc588f
engine: deepseek-chat
translatedAt: '2026-12-14'
reviewed: false
codeMode: all
title: RAG 常見問題
description: RAG（檢索增強生成）常見問題解答，涵蓋工作流程、離線建構、線上推論等核心概念。
---
## 一、RAG 的工作流程

RAG 的整體流程可以分為 **離線建構** 和 **線上推論**兩個階段。

### 1. 離線階段（知識庫建構）

1. **文件蒐集與清理**

    * 收集結構化或非結構化文件（PDF、Markdown、資料庫等）
    * 去噪、去重、統一格式

2. **文件切分（Chunking）**

    * 依語意或長度將文件切分為若干片段
    * 可引入標題、章節資訊作為上下文

3. **向量化（Embedding）**

    * 使用 Embedding 模型將每個 chunk 轉換為向量表示

4. **向量儲存**

    * 將向量、原文內容及中繼資料存入向量資料庫

### 2. 線上階段（問答流程）

1. **使用者問題前處理**

    * 問題改寫、擴展、消歧

2. **問題向量化**

    * 將使用者問題轉換為向量

3. **相似度檢索（Recall）**

    * 在向量庫中進行 TopK 相似度搜尋或者 KNN + BM25 混合檢索
    * 可結合關鍵字或結構化條件進行多路召回

4. **上下文建構**

    * 將召回文件整理為上下文 Prompt

5. **大模型生成（Generation）**

    * 將 Prompt 輸入大模型
    * 生成最終回答

## 二、混合檢索

**混合檢索（Hybrid Search）**是指**同時使用多種檢索策略**（通常是向量檢索 + 關鍵詞檢索），並對結果進行融合排序，從而兼顧**語義召回能力**和**精確匹配能力**。

### 1. 為什麼需要混合檢索？

* 向量檢索對數字、專有名詞不敏感，而且檢索的文檔容易「語義相似但不相關」

### 2. 混合檢索的整體流程

```text
使用者問題
   ↓
Query 預處理
   ↓
並行召回
   ├─ 向量檢索（Embedding + 向量庫）
   └─ 關鍵詞檢索（BM25）
   ↓
候選結果合併
   ↓
融合排序（Score Fusion）
   ↓
TopK 文件
```

---

## 三、混合檢索是怎麼實現的？

### 1. 向量檢索實現

* 使用 Embedding 模型將 query 向量化
* 在向量庫中做 ANN 檢索
* 返回 TopK + 相似度分數

### 2. 關鍵詞檢索實現

* 基於倒排索引
* 使用 BM25
* 精確匹配關鍵詞、數字、ID

### 3. 結果融合

#### 1. 為什麼不能直接拼接結果？

* 各檢索通道的 score 尺度不同
* 不同檢索通道的結果不能排序比較

#### 2. 常見融合方式

#####  方式一：Score 歸一化 + 加權

```text
final_score = α * vector_score + β * bm25_score
```

* α、β 根據實際情況調整

##### 方式二：Rank Fusion（RRF）

* 基於排名而非分數
* 對 score 不敏感

##### 方式三： Rerank 模型

* 混合召回 → Rerank 精排

> 混合檢索透過並行使用向量檢索和關鍵詞檢索，在保證語義召回的同時補充精確匹配能力，並透過融合排序或 Rerank 得到最終結果。

---

### RRF

* **RRF（Reciprocal Rank Fusion）** 是一種**結果融合演算法**，用於將多路檢索（向量檢索、關鍵詞檢索等）得到的候選文件**按排名融合**，得到最終排序結果。
* 核心思想：**越靠前的文件貢獻越高，但不強依賴分數絕對值**。

選用 RRF 主要原因如下：
1. TopK 排名相對穩定，不易被異常分數干擾
2. 實現簡單，效果穩定

> RRF 常用於**粗召回融合**，再送給 Rerank 做精排。

實現思路參考

* 多路檢索結果：List<List<SearchResult>>

    * 每路結果按得分排序
    * 每個 `SearchResult` 包含 `docId` 和原始 score

核心演算法
```java
double k = 60.0; // 平滑常數
Map<String, Double> fusedScores = new HashMap<>();

for (List<SearchResult> results : allChannels) {
    for (int rank = 0; rank < results.size(); rank++) {
        SearchResult r = results.get(rank);
        fusedScores.merge(r.getDocId(), 1.0 / (k + rank + 1), Double::sum);
    }
}

// 按分數排序，取 TopN
List<SearchResult> finalResults = fusedScores.entrySet().stream()
        .sorted(Map.Entry.<String, Double>comparingByValue().reversed())
        .limit(topN)
        .map(entry -> fetchDocument(entry.getKey()))
        .collect(Collectors.toList());
```

---

## 四、如何優化 RAG 提高召回率

提高召回率的本質是讓使用者問題和知識庫中相關文件盡可能被召回。

優化點主要集中在 **查詢改寫、向量品質、文件切分、召回策略、TopK 調整、多路召回** 六個方面。

---

### 1. 查詢改寫（Query Rewrite / Expansion）

* 使用者問題通常過短、口語化或含指代（「它」、「這個」）
* 透過 LLM 或規則擴展查詢：

    * 原始問題 → 多條改寫查詢
    * 增加同義詞、上下文資訊
* **效果**：增加候選文件覆蓋率

### 2. 向量品質優化

* 使用和文件相同語言 / 領域的 embedding 模型
* 對專有名詞、業務術語做同義詞映射
* 確保 query 向量和文件向量在同一語意空間
* **效果**：減少語意匹配漏檢

### 3. 文件切分策略（Chunking）

* 文件切分過大 → 相似度被稀釋
* 文件切分過小 → 語意不完整
* 中文 300~800 字元為常用區間
* 保留標題、章節資訊，增加 overlap
* **效果**：提高語意召回命中率

### 4. 多路召回（Hybrid / Mixed Retrieval）

* 不僅依賴向量檢索，還可以加入：

    * 關鍵詞檢索（BM25 / Elasticsearch）
    * 結構化屬性 / 標籤 / 時間
* 候選集合併（去重 + Score 融合）
* **效果**：提高召回率

### 5. TopK 調整與召回優化

* 向量檢索 TopK 不宜太小
* 候選集稍大 → 後續 Rerank 精排
* 結合過濾條件（如時間、分類）降低雜訊
* **效果**：更多相關文件進入候選集，提高召回率

### 6. 其他優化手段

* **Embedding 微調**：使用業務問答資料做向量微調
* **快取熱點查詢結果**：保證重複 query 不漏文件
