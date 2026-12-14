---
translationOf: /sql/mysql_log/
locale: zh-TW
sourceHash: 3b06aca61949c950d376685d98e547b46fbb75d7316e78821e787eb8a589bfc3
engine: deepseek-chat
translatedAt: '2026-12-14'
reviewed: false
codeMode: all
title: MySQL 日誌詳解
description: 詳解 MySQL 日誌系統，包括錯誤日誌、慢查詢日誌、binlog、redo log 和 undo log 的作用與使用。
---
## 前言

MySQL 日誌 主要包括錯誤日誌、一般查詢日誌、慢查詢日誌、交易日誌、二進位日誌、回滾日誌幾大類。

其中，比較重要是屬二進位日誌 binlog 和重做日誌 redo log 和回滾日誌 undo log。

主要作用：
1. **錯誤日誌（Error Log）**：記錄 MySQL 啟動、執行和停止過程中發生的錯誤資訊，幫助診斷問題。

2. **一般查詢日誌（General Query Log）**：記錄 MySQL 伺服器的啟動關閉資訊，客戶端的連線資訊，以及更新、查詢的 SQL 語句等。

3. **慢查詢日誌（Slow Query Log）**：記錄執行時間超過 long_query_time 值的所有 SQL 語句。這個時間值是可配置的，預設情況下，慢查詢日誌功能是關閉的。

4. **重做日誌（Redo Log）**：記錄對於 InnoDB 表的每個寫入操作，不是 SQL 級別的，而是實體級別的，主要用於崩潰恢復。

5. **二進位日誌（Binary Log，binlog）**：記錄所有修改資料庫狀態的 SQL 語句，以及每個語句的執行時間，如 INSERT、UPDATE、DELETE 等，但不包括 SELECT 和 SHOW 這類的操作。

6. **回滾日誌（Undo Log）**：記錄資料被修改之前的值，用於交易的回滾。

**下面重點說三大日誌：重做日誌 redo log、二進位日誌 binlog、回滾日誌 undo log。**

---

## 重做日誌（Redo Log）

redo log（重做日誌）是 InnoDB 儲存引擎獨有的，讓 MySQL 擁有了崩潰恢復能力。

比如 MySQL 實例掛了或宕機了，重啟時，InnoDB 儲存引擎會使用 redo log 恢復資料，保證資料的持久性與完整性。

MySQL 中資料是以頁為單位，查詢一條記錄，會從硬碟把這條記錄的這一頁資料載入出來，載入出來的資料叫資料頁，會放入到 `Buffer Pool` 中。

後續的查詢都是先從 `Buffer Pool` 中找，沒有命中再去硬碟載入，減少硬碟 IO 開銷，提升效能。

更新表資料的時候，也是如此，發現 `Buffer Pool` 裡存在要更新的資料，就直接在 `Buffer Pool` 裡更新。

然後會把「在某個資料頁上做了什麼修改」記錄到重做日誌快取（`redo log buffer`）裡，接著刷盤到 redo log 檔案裡。

理想情況，事務一提交就會進行刷盤操作，但實際上，刷盤的時機是根據策略來進行的。

> 每條 redo 記錄由「表空間號+資料頁號+偏移量+修改資料長度+具體修改的資料」組成

**工作流程：**

```text
交易修改資料
    ↓
資料先寫入 Buffer Pool（記憶體）
    ↓
同時產生 Redo Log（prepare 狀態）
    ↓
交易提交 → Redo Log 寫入磁碟並標記 commit
    ↓
背景執行緒非同步刷髒頁到磁碟
```

### 刷盤機制

在 InnoDB 儲存引擎中，**redo log buffer**（重做日誌緩衝區）是一塊用於暫存 redo log 的記憶體區域。為了確保事務的持久性和資料的一致性，InnoDB 會在特定時機將這塊緩衝區中的日誌資料刷新到磁碟上的 redo log 檔案中。這些時機可以歸納為以下六種：

1. **事務提交時（最核心）**：當事務提交時，log buffer 裡的 redo log 會被刷新到磁碟（可以透過`innodb_flush_log_at_trx_commit`參數控制，後文會提到）。
2. **redo log buffer 空間不足時**：這是 InnoDB 的一種主動容量管理策略，旨在避免因緩衝區寫滿而導致使用者執行緒阻塞。
    - 當 redo log buffer 的已用空間超過其總容量的**一半 (50%)** 時，後台執行緒會**主動**將這部分日誌刷新到磁碟，為後續的日誌寫入騰出空間，這是一種「未雨綢繆」的優化。
    - 如果因為大事務或 I/O 繁忙導致 buffer 被**完全寫滿**，那麼所有試圖寫入新日誌的使用者執行緒都會被**阻塞**，並強制進行一次同步刷盤，直到有可用空間為止。這種情況會影響資料庫效能，應儘量避免。
