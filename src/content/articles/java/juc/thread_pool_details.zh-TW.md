---
translationOf: /juc/thread_pool_details/
locale: zh-TW
sourceHash: 45734f20508746a4adc17487a51046969f199aca04fce4ac6fba30bf85158945
engine: deepseek-chat
translatedAt: '2026-12-14'
reviewed: false
codeMode: all
title: 執行緒池詳解
description: 詳解 Java 執行緒池的工作原理、核心參數配置及最佳實踐，提升系統效能和回應速度。
---
## 簡介

執行緒池（Thread Pool）是一種用於管理和重複使用執行緒資源的設計模式。它透過預先建立一定數量的執行緒，並將任務分配給這些執行緒來執行，從而避免了頻繁建立和銷毀執行緒所帶來的開銷，提高了系統的效能和回應速度。

頻繁的建立和銷毀執行緒會導致系統資源的浪費，尤其是在高併發場景下。執行緒池透過重複使用現有執行緒，減少了執行緒建立和銷毀的次數，從而提升了系統的整體效率。

主要好處：

1. **降低資源消耗**：執行緒池裡的執行緒是可以重複利用的。一旦執行緒完成了某個任務，它不會立即銷毀，而是回到池子裡等待下一個任務。這就避免了頻繁建立和銷毀執行緒帶來的開銷。
2. **提高回應速度**：執行緒池裡會維護一定數量的核心執行緒，任務來了之後，可以直接交給這些已經存在的、空閒的執行緒去執行，省去了建立執行緒的時間，任務能夠更快地得到處理。
3. **提高執行緒的可管理性**：執行緒池允許我們統一管理池中的執行緒。我們可以配置執行緒池的大小（核心執行緒數、最大執行緒數）、任務佇列的類型和大小、拒絕策略等。這樣就能控制併發執行緒的總量，防止資源耗盡，保證系統的穩定性。同時，執行緒池通常也提供了監控介面，方便我們了解執行緒池的運行狀態（比如有多少活躍執行緒、多少任務在排隊等），便於調優。

---

## Executor 框架

### Java Executor 框架介紹

`Executor` 框架是 `java.util.concurrent` 套件中提供的並行程式設計核心元件，自 `Java 5` 引入以來，它顯著簡化了多執行緒任務的管理。此框架的核心設計理念是將「任務的提交」與「任務的執行」解耦，從而實現執行緒的高效復用與管理，避免直接使用 `Thread` 類別所帶來的資源開銷與複雜性。

除此之外，`Executor` 還有助於避免 this 逃逸問題。
> 在傳統的多執行緒程式設計中，如果一個物件在其建構函式中啟動了一個執行緒，並將 `this` 參照傳遞給該執行緒，可能會導致該物件在完全建構之前就被其他執行緒存取，從而引發不可預期的行為。透過使用 `Executor` 框架，任務的提交與執行被分離，避免了在物件建構過程中啟動執行緒，從而有效防止了 this 逃逸問題。

### ThreadPoolExecutor

執行緒池實作類別 `ThreadPoolExecutor` 是 `Executor` 框架最核心的類別。

### 執行緒池參數分析

`ThreadPoolExecutor` 類別中提供的四個建構方法。最完整的建構方法如下：

```java
    /**
     * 使用給定的初始參數建立一個新的 ThreadPoolExecutor。
     */
    public ThreadPoolExecutor(int corePoolSize,//執行緒池的核心執行緒數量
                              int maximumPoolSize,//執行緒池的最大執行緒數
                              long keepAliveTime,//當執行緒數大於核心執行緒數時，多餘的空閒執行緒存活的最長時間
                              TimeUnit unit,//時間單位
                              BlockingQueue<Runnable> workQueue,//任務佇列，用來儲存等待執行任務的佇列
                              ThreadFactory threadFactory,//執行緒工廠，用來建立執行緒，一般預設即可
                              RejectedExecutionHandler handler//拒絕策略，當提交的任務過多而無法及時處理時，我們可以自訂策略來處理任務
                               ) {
        if (corePoolSize < 0 ||
            maximumPoolSize <= 0 ||
            maximumPoolSize < corePoolSize ||
            keepAliveTime < 0)
            throw new IllegalArgumentException();
        if (workQueue == null || threadFactory == null || handler == null)
            throw new NullPointerException();
        this.corePoolSize = corePoolSize;
        this.maximumPoolSize = maximumPoolSize;
        this.workQueue = workQueue;
        this.keepAliveTime = unit.toNanos(keepAliveTime);
        this.threadFactory = threadFactory;
        this.handler = handler;
    }
```

`ThreadPoolExecutor` 3 個最重要的參數：

- `corePoolSize` : 執行緒池中始終保持存活的的核心執行緒數，即使閒置也不會被回收（除非設定 `allowCoreThreadTimeOut`）。
- `maximumPoolSize` : 執行緒池允許建立的最大執行緒數量。當核心執行緒都在忙碌且任務佇列已滿時，會建立新執行緒直到達到此數量。
- `workQueue`: 新任務來的時候會先判斷目前執行的執行緒數量是否達到核心執行緒數，如果達到的話，新任務就會被存放在佇列中。

`ThreadPoolExecutor`其他常見參數 :

- `keepAliveTime`:執行緒池中的執行緒數量大于 `corePoolSize` 的時候，如果這時沒有新的任務提交，核心執行緒外的執行緒不會立即銷毀，而是會等待，直到等待的時間超過了 `keepAliveTime`才會被回收銷毀。
- `unit` : `keepAliveTime` 參數的時間單位。
- `threadFactory` :executor 建立新執行緒的時候會用到。
- `handler` :拒絕策略。

---

