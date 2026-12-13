---
translationOf: /ai/rag/introduceRAG/
locale: en
sourceHash: 4146dbe4608c0cb563128a1445ead365ea860ee4be858382132638d9db9dc544
engine: deepseek-chat
translatedAt: '2026-12-13'
reviewed: false
title: What is RAG?
description: >-
  Introduces Retrieval-Augmented Generation (RAG) technology, explaining how to
  optimize large language model outputs through external knowledge bases,
  mitigate hallucination issues, and break through static knowledge boundaries.
---
## I. Introduction

**Retrieval-Augmented Generation (RAG) is a technique that supplements text generation with information from private or proprietary data sources**. It is used to optimize the output performance of Large Language Models (LLMs). By combining external knowledge bases with generative models, it enables models to access domain-specific or real-time updated information without retraining, thereby improving the accuracy, relevance, and reliability of responses.
The core of RAG lies in bridging the strengths of information retrieval systems (such as search and databases) and generative models, allowing models to retrieve relevant facts from external data sources and incorporate them into the generation process. This makes RAG particularly suitable for applications that require factual accuracy, such as chatbots, enterprise knowledge management systems, or real-time query tools.

---

## II. Why Is RAG Needed?

Large Language Models (LLMs) demonstrate strong capabilities in natural language understanding and generation tasks, but their inherent limitations are particularly prominent in **knowledge-intensive scenarios**. To overcome these limitations, **Retrieval-Augmented Generation (RAG)** has been proposed and widely adopted. Its core motivations can be summarized in the following three points:

### 1. **Mitigating the Hallucination Problem**

LLMs generate text based on probabilistic modeling and are prone to producing "plausible but incorrect" answers (i.e., hallucinations) when lacking clear evidence.
RAG anchors the generation process to **verifiable external evidence** (such as enterprise documents, policy files, and real-time databases), significantly reducing factual errors. Combined with post-hoc verification (such as NLI discrimination and citation tracing), the system can further filter out unreliable outputs.

### 2. **Breaking Through the Boundaries of Static Knowledge**

The knowledge of LLMs is limited to the time point of their training data (i.e., "knowledge freeze"), and they cannot acquire **new events, dynamic data, or private domain knowledge after training** (such as internal company documents and user personal profiles).
By **decoupling knowledge storage from model parameters**, RAG achieves "the model stays unchanged while knowledge stays current"—simply updating the vector store or structured data sources enables the system to immediately grasp new information.

### 3. **Improving Interpretability and Controllability**

In the RAG architecture, generated results can be traced back to specific retrieved evidence (retrieved passages), which provides the system with **natural explainability**.
Operations personnel or users can review the evidence used to judge the reliability of answers; developers can also **finely control the quality and scope of generated content** by optimizing the retriever (such as adjusting recall strategies and filtering low-quality documents), without modifying the complex language model itself.

---

### Note: Comparison Between RAG and Fine-tuning

| Dimension          | Fine-tuning     | RAG                      |
|-------------|---------------------|--------------------------|
| **Core Objective**    | Optimize "how to say it" (style, format, task alignment) | Address "what to say" (facts, data, knowledge)        |
| **Knowledge Update Cost**  | High (requires retraining, evaluation, and deployment)      | Extremely low (only update the knowledge base, effective within seconds)          |
| **Private Data Security** | High risk (data is mixed into the model and difficult to isolate)     | Secure (accessed on demand during retrieval, supports RBAC permission control) |
| **Factual Accuracy**   | Relies on model memory, prone to becoming outdated          | Relies on real-time evidence, high accuracy              |
| **Typical Scenarios**    | Customer service script customization, code style transfer, summarization templating | Enterprise knowledge Q&A, legal/medical consultation, real-time data queries    |

> **Current Consensus**: RAG and fine-tuning are not mutually exclusive but are layered and synergistic—fine-tuning is used for task alignment, and RAG is used for knowledge supply. Some systems even adopt a hybrid approach of **RAG + LoRA fine-tuning** to balance efficiency and accuracy.

---

## III. How RAG Works

RAG (Retrieval-Augmented Generation) is a **hybrid architecture that combines information retrieval with language generation**.

Its core idea is: before generating an answer, first retrieve the document fragments most relevant to the user's query from an external knowledge base, and feed these fragments as context to the generation model, thereby guiding it to output answers that are **factually accurate and evidence-traceable**.

Today's RAG systems have moved beyond the early two-stage (retrieval + generation) pipeline and evolved into closed-loop architectures that support **iterative retrieval, multi-source fusion, and confidence feedback**.

```mermaid
flowchart LR
    A["用户查询"] --> B{"智能检索器\n(含查询理解与改写)"} 
    B --> C["多源知识库\n• 向量库（PDF/网页）\n• 结构化数据库\n• 实时API"]
    C --> D["Top-k 候选"]
    D --> E{"重排序器"}
    E --> F["精选证据集\n（带置信度分数）"]
    A --> G["动态提示构造"]
    F --> G
    G --> H{"生成器\n(LLM + 引用约束)"} 
    H --> I["带引用的答案"]
```

### 1. Retrieval Stage

- **Input**: the original query $ q $
- **Enhancement processing**:
    - **Query understanding**: identify entities, intent, and time sensitivity (e.g., "latest", "2025")
    - **Query rewriting**: use an LLM to convert vague questions into explicit retrieval statements (e.g., "Is it compliant?" → "Compliance requirements of the 2025 EU AI Act for medical AI")