3. **觸發檢查點 (Checkpoint) 時**：Checkpoint 是 InnoDB 為了縮短崩潰恢復時間而設計的核心機制。當 Checkpoint 被觸發時，InnoDB 需要將在此檢查點之前的所有髒頁刷寫到磁碟。根據 **Write-Ahead Logging (WAL)** 原則，資料頁寫入磁碟前，其對應的 redo log 必須先落盤。因此，執行 Checkpoint 操作必然會確保相關的 redo log 也已經被刷新到了磁碟。
4. **後台執行緒週期性刷新**：InnoDB 有一個後台的 master thread，它會大約每秒執行一次例行任務，其中就包括將 redo log buffer 中的日誌刷新到磁碟。這個機制是 `innodb_flush_log_at_trx_commit` 設定為 0 或 2 時的主要持久化保障。
5. **正常關閉伺服器**：在 MySQL 伺服器正常關閉的過程中，為了確保所有已提交事務的資料都被完整保存，InnoDB 會執行一次最終的刷盤操作，將 redo log buffer 中剩餘的全部日誌都清空並寫入磁碟檔案。
6. **binlog 切換時**：當開啟 binlog 後，在 MySQL 採用 `innodb_flush_log_at_trx_commit=1` 和 `sync_binlog=1` 的 雙一配置下，為了保證 redo log 和 binlog 之間狀態的一致性（用於崩潰恢復或主從複製），在 binlog 檔案寫滿或者手動執行 flush logs 進行切換時，會觸發 redo log 的刷盤動作。

總之，InnoDB 在多種情況下會刷新重做日誌，以保證資料的持久性和一致性。

我們要注意設定正確的刷盤策略`innodb_flush_log_at_trx_commit` 。根據 MySQL 配置的刷盤策略的不同，MySQL 宕機之後可能會存在輕微的資料遺失問題。

`innodb_flush_log_at_trx_commit` 的值有 3 種，也就是共有 3 種刷盤策略：

- **0**：設定為 0 的時候，表示每次事務提交時不進行刷盤操作。這種方式效能最高，但是也最不安全，因為如果 MySQL 掛了或宕機了，可能會遺失最近 1 秒內的事務。
- **1**：設定為 1 的時候，表示每次事務提交時都將進行刷盤操作。這種方式效能最低，但是也最安全，因為只要事務提交成功，redo log 記錄就一定在磁碟裡，不會有任何資料遺失。
- **2**：設定為 2 的時候，表示每次事務提交時都只把 log buffer 裡的 redo log 內容寫入 page cache（檔案系統快取）。page cache 是專門用來快取檔案的，這裡被快取的檔案就是 redo log 檔案。這種方式的效能和安全性都介於前兩者中間。

刷盤策略`innodb_flush_log_at_trx_commit` 的預設值為 1，設定為 1 的時候才不會遺失任何資料。為了保證事務的持久性，我們必須將其設定為 1。

另外，InnoDB 儲存引擎有一個後台執行緒，每隔`1` 秒，就會把 `redo log buffer` 中的內容寫到檔案系統快取（`page cache`），然後呼叫 `fsync` 刷盤。

也就是說，一個沒有提交事務的 redo log 記錄，也可能會刷盤。

**為什麼呢？**

因為在事務執行過程 redo log 記錄是會寫入`redo log buffer` 中，這些 redo log 記錄會被後台執行緒刷盤。

除了後台執行緒每秒`1`次的輪詢操作，還有一種情況，當 `redo log buffer` 佔用的空間即將達到 `innodb_log_buffer_size` 一半的時候，後台執行緒會主動刷盤。

**innodb_flush_log_at_trx_commit=0**

為`0`時，如果 MySQL 掛了或宕機可能會有`1`秒資料的遺失。

**innodb_flush_log_at_trx_commit=1**

為`1`時， 只要事務提交成功，redo log 記錄就一定在硬碟裡，不會有任何資料遺失。

如果事務執行期間 MySQL 掛了或宕機，這部分日誌丟了，但是事務並沒有提交，所以日誌丟了也不會有損失。

**innodb_flush_log_at_trx_commit=2**

為`2`時， 只要事務提交成功，`redo log buffer`中的內容只寫入檔案系統快取（`page cache`）。

如果僅僅只是 MySQL 掛了不會有任何資料遺失，但是宕機可能會有`1`秒資料的遺失。

總結：
- 0：定期刷盤（效能最好）

