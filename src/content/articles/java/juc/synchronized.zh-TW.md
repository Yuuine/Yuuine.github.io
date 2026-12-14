---
translationOf: /juc/synchronized/
locale: zh-TW
sourceHash: baa0aebf4f4148b4b9ce21062bc67e7032aa991535c2afedf5637e5fef2af844
engine: deepseek-chat
translatedAt: '2026-12-14'
reviewed: false
codeMode: all
title: synchronized 詳解
description: 深入解析 Java synchronized 關鍵字的三種應用方式、底層原理及鎖升級機制。
---
## 簡介

synchronized 是 Java 中最常用的鎖，主要有三種應用方式：

> 同步方法，為當前物件（this）加鎖，進入同步程式碼前要取得當前物件的鎖；
> 同步靜態方法，為當前類別加鎖（鎖的是 Class 物件），進入同步程式碼前要取得當前類別的鎖；
> 同步程式碼區塊，指定加鎖物件，對給定物件加鎖，進入同步程式碼庫前要取得給定物件的鎖。

```java
// 關鍵字在實例方法上，鎖為目前實例
public synchronized void instanceLock() {
    
}

// 關鍵字在靜態方法上，鎖為目前Class物件
public static synchronized void classLock() {
    
}

// 關鍵字在程式碼區塊上，鎖為括號裡面的物件
public void blockLock() {
    Object o = new Object();
    synchronized (o) {
        
    }
}
```

---

## 鎖的四種狀態

### 簡介

`synchronized` 的鎖升級機制是 JVM 為提升並行效能而設計的核心最佳化策略。它透過動態調整同步方式，在「無競爭」假設下實現近乎零開銷，僅在必要時才付出重量級同步代價。

在 JDK 1.6 以前，所有的鎖都是「重量級」鎖，因為使用的是作業系統的互斥鎖，當一個執行緒持有鎖時，其他試圖進入 `synchronized` 區塊的執行緒將被阻塞，直到鎖被釋放。涉及了執行緒上下文切換和使用者態與核心態的切換，因此效率較低。

為了減少取得鎖和釋放鎖帶來的效能消耗，JDK 1.6 引入了「偏向鎖」和「輕量級鎖」的概念，對 `synchronized` 做了一次重大的升級

在 JDK 1.6 及其以後，一個物件有四種鎖狀態，它們級別由低到高依次是：

1. 無鎖狀態
2. 偏向鎖狀態
3. 輕量級鎖狀態
4. 重量級鎖狀態

一般情況下鎖只能升級，不能降級。

不同鎖狀態對比：

| 狀態   | 觸發條件         | 核心機制                        | 效能   |
|------|--------------|-----------------------------|------|
| 無鎖   | 初始狀態         | Mark Word 存 hashCode        | 最佳   |
| 偏向鎖  | 單執行緒首次進入      | Mark Word 存 threadId，後續直接通行 | 極低開銷 |
| 輕量級鎖 | 多執行緒交替存取（無並行） | CAS + Lock Record（堆疊上）       | 低開銷  |
| 重量級鎖 | 多執行緒真實競爭      | OS Mutex + Monitor          | 高開銷  |

> 從 JDK 15 開始，已經不再推薦使用偏向鎖。

下面先詳細介紹不同鎖狀態的特點，再介紹鎖升級機制。

---

### 無鎖

無鎖狀態是最開始的狀態，沒有對資源進行鎖定，任何執行緒都可以嘗試對資源進行操作。

---

### 偏向鎖

**偏向鎖** 是 HotSpot 虛擬機對同步程式碼在**無競爭或極少競爭**場景下的一種最佳化策略，是最早期、最輕量級的一種最佳化手段。

它的核心思想是：
> 如果一個執行緒取得了鎖，那麼在接下來的一段時間內，如果該執行緒再次請求同一個鎖，就不需要再進行任何同步操作（如 CAS、互斥等），直接認為它已經持有該鎖。

換句話說：**偏向鎖會「偏向」於第一個取得它的執行緒**，只要沒有其他執行緒競爭，這個執行緒就永遠不需要再進行同步。

範例：
```java
public class BiasedLockDemo {
    private final Object lock = new Object();

    public void doSomething() {
        synchronized (lock) {
            // 業務邏輯
        }
    }
}
```

- 如果只有一個執行緒呼叫 `doSomething()`，JVM 很可能對該 `lock` 物件啟用偏向鎖；
- 若多個執行緒交替呼叫，則偏向鎖會被撤銷，升級為輕量級鎖甚至重量級鎖。

