---
translationOf: /sql/mysql_log/
locale: en
sourceHash: 3b06aca61949c950d376685d98e547b46fbb75d7316e78821e787eb8a589bfc3
engine: deepseek-chat
translatedAt: '2026-12-13'
reviewed: false
title: Detailed Explanation of MySQL Logs
description: >-
  A detailed explanation of the MySQL logging system, including the roles and
  usage of error logs, slow query logs, binlog, redo log, and undo log.
---
## Preface

MySQL logs mainly include several major categories: error logs, general query logs, slow query logs, transaction logs, binary logs, and undo logs.

Among them, the more important ones are the binary log (binlog), the redo log, and the undo log.

Main purposes:
1. **Error Log**: Records error information that occurs during MySQL startup, operation, and shutdown, helping to diagnose problems.

2. **General Query Log**: Records information about MySQL server startup and shutdown, client connection information, and SQL statements for updates, queries, etc.

3. **Slow Query Log**: Records all SQL statements whose execution time exceeds the `long_query_time` value. This time value is configurable; by default, the slow query log feature is disabled.

4. **Redo Log**: Records every write operation to InnoDB tables, not at the SQL level but at the physical level, and is mainly used for crash recovery.

5. **Binary Log (binlog)**: Records all SQL statements that modify the database state, as well as the execution time of each statement, such as INSERT, UPDATE, DELETE, etc., but does not include operations such as SELECT and SHOW.

6. **Undo Log**: Records the values of data before they were modified, and is used for transaction rollback.

**The following focuses on the three major logs: the redo log, the binary log (binlog), and the undo log.**

---

## Redo Log

The redo log is unique to the InnoDB storage engine and gives MySQL the ability to recover from crashes.

For example, if a MySQL instance hangs or crashes, InnoDB will use the redo log to recover data when it restarts, ensuring data durability and integrity.

In MySQL, data is organized in pages. When a record is queried, the page containing that record is loaded from disk; the loaded data is called a data page and is placed into `Buffer Pool`.

Subsequent queries first look in `Buffer Pool`, and only load from disk on a miss, reducing disk I/O overhead and improving performance.

The same applies when updating table data: if the data to be updated is found in `Buffer Pool`, it is updated directly in `Buffer Pool`.

Then "what modification was made on which data page" is recorded in the redo log buffer (`redo log buffer`), and subsequently flushed to the redo log file.

Ideally, a flush would occur as soon as a transaction commits, but in practice the timing of flushing is determined by policy.

> Each redo record consists of "tablespace ID + data page number + offset + length of modified data + the specific modified data"

**Workflow:**

```text
事务修改数据
    ↓
数据先写入 Buffer Pool（内存）
    ↓
同时生成 Redo Log（prepare 状态）
    ↓
事务提交 → Redo Log 写盘并标记 commit
    ↓
后台线程异步刷脏页到磁盘
```

### Flushing Mechanism

In the InnoDB storage engine, the **redo log buffer** is a memory area used to temporarily hold redo log records. To ensure transaction durability and data consistency, InnoDB flushes the log data in this buffer to the redo log file on disk at specific times. These times can be summarized as the following six:

1. **On transaction commit (the most important)**: When a transaction commits, the redo log in the log buffer is flushed to disk (this can be controlled by the `innodb_flush_log_at_trx_commit` parameter, discussed later).
2. **When the redo log buffer runs out of space**: This is InnoDB's proactive capacity management strategy, designed to avoid blocking user threads because the buffer is full.
    - When the used space of the redo log buffer exceeds **half (50%)** of its total capacity, a background thread **proactively** flushes this portion of the log to disk, freeing space for subsequent log writes; this is a "plan ahead" optimization.
    - If the buffer is **completely filled** due to a large transaction or busy I/O, all user threads attempting to write new log records are **blocked** and forced to perform a synchronous flush until space becomes available. This situation hurts database performance and should be avoided as much as possible.