- **Multi-path retrieval**:
    - **Dense retrieval**: semantic similarity retrieval based on vector embeddings (e.g., cosine similarity)
    - **Sparse retrieval**: keyword-based statistical retrieval (e.g., BM25)
    - **Hybrid retrieval**: weighted fusion of dense and sparse scores to improve recall diversity
- **Index backends**: FAISS (local), Pinecone (cloud-hosted), Milvus (open-source vector database), all of which support **filtered retrieval with metadata**.

---

### 2. Generation Stage

- **Input construction**: use a **citation-aware prompting** template, for example:
  ```text
  根据以下资料回答问题，并在句末标注引用编号：
  
  [1] 《欧盟AI法案（2025修订版）》第12条：高风险AI系统须通过独立第三方认证。
  [2] 欧盟委员会2025年4月指南：医疗诊断AI属于高风险类别。
  
  问题：2025年欧盟新出台的AI法案对医疗诊断系统有何影响？
  答案：
  ```
- **Generation models**:
    - **Cloud models**
    - **Private deployment**
- **Output control**:
    - **Mandatory citation**: ensure every sentence is grounded via constrained decoding
    - **Hallucination detection**: call a lightweight NLI model to verify premise–conclusion consistency
    - **Confidence scoring**: output a credibility score (0–1) based on retrieval relevance and generation consistency

---

### 3. Formal Definition

$$
P(a, \mathcal{E} \mid q) = \sum_{\mathcal{D}' \subseteq \mathcal{D}} P(\mathcal{D}' \mid q) \cdot P(a, \mathcal{E} \mid q, \mathcal{D}')
$$

where:

- $ \mathcal{D}' $ is the subset of evidence selected from the knowledge base $ \mathcal{D} $;
- $ \mathcal{E} $ is an explicit citation marker (e.g., `[1]`);
- $ P(\mathcal{D}' \mid q) $ is jointly modeled by the **retriever + reranker**;
- real systems use **Top-$k$ approximation + confidence filtering** to avoid combinatorial explosion.

---

## IV. Key Component Descriptions

### 1. Knowledge Source

**Type extensions**:

- **Unstructured text**: PDF, Word, web pages (parsed via Unstructured.io or LlamaIndex)
- **Structured data**: SQL databases, NoSQL (accessed via text-to-SQL or vectorized fields)
- **Real-time APIs**: weather, stock prices, news feeds (dynamically injected via function calling)
- **Multimodal content**: image OCR text, audio transcripts (uniformly embedded into the text vector space)

**Preprocessing best practices**:

- Use **semantic chunking** instead of fixed-length splitting (e.g., based on sentence embedding clustering)
- Add **rich metadata**: source, author, update time, permission tags, credibility level
- Support **incremental updates and version control** (e.g., using LangChain's Ingestion Pipeline)

> **Best practice**: Avoid hard splits across semantic boundaries (e.g., truncating in the middle of a sentence)

---

### 2. Retriever

**Responsibilities**
- Map the user query $ q $ to the set of most relevant document chunks in the knowledge base $ \{d_i\} $;
- Balance **recall** and **precision**.

**Technical classification**

| Type       | Core feature             | Advantages                 | Limitations             |
|----------|------------------|--------------------|----------------|
| **Dense retrieval** | Matching based on semantic vector similarity    | Strong semantic generalization, supports cross-lingual and synonymous expressions | Higher computational cost, high system resource requirements |
| **Sparse retrieval** | Matching based on keywords and term statistics   | High precision, low resource consumption         | Difficult to handle semantic paraphrasing and implicit expressions  |
| **Hybrid retrieval** | Combines semantic matching and keyword matching     | More comprehensive recall, higher overall accuracy      | Increased architectural complexity and tuning cost   |
| **Recursive retrieval** | Multi-stage retrieval based on context or metadata | Can dynamically narrow the retrieval scope and improve relevance    | Strongly depends on knowledge organization and metadata quality  |

**Advanced features**:
- **Query Routing**: Determine whether retrieval is needed (e.g., chit-chat vs. factual Q&A)
- **Multi-hop retrieval**: Generate sub-queries based on preliminary answers and retrieve iteratively (for complex reasoning)
- **Retrieval caching**: Cache results for high-frequency queries to reduce latency and cost

---

### 3. Generator

**Model selection considerations**:

- **General scenarios**: Choose a general-purpose large model with stable language generation capability, low response latency, and the ability to maintain factual consistency under long-context conditions.
- **Private deployment scenarios**: Choose a model that supports local deployment, offers strong controllability, and can be deeply integrated with the retrieval system through task fine-tuning or parameter-efficient adaptation.
- **Resource-constrained or edge scenarios**: Choose a lightweight model with a smaller parameter scale and low inference overhead that still possesses basic understanding and generation capabilities.

Regardless of the specific choice, the core responsibility of the generator in a RAG system is not to "memorize knowledge," but to **summarize, reorganize, and express retrieval results under strong contextual constraints**.

**Prompt engineering evolution**:
- From simple concatenation to **XML/JSON structured context**
- Introduce **system prompt constraints**: "Answer only based on the provided materials; if there is no relevant information, answer 'unknown'"
- Support **multi-document cross-validation**: "If multiple sources agree, increase confidence"

---

### 4. Enhancement Components

| Component            | Function description                                                 |
|---------------|------------------------------------------------------|
| **Intelligent reranker**    | Rerank Top-k results to improve top precision                               |
| **Query expansion module**    | Automatically generate synonymous queries or sub-questions based on an LLM                                  |
| **Citation verifier**     | Check in the post-processing stage whether the generated content actually exists in the retrieval results                              |
| **Agent control layer** | Introduce ReAct or Plan-and-Execute on top of RAG to implement a "retrieve→reason→retrieve again" loop |

---