- 1：每次提交都刷盤（最安全）

- 2：每次提交寫入 page cache（效能和安全性介於前兩者中間）

---

**為什麼不在修改資料後直接刷盤，而是需要 redo log ？**

資料頁大小是`16KB`，刷盤是隨機寫，刷盤比較耗時，如果就修改了資料頁裡的幾 `Byte` 資料，把完整的資料頁刷盤很浪費效能。

如果是寫 redo log，一行記錄可能就佔幾十 `Byte`，只包含表空間號、資料頁號、磁碟檔案偏移
量、更新值，再加上是順序寫，所以刷盤速度很快。

所以用 redo log 形式記錄修改內容，效能遠遠超過刷資料頁的方式，讓資料庫的併發能力更強。

---

## 二進位日誌（Binary Log）

binlog 是邏輯日誌，記錄內容是語句的原始邏輯，包括原始的 SQL 語句或者行資料變化，例如「將 id=2 這行資料的 age 欄位 +1」，屬於 `MySQL Server` 層，與儲存引擎無關。

### 記錄格式

binlog 日誌有三種格式，可以透過`binlog_format`參數指定。

- **statement**
- **row**
- **mixed**

指定`statement`，記錄的內容是`SQL`語句原文，比如執行一條`update T set update_time=now() where id=1`。

同步資料時，會執行記錄的`SQL`語句，但是有個問題，`update_time=now()`這裡會取得目前系統時間，直接執行會導致與原庫的資料不一致。

為了解決這種問題，我們需要指定為`row`，記錄的內容不再是簡單的`SQL`語句了，還包含操作的具體資料。

`row`格式記錄的內容看不到詳細資訊，要透過`mysqlbinlog`工具解析出來。

`update_time=now()`變成了具體的時間`update_time=1627112756247`，條件後面的 @1、@2、@3 都是該行資料第 1 個~3 個欄位的原始值（**假設這張表只有 3 個欄位**）。

這樣就能保證同步資料的一致性，通常情況下都是指定為`row`，這樣可以為資料庫的恢復與同步帶來更好的可靠性。

但是這種格式，需要更大的容量來記錄，比較佔用空間，恢復與同步時會更消耗 IO 資源，影響執行速度。

所以就有了一種折中的方案，指定為`mixed`，記錄的內容是前兩者的混合。

MySQL 會判斷這條`SQL`語句是否可能引起資料不一致，如果是，就用`row`格式，否則就用`statement`格式。

### 寫入機制

binlog 的寫入時機也非常簡單，事務執行過程中，先把日誌寫到`binlog cache`，事務提交的時候，再把`binlog cache`寫到 binlog 檔案中。

因為一個事務的 binlog 不能被拆開，無論這個事務多大，也要確保一次性寫入，所以系統會給每個執行緒分配一個塊記憶體作為`binlog cache`。

我們可以透過`binlog_cache_size`參數控制單個執行緒 binlog cache 大小，如果儲存內容超過了這個參數，就要暫存到磁碟（`Swap`）。

### 刷盤流程

Binlog 在事務提交階段，由 Server 層統一寫入 binlog cache，並在提交時根據配置刷盤，從而保證事務的持久性和主從複製的一致性。

```text
事務執行 SQL
   ↓
生成 Binlog Event
   ↓
寫入 Binlog Cache（記憶體）
   ↓
事務進入提交階段
   ↓
根據 sync_binlog 決定是否刷盤
   ↓
事務提交完成
```

**寫入 Binlog Cache（記憶體）**

* 每個事務都有一個 **binlog cache**
* SQL 執行過程中不斷產生 binlog event
* 此階段 **不涉及磁碟 IO**

**事務提交時寫 Binlog 檔案**

* 提交階段：

    * 將 binlog cache 內容寫入 **binlog 檔案**

**Binlog 刷盤（fsync）**

由參數 **`sync_binlog`** 控制：

| sync_binlog 值 | 行為            | 風險         |
|---------------|---------------|------------|
| 0             | 由 OS 決定刷盤     | 可能丟 binlog |
| 1             | 每次事務提交都 fsync | 最安全        |
| N             | 每 N 次提交 fsync | 效能與安全折中    |

**只有 binlog 寫成功（並刷盤）後，事務才算提交成功**，這是兩階段提交中的 **第二階段**。

### 兩階段提交（2PC）

MySQL 的兩階段提交是為了保證 **Redo Log（InnoDB）和 Binlog（Server 層）的一致性**，在事務提交時將提交過程拆分為 **prepare 階段** 和 **commit 階段**。

如果沒有 2PC，可能出現：