### 任務佇列

| 佇列                    | 特點          | 適用場景        |
|-----------------------|-------------|-------------|
| `ArrayBlockingQueue`  | 有界、效能穩定     | **推薦**      |
| `LinkedBlockingQueue` | 預設容量 Integer.MAX_VALUE（近似無界） | **高風險 OOM** |
| `SynchronousQueue`    | 不存任務，直接交給執行緒 | 高並行、短任務     |
| `DelayQueue`          | 定時任務        | 定時執行緒池       |


### `ThreadPoolExecutor` 拒絕策略

如果目前同時執行的執行緒數量達到最大執行緒數量並且佇列也已經被放滿了任務時，`ThreadPoolExecutor` 定義一些策略:

- `ThreadPoolExecutor.AbortPolicy`：拋出 `RejectedExecutionException`來拒絕新任務的處理。
- `ThreadPoolExecutor.CallerRunsPolicy`：呼叫執行自己的執行緒執行任務，也就是直接在呼叫`execute`方法的執行緒中執行(`run`)被拒絕的任務，如果執行程序已關閉，則會丟棄該任務。因此這種策略會降低對於新任務提交速度，影響程式的整體效能。如果您的應用程式可以承受此延遲並且你要求任何一個任務請求都要被執行的話，你可以選擇這個策略。
- `ThreadPoolExecutor.DiscardPolicy`：不處理新任務，直接丟棄掉。
- `ThreadPoolExecutor.DiscardOldestPolicy`：此策略將丟棄最早的未處理的任務請求。

快速對比：
| 策略                    | 行為     | 使用建議     |
|-----------------------|--------|----------|
| `AbortPolicy`         | 拋異常    | 預設，快速失敗  |
| `CallerRunsPolicy`    | 呼叫執行緒執行 | **削峰限流** |
| `DiscardPolicy`       | 丟任務    | 不重要任務    |
| `DiscardOldestPolicy` | 丟最老任務  | 不推薦      |

### 建立執行緒池

在 Java 中，主要有兩種建立執行緒池的方式
1. 透過 `ThreadPoolExecutor` 建構函式直接建立 (推薦)**

可精確控制所有參數，提供更高的可控性與安全性。
範例：
```java
import java.util.concurrent.*;

ExecutorService customPool = new ThreadPoolExecutor(
    5,                  // corePoolSize
    10,                 // maximumPoolSize
    60L, TimeUnit.SECONDS,  // keepAliveTime
    new ArrayBlockingQueue<>(100),  // 有界佇列，容量100
    Executors.defaultThreadFactory(),
    new ThreadPoolExecutor.CallerRunsPolicy()  // 拒絕策略
);
```

2. 透過 `Executors` 工廠類別建立

透過`Executors`工具類別可以建立多種類型的執行緒池，包括：

- `FixedThreadPool`：固定執行緒數量的執行緒池。該執行緒池中的執行緒數量始終不變。當有一個新的任務提交時，執行緒池中若有閒置執行緒，則立即執行。若沒有，則新的任務會被暫存在一個任務佇列中，待有執行緒閒置時，便處理在任務佇列中的任務。
- `SingleThreadExecutor`： 只有一個執行緒的執行緒池。若多餘一個任務被提交到該執行緒池，任務會被保存在一個任務佇列中，待執行緒閒置，按先入先出的順序執行佇列中的任務。
- `CachedThreadPool`： 可根據實際情況調整執行緒數量的執行緒池。執行緒池的執行緒數量不確定，但若有閒置執行緒可以復用，則會優先使用可復用的執行緒。若所有執行緒均在工作，又有新的任務提交，則會建立新的執行緒處理任務。所有執行緒在目前任務執行完畢後，將返回執行緒池進行復用。
- `ScheduledThreadPool`：給定的延遲後執行任務或者定期執行任務的執行緒池。

《阿里巴巴 Java 開發手冊》強制執行緒池不允許使用 `Executors` 去建立，而是透過 `ThreadPoolExecutor` 建構函式的方式，這樣的處理方式能夠更加明確執行緒池的執行規則，規避資源耗盡的風險

`Executors` 返回執行緒池物件的弊端如下：

- `FixedThreadPool` 和 `SingleThreadExecutor`:使用的是阻塞佇列 `LinkedBlockingQueue`，任務佇列最大長度為 `Integer.MAX_VALUE`，可以看作是無界的，可能堆積大量的請求，從而導致 OOM。
- `CachedThreadPool`:使用的是同步佇列 `SynchronousQueue`, 允許建立的執行緒數量為 `Integer.MAX_VALUE` ，如果任務數量過多且執行速度較慢，可能會建立大量的執行緒，從而導致 OOM。
- `ScheduledThreadPool` 和 `SingleThreadScheduledExecutor`:使用的無界的延遲阻塞佇列`DelayedWorkQueue`，任務佇列最大長度為 `Integer.MAX_VALUE`,可能堆積大量的請求，從而導致 OOM。

---

## 執行緒池參數最佳實踐

先判斷執行緒池要執行的任務類型

1. CPU 密集型任務
特點： 幾乎不阻塞，主要消耗 CPU 資源
設計目標：**減少執行緒切換開銷**，最大化 CPU 利用率
推薦配置：
```text
corePoolSize = CPU 核心數
maximumPoolSize = CPU 核心數 + 1
workQueue = 有界佇列
```

2. IO 密集型任務
特點：大量阻塞（DB/RPC/HTTP等）
設計目標：**阻塞時仍能充分利用 CPU 資源**
```text
corePoolSize = CPU 核心數 * 2 ~ CPU 核心數 * 4
maximumPoolSize = 更大
workQueue = 有界佇列
```

---