---

### 輕量級鎖

輕量級鎖是 JVM 對 `synchronized` 關鍵字在低競爭、短時間持有鎖場景下的一種最佳化機制，位於偏向鎖之後、重量級鎖之前。它是 HotSpot JVM 鎖升級路徑中的第二階段。

雖然偏向鎖適用於**單執行緒反覆取得同一把鎖**的場景，但一旦出現**多執行緒交替存取（無真正並行）** 的情況（例如執行緒 A 執行完釋放鎖，執行緒 B 立即取得），偏向鎖就會被撤銷，造成效能損耗。

此時，如果多個執行緒**不會同時競爭**（即沒有真正的並行），而是**交替執行同步區塊**，那麼使用作業系統級別的互斥量（重量級鎖）就顯得「殺雞用牛刀」——因為重量級鎖涉及核心態切換，開銷大。

於是 JVM 引入了 **輕量級鎖**：
> 在沒有多執行緒**真正並行競爭**的情況下，透過 **CAS（Compare-And-Swap）** 操作和 **執行緒堆疊上的 Lock Record** 來實現快速加鎖/解鎖，避免進入作業系統核心。

**輕量級鎖的侷限性**

1. **自旋開銷**：
    - 輕量級鎖本身不包含自旋邏輯（自旋是在**膨脹為重量級鎖前的嘗試階段**）；
    - 但如果多個執行緒**真正並行**，輕量級鎖會迅速失敗並升級為重量級鎖。

2. **無法處理高競爭**：
    - 一旦偵測到競爭（CAS 失敗），JVM 會立即**膨脹（inflate）** 為重量級鎖；
    - 膨脹後，所有後續操作都走 Monitor 機制。

範例：
```java
public class LightweightLockDemo {
    private final Object lock = new Object();

    public void method() {
        synchronized (lock) {
            // 短臨界區
        }
    }

    public static void main(String[] args) throws InterruptedException {
        LightweightLockDemo demo = new LightweightLockDemo();
        
        Thread t1 = new Thread(demo::method);
        Thread t2 = new Thread(demo::method);
        
        t1.start();
        t2.start();
        
        t1.join();
        t2.join();
    }
}
```

- 如果 t1 和 t2 **幾乎不重疊執行**（如 t1 執行完 t2 才開始），JVM 可能使用輕量級鎖；
- 如果兩者**高度並行**，則很快升級為重量級鎖。

> 臨界區：指的是某一塊程式碼區域，它同一時刻只能由一個執行緒執行。

---

### 重量級鎖

重量級鎖 JVM 中 `synchronized` 關鍵字在**高並行競爭**場景下的最終實現形式，也是最「重」的一種鎖機制。它直接依賴於作業系統的 **互斥量（Mutex）** 和 **執行緒排程**，因此被稱為「重量級」。

當多個執行緒**真正並行地競爭同一把鎖**時：

- 偏向鎖已失效（被撤銷）；
- 輕量級鎖的 CAS 嘗試失敗（因為物件標頭已被其他執行緒修改）；

此時，繼續使用自旋或輕量級機制會導致 CPU 資源浪費（忙等待），JVM 會將鎖 **膨脹（inflate）** 為重量級鎖，讓作業系統介入管理執行緒的阻塞與喚醒。

> 核心思想：**用執行緒掛起/喚醒代替 CPU 自旋，節省資源**。

在 JVM 中，重量級鎖的實現基於 **Monitor（監視器）** 物件，也稱為 **ObjectMonitor**。

---

## 鎖升級機制

在 64 位元 JVM 中，每個 Java 物件都有一個 **物件標頭（Object Header）**，其中最關鍵的部分是 **Mark Word（標記欄位）**，佔 8 位元組（64 位元）。

### Mark Word 佈局（隨鎖狀態變化）

| 鎖狀態       | Mark Word 內容（64 位元）         |
|-----------|----------------------------|
| **無鎖**    | `unused:25                 | hashCode:31 | unused:1 | age:4 | biased_lock:0 | lock:01`                     |
| **偏向鎖**   | `thread:54                 | epoch:2 | unused:1 | age:4 | biased_lock:1 | lock:01`                      |
| **輕量級鎖**  | `pointer_to_lock_record:62 | lock:00`                                                  |
| **重量級鎖**  | `pointer_to_monitor:62     | lock:10`                                                      |
| **GC 標記** | `lock:11`                  |

> - `biased_lock`：是否開啟偏向（0=未開啟，1=已開啟）
> - `lock`：鎖狀態（01=無鎖/偏向，00=輕量，10=重量，11=GC）