3. **When a checkpoint is triggered**: Checkpoint is a core mechanism designed by InnoDB to shorten crash recovery time. When a checkpoint is triggered, InnoDB needs to flush all dirty pages prior to this checkpoint to disk. According to the **Write-Ahead Logging (WAL)** principle, before a data page is written to disk, its corresponding redo log must first be persisted. Therefore, performing a checkpoint operation necessarily ensures that the relevant redo log has also been flushed to disk.
4. **Periodic flushing by a background thread**: InnoDB has a background master thread that performs routine tasks roughly once per second, including flushing the log in the redo log buffer to disk. This mechanism is the main durability guarantee when `innodb_flush_log_at_trx_commit` is set to 0 or 2.
5. **Normal server shutdown**: During a normal shutdown of the MySQL server, to ensure that all data of committed transactions is fully preserved, InnoDB performs a final flush operation, emptying all remaining log in the redo log buffer and writing it to the disk file.
6. **When binlog switches**: When binlog is enabled, under MySQL's dual-one configuration with `innodb_flush_log_at_trx_commit=1` and `sync_binlog=1`, to ensure consistency between the redo log and binlog states (for crash recovery or primary-replica replication), a redo log flush is triggered when the binlog file is full or when a switch is performed manually via flush logs.

In short, InnoDB flushes the redo log under various circumstances to ensure data durability and consistency.

We must be careful to set the correct flushing policy `innodb_flush_log_at_trx_commit`. Depending on the configured flushing policy, MySQL may experience minor data loss after a crash.

`innodb_flush_log_at_trx_commit` has 3 possible values, i.e., there are 3 flushing policies:

- **0**: When set to 0, no flush operation is performed on each transaction commit. This offers the highest performance but is also the least safe, because if MySQL hangs or crashes, transactions from the last 1 second may be lost.
- **1**: When set to 1, a flush operation is performed on each transaction commit. This offers the lowest performance but is also the safest, because as long as a transaction commits successfully, the redo log record is definitely on disk, with no data loss.
- **2**: When set to 2, on each transaction commit only the redo log content in the log buffer is written to the page cache (file system cache). The page cache is specifically used to cache files; here the cached file is the redo log file. The performance and safety of this approach lie between the previous two.

The default value of the flushing policy `innodb_flush_log_at_trx_commit` is 1; only when set to 1 is no data lost. To ensure transaction durability, we must set it to 1.

In addition, the InnoDB storage engine has a background thread that, every `1` seconds, writes the contents of `redo log buffer` to the file system cache (`page cache`) and then calls `fsync` to flush to disk.

That is, a redo log record from an uncommitted transaction may also be flushed to disk.

**Why?**

Because during transaction execution, redo log records are written to `redo log buffer`, and these redo log records are flushed to disk by the background thread.

In addition to the background thread's polling operation `1` times per second, there is another case: when the space occupied by `redo log buffer` is about to reach half of `innodb_log_buffer_size`, the background thread proactively flushes to disk.

**innodb_flush_log_at_trx_commit=0**

When set to `0`, if MySQL hangs or crashes, up to `1` seconds of data may be lost.

**innodb_flush_log_at_trx_commit=1**

When set to `1`, as long as a transaction commits successfully, the redo log record is definitely on disk, with no data loss.

If MySQL hangs or crashes during transaction execution, that portion of the log is lost, but the transaction was not committed, so losing the log causes no loss.

**innodb_flush_log_at_trx_commit=2**

When set to `2`, as long as a transaction commits successfully, the contents of `redo log buffer` are only written to the file system cache (`page cache`).

If MySQL merely hangs, no data is lost, but a crash may lose up to `1` seconds of data.

Summary:
- 0: Periodic flushing (best performance)

- 1: Flush on every commit (safest)

- 2: Write to page cache on every commit (performance and safety between the previous two)

---

**Why not flush to disk directly after modifying data, but instead use a redo log?**

The data page size is `16KB`, and flushing is a random write, which is relatively slow. If only a few `Byte` of data in a data page are modified, flushing the entire data page wastes performance.

With a redo log, a record may take only a few dozen `Byte` and contains only the tablespace ID, data page number, disk file offset, and updated value; moreover, it is a sequential write, so flushing is very fast.