* 資料寫成功但 binlog 遺失 → 主從不一致
* binlog 寫成功但資料未提交 → 主從「多資料」

**為什麼需要兩階段提交？**

**Redo Log 和 Binlog 屬於不同層**：

| 日誌       | 所屬層            |
|----------|----------------|
| Redo Log | InnoDB 引擎      |
| Binlog   | MySQL Server 層 |

事務提交需要 **跨元件原子性**，必須保證：

* 要麼 **兩者都成功**
* 要麼 **兩者都失敗**

兩階段提交流程：
```text
1. 執行交易 SQL
2. 修改 Buffer Pool
3. 寫 Undo Log（用於回滾 / MVCC）

------ 第一階段（Prepare）------
4. 寫 Redo Log（prepare 狀態）並刷盤

------ 第二階段（Commit）-------
5. 寫 Binlog（並根據 sync_binlog 決定是否刷盤）
6. 寫 Redo Log（commit 狀態）
7. 交易提交完成
```

---

## 回滾日誌 （Undo Log）

`undo log` 是一種用於撤銷回退的日誌。

在事務沒提交之前， MySQL 會先記錄更新前的資料到 undo log 日誌檔案裡面，當事務回滾時或者資料庫崩潰時，可以利用 undo log 來進行回退。

`undo log` 主要有兩個作用：

### 一、回滾操作（實現事務的原子性）

我們在進行資料更新操作的時候，不僅會記錄redo log，還會記錄undo log，如果因為某些原因導致事務回滾，那麼這個時候MySQL就要執行回滾（rollback）操作，利用undo log 將資料恢復到事務開始之前的狀態。

如我們執行下面一條刪除語句：
```sql
delete from user where id = 1;
```

那麼此時 undo log 會記錄一條對應的 insert 語句**反向操作的語句**，以保證在事務回滾時，將資料還原回去。
```sql
insert into user (id, field_1, field_2, ...) values (1, original_value_1, original_value_2, ...);
```

如我們執行一條update語句：
```sql
update user set name = "Li Si" where id = 1;   ---修改之前name=張三
```

此時undo log會記錄一條相反的update語句，如下：
```sql
update user set name = "Zhang San" where id = 1;
```

如果這個修改出現異常，可以使用 undo log 日誌來實現回滾操作，以保證事務的一致性。

### 二、提供 MVCC（多版本並行控制）

在 MySQL 的 InnoDB 儲存引擎中，**多版本並行控制（MVCC）是透過 Undo Log 實現的**。

Undo Log 負責保存資料列在被修改前的歷史版本，從而使不同事務在同一時間點可以看到不同版本的資料。

當事務對一列記錄執行 `UPDATE` 或 `DELETE` 操作時，InnoDB 並不會直接覆蓋舊資料，而是：

1. 將**修改前的列資料**寫入 Undo Log
2. 在目前列記錄中保存：

    * 目前事務的 `trx_id`
    * 指向 Undo Log 的 `roll_pointer`
3. 新舊版本透過 `roll_pointer` 串聯成一條**版本鏈**

這樣，一列記錄在邏輯上就同時存在多個版本。

在執行快照讀（普通 `SELECT`）時：

1. InnoDB 為事務建立一個 **Read View**
2. 當讀取某列記錄時：

    * 如果目前版本對事務可見，直接傳回
    * 如果不可見，則沿著 `roll_pointer` 指向的 Undo Log 版本鏈向前查找
3. 找到**第一個對目前事務可見的歷史版本**並傳回

整個過程不加鎖、不阻塞寫操作，並保證事務隔離性。

### tips：快照讀和當前讀

**快照讀（Snapshot Read）**

讀寫不衝突，每次讀取的是快照資料。

- 隔離級別 Repeatable Read 下（預設隔離級別）：有可能讀取的不是最新的資料。
- Read Committed 隔離級別下：快照讀和當前讀讀取的資料是一樣的，都是最新的。

* 基於 Undo Log + Read View
* 讀取歷史可見版本
* 不加鎖
* 普通 `SELECT` 即快照讀

**當前讀（Current Read）**

每次讀取的都是當前最新的資料，但是讀的時候不允許寫，寫的時候也不允許讀。

* 直接讀取最新版本
* 透過列鎖 / 間隙鎖保證一致性
* `UPDATE`、`DELETE`、`SELECT ... FOR UPDATE` 等

> 當前讀不會使用 Undo Log 回溯歷史版本，而是對最新資料加鎖後讀取。

**Undo Log 生命週期**

* Undo Log 在事務提交後**不會立即刪除**，仍需為其他事務提供歷史版本，在由 InnoDB 的 **Purge 執行緒** 在確認無事務引用後清理。

---