JVM 透過**複用這 64 位元**，在不同狀態下儲存不同資訊，實現「零額外記憶體開銷」的鎖管理。

---

### 1. **無鎖狀態（Normal / Unlocked）**
- **初始狀態**：物件剛建立，未進入任何 synchronized 區塊。
- **Mark Word**：儲存物件的 `hashCode`（若未呼叫 `hashCode()`，可被覆蓋用於鎖）。
- **特點**：完全無同步開銷。

> 注意：一旦呼叫 `obj.hashCode()`，JVM 會**永久停用該物件的偏向鎖**（因為 hashCode 需要穩定儲存）。

---

### 2. **偏向鎖（Biased Locking）**

#### 觸發條件
- JVM 啟動後 **4 秒**（預設延遲，可透過 `-XX:BiasedLockingStartupDelay=0` 關閉）
- 物件未被雜湊（未呼叫 `hashCode()`）
- 未發生 GC 移動（G1/CMS 可能影響）
- 第一個執行緒首次進入 synchronized 區塊

#### 工作原理
1. 執行緒 A 首次進入 `synchronized(obj)`。
2. JVM 檢查物件是否可偏向（`biased_lock=0` 且無 hashcode）。
3. 執行 **CAS**，將 Mark Word 替換為：
    - `threadId = A`
    - `epoch`（用於批次撤銷）
    - `biased_lock = 1`
4. 後續 A 再次進入：**直接比對 threadId，匹配則通行**（無 CAS、無阻塞）。

#### 撤銷（Revoke）
當執行緒 B 嘗試取得同一物件的鎖：
- JVM 暫停執行緒 A（SafePoint）
- 檢查 A 是否仍在 synchronized 區塊內：
    - 若已退出 → 直接撤銷偏向，回到 **無鎖**
    - 若仍在執行 → 升級為 **輕量級鎖**

---

### 3. **輕量級鎖（Lightweight Locking）**

#### 觸發條件
- 偏向鎖被撤銷後，有多個執行緒**交替存取**（無真正並行）
- 或直接在無偏向環境下多執行緒競爭

#### 工作原理
1. 執行緒 A 進入 synchronized：
    - 在**自己棧幀**中建立 **Lock Record**
    - **CAS 將物件 Mark Word 替換為指向 Lock Record 的指標**
    - Mark Word 最低位設為 `00`
2. 執行緒 B 嘗試進入：
    - 發現 Mark Word 已被佔用（指向 A 的 Lock Record）
    - **自旋若干次**（預設 10 次，由 `_spin` 參數控制）
    - 若 A 已退出（恢復 Mark Word），B 成功 CAS 取得
    - 若自旋失敗 → 升級為 **重量級鎖**

---

### 4. **重量級鎖（Heavyweight / Inflated）**

#### 觸發條件
- 輕量級鎖自旋失敗
- 多執行緒**真實並行競爭**
- 或直接高並行情境

#### 工作原理
1. JVM 為物件分配一個 **Monitor 物件**
2. Mark Word 指向 Monitor 位址，最低兩位設為 `10`
3. Monitor 結構：
    - `_owner`：目前持有執行緒
    - `_EntryList`：阻塞佇列（BLOCKED 狀態）
    - `_WaitSet`：wait() 等待集合
4. 競爭執行緒進入 `_EntryList`，呼叫 OS 的 `mutex.lock()` 掛起
5. 釋放鎖時，喚醒 `_EntryList` 中一個執行緒（**非公平**）

---

```mermaid
graph TD
A[物件建立 無鎖] --> B{是否啟用偏向鎖}
    B -->|是| C[偏向鎖 執行緒A]
    B -->|否| D[輕量級鎖 執行緒A CAS]
    C -->|執行緒B 進入| E[檢查偏向持有執行緒]
    E -->|執行緒A 已退出| F[撤銷偏向]
    E -->|執行緒A 仍執行| G[升級輕量級鎖]
    F --> D
    G --> H[執行緒B 自旋 CAS]
    H -->|成功| I[執行緒B 持有輕量級鎖]
    H -->|失敗 超過閾值| J[升級重量級鎖]
    D -->|多執行緒競爭| J
    J --> K[Monitor 佇列 阻塞喚醒]
```

> - **升級不可逆**：一旦變為重量級鎖，不會降級（除非物件被回收）
> - **升級是單向效能妥協**：從「零開銷」 → 「使用者態自旋」 → 「核心態阻塞」

---