Therefore, recording modifications in redo log form far outperforms flushing data pages, making the database more concurrent.

---

## Binary Log

The binlog is a logical log. Its recorded content is the original logic of statements, including the original SQL statements or row data changes, for example, "increment the age field of the row with id=2 by 1". It belongs to the `MySQL Server` layer and is independent of the storage engine.

### Record Formats

The binlog has three formats, which can be specified via the `binlog_format` parameter.

- **statement**
- **row**
- **mixed**

When `statement` is specified, the recorded content is the original text of the `SQL` statement, for example, executing a `update T set update_time=now() where id=1`.

When synchronizing data, the recorded `SQL` statement is executed, but there is a problem: `update_time=now()` here obtains the current system time, and executing it directly will cause the data to be inconsistent with the source database.

To solve this problem, we need to specify `row`. The recorded content is no longer a simple `SQL` statement, but also includes the specific data of the operation.

The content recorded in the `row` format does not show detailed information; it must be parsed out with the `mysqlbinlog` tool.

`update_time=now()` becomes a specific time `update_time=1627112756247`, and @1, @2, @3 after the condition are the original values of the 1st to 3rd fields of that row of data (**assuming this table has only 3 fields**).

This ensures the consistency of synchronized data. Usually, `row` is specified, which brings better reliability to database recovery and synchronization.

However, this format requires more capacity to record, takes up more space, and consumes more IO resources during recovery and synchronization, affecting execution speed.

So there is a compromise: specify `mixed`, and the recorded content is a mix of the previous two.

MySQL will determine whether this `SQL` statement may cause data inconsistency. If so, it uses the `row` format; otherwise, it uses the `statement` format.

### Write Mechanism

The write timing of the binlog is also very simple. During transaction execution, the log is first written to `binlog cache`, and when the transaction commits, the `binlog cache` is written to the binlog file.

Because the binlog of a transaction cannot be split, no matter how large the transaction is, it must be ensured that it is written all at once, so the system allocates a block of memory to each thread as the `binlog cache`.

We can control the size of a single thread's binlog cache via the `binlog_cache_size` parameter. If the stored content exceeds this parameter, it must be temporarily stored on disk (`Swap`).

### Flush Process

During the transaction commit phase, the Binlog is uniformly written to the binlog cache by the Server layer, and is flushed to disk at commit according to the configuration, thereby ensuring transaction durability and consistency of primary-replica replication.

```text
事务执行 SQL
   ↓
生成 Binlog Event
   ↓
写入 Binlog Cache（内存）
   ↓
事务进入提交阶段
   ↓
根据 sync_binlog 决定是否刷盘
   ↓
事务提交完成
```

**Write to Binlog Cache (memory)**

* Each transaction has a **binlog cache**
* binlog events are continuously generated during SQL execution
* This phase **does not involve disk IO**

**Write to the Binlog file at transaction commit**

* Commit phase:

    * Write the contents of the binlog cache to the **binlog file**

**Binlog flush (fsync)**

Controlled by the parameter **`sync_binlog`**:

| sync_binlog value | Behavior            | Risk         |
|---------------|---------------|------------|
| 0             | Flushing is decided by the OS     | binlog may be lost |
| 1             | fsync on every transaction commit | Safest        |
| N             | fsync every N commits | Trade-off between performance and safety    |

**Only after the binlog is written successfully (and flushed to disk) is the transaction considered successfully committed**. This is the **second phase** of two-phase commit.

### Two-Phase Commit (2PC)

MySQL's two-phase commit is intended to ensure **consistency between the Redo Log (InnoDB) and the Binlog (Server layer)**. At transaction commit, it splits the commit process into a **prepare phase** and a **commit phase**.

Without 2PC, the following may occur:

* Data is written successfully but the binlog is lost → primary-replica inconsistency
* The binlog is written successfully but the data is not committed → primary-replica "extra data"

**Why is two-phase commit needed?**

**The Redo Log and the Binlog belong to different layers**:

| Log       | Layer            |
|----------|----------------|
| Redo Log | InnoDB engine      |
| Binlog   | MySQL Server layer |

Transaction commit requires **cross-component atomicity**, and it must be ensured that:

* Either **both succeed**
* Or **both fail**

Two-phase commit process:
```text
1. 执行事务 SQL
2. 修改 Buffer Pool
3. 写 Undo Log（用于回滚 / MVCC）

------ 第一阶段（Prepare）------
4. 写 Redo Log（prepare 状态）并刷盘

------ 第二阶段（Commit）-------
5. 写 Binlog（并根据 sync_binlog 决定是否刷盘）
6. 写 Redo Log（commit 状态）
7. 事务提交完成
```

---

## Undo Log

`undo log` is a log used for rollback and undo.

Before a transaction is committed, MySQL first records the data before the update into the undo log file. When the transaction rolls back or the database crashes, the undo log can be used to roll back.

`undo log` has two main purposes:

### 1. Rollback operations (implementing transaction atomicity)

When we perform a data update operation, we not only record the redo log but also the undo log. If the transaction rolls back for some reason, MySQL must perform a rollback operation at this point, using the undo log to restore the data to the state it was in before the transaction began.

For example, if we execute the following delete statement:
```sql
delete from user where id = 1;
```

Then the undo log will record a corresponding insert statement — **a statement that performs the reverse operation** — to ensure that the data is restored when the transaction rolls back.
```sql
insert into user (id, 字段1, 字段2, ...) values (1, 原始值1, 原始值2, ...);
```

For example, if we execute an update statement:
```sql
update user set name = "李四" where id = 1;   ---修改之前name=张三
```

At this point, the undo log will record a reverse update statement, as follows:
```sql
update user set name = "张三" where id = 1;
```

If an exception occurs during this modification, the undo log can be used to perform a rollback operation to ensure transaction consistency.

### 2. Providing MVCC (Multi-Version Concurrency Control)

In MySQL's InnoDB storage engine, **Multi-Version Concurrency Control (MVCC) is implemented through the Undo Log**.

The Undo Log is responsible for saving the historical versions of data rows before they were modified, so that different transactions can see different versions of the data at the same point in time.

When a transaction executes an `UPDATE` or `DELETE` operation on a row record, InnoDB does not directly overwrite the old data; instead, it:

1. Writes the **row data before modification** into the Undo Log
2. Saves in the current row record:

    * The `trx_id` of the current transaction
    * The `roll_pointer` pointing to the Undo Log
3. Links the new and old versions into a **version chain** through `roll_pointer`

In this way, a row record logically has multiple versions at the same time.

When performing a snapshot read (a normal `SELECT`):

1. InnoDB creates a **Read View** for the transaction
2. When reading a row record:

    * If the current version is visible to the transaction, return it directly
    * If it is not visible, search backward along the Undo Log version chain pointed to by `roll_pointer`
3. Find **the first historical version visible to the current transaction** and return it

The entire process does not lock, does not block write operations, and guarantees transaction isolation.

### Tips: Snapshot Read and Current Read

**Snapshot Read**

Reads and writes do not conflict; each read reads snapshot data.

- Under the Repeatable Read isolation level (the default isolation level): it is possible that the data read is not the latest data.
- Under the Read Committed isolation level: the data read by snapshot reads and current reads is the same, both being the latest.

* Based on Undo Log + Read View
* Reads historically visible versions
* No locking
* A normal `SELECT` is a snapshot read

**Current Read**

Each read reads the current latest data, but writing is not allowed during a read, and reading is not allowed during a write.

* Directly reads the latest version
* Ensures consistency through row locks / gap locks
* `UPDATE`, `DELETE`, `SELECT ... FOR UPDATE`, etc.

> Current reads do not use the Undo Log to trace back historical versions; instead, they lock the latest data and then read it.

**Undo Log Lifecycle**

* After a transaction is committed, the Undo Log is **not deleted immediately**; it still needs to provide historical versions for other transactions, and is cleaned up by InnoDB's **Purge thread** after confirming that no transaction references it.

---
