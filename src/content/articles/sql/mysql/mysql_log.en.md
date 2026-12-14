---
translationOf: /sql/mysql_log/
locale: en
sourceHash: 3b06aca61949c950d376685d98e547b46fbb75d7316e78821e787eb8a589bfc3
engine: deepseek-chat
translatedAt: '2026-12-14'
reviewed: false
codeMode: all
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

3. **Slow Query Log**: Records all SQL statements whose execution time exceeds the long_query_time value. This time value is configurable; by default, the slow query log feature is disabled.

4. **Redo Log**: Records every write operation to InnoDB tables, not at the SQL level but at the physical level, and is mainly used for crash recovery.

5. **Binary Log (binlog)**: Records all SQL statements that modify the database state, as well as the execution time of each statement, such as INSERT, UPDATE, DELETE, etc., but does not include operations such as SELECT and SHOW.

6. **Undo Log**: Records the values before data was modified, and is used for transaction rollback.

**The following focuses on the three major logs: the redo log, the binary log (binlog), and the undo log.**

---

## Redo Log

The redo log is unique to the InnoDB storage engine and gives MySQL crash recovery capability.

For example, if a MySQL instance hangs or crashes, upon restart the InnoDB storage engine will use the redo log to recover data, ensuring data durability and integrity.

In MySQL, data is stored in units of pages. When querying a record, the page containing that record is loaded from disk; the loaded data is called a data page and is placed into `Buffer Pool`.

Subsequent queries first look in `Buffer Pool`; if there is no hit, they load from disk, reducing disk IO overhead and improving performance.

The same applies when updating table data: if the data to be updated is found in `Buffer Pool`, it is updated directly in `Buffer Pool`.

Then "what modification was made on which data page" is recorded in the redo log buffer (`redo log buffer`), and then flushed to the redo log file.

Ideally, a flush operation occurs as soon as a transaction commits, but in practice, the timing of flushing is determined by the strategy.

> Each redo record consists of "tablespace number + data page number + offset + length of modified data + the specific modified data"

**Workflow:**

```text
Transaction modifies data
    ↓
Data is first written to the Buffer Pool (memory)
    ↓
At the same time, a Redo Log is generated (prepare state)
    ↓
Transaction commits → Redo Log is written to disk and marked commit
    ↓
Background threads asynchronously flush dirty pages to disk
```

### Flushing Mechanism

In the InnoDB storage engine, the **redo log buffer** is a memory area used to temporarily hold redo logs. To ensure transaction durability and data consistency, InnoDB flushes the log data in this buffer to the redo log file on disk at specific times. These times can be summarized into the following six:

1. **When a transaction commits (the most core)**: When a transaction commits, the redo log in the log buffer is flushed to disk (this can be controlled by the `innodb_flush_log_at_trx_commit` parameter, mentioned later).
2. **When redo log buffer space is insufficient**: This is an active capacity management strategy of InnoDB, aimed at avoiding blocking user threads because the buffer is full.
    - When the used space of the redo log buffer exceeds **half (50%)** of its total capacity, a background thread will **actively** flush this part of the log to disk, freeing up space for subsequent log writes. This is a "plan ahead" optimization.
    - If the buffer is **completely filled** due to large transactions or busy I/O, then all user threads attempting to write new logs will be **blocked**, and a synchronous flush will be forced until space becomes available. This situation affects database performance and should be avoided as much as possible.
3. **When a checkpoint is triggered**: Checkpoint is a core mechanism designed by InnoDB to shorten crash recovery time. When a checkpoint is triggered, InnoDB needs to flush all dirty pages before this checkpoint to disk. According to the **Write-Ahead Logging (WAL)** principle, before a data page is written to disk, its corresponding redo log must first be persisted. Therefore, performing a checkpoint operation necessarily ensures that the relevant redo log has also been flushed to disk.
4. **Periodic flushing by a background thread**: InnoDB has a background master thread that executes routine tasks about once per second, including flushing the logs in the redo log buffer to disk. This mechanism is the main durability guarantee when `innodb_flush_log_at_trx_commit` is set to 0 or 2.
5. **Normal server shutdown**: During a normal shutdown of the MySQL server, to ensure that the data of all committed transactions is fully saved, InnoDB performs a final flush operation, clearing all remaining logs in the redo log buffer and writing them to the disk file.
6. **When binlog switches**: After binlog is enabled, under MySQL's dual-one configuration using `innodb_flush_log_at_trx_commit=1` and `sync_binlog=1`, to ensure consistency between the states of the redo log and binlog (used for crash recovery or primary-replica replication), when the binlog file is full or when flush logs is manually executed to switch, the redo log flushing action is triggered.

In short, InnoDB flushes the redo log under various circumstances to ensure data durability and consistency.

We need to pay attention to setting the correct flushing strategy `innodb_flush_log_at_trx_commit`. Depending on the flushing strategy configured in MySQL, there may be slight data loss issues after MySQL crashes.

`innodb_flush_log_at_trx_commit` has 3 values, that is, there are 3 flushing strategies in total:

- **0**: When set to 0, it means no flush operation is performed on each transaction commit. This method has the highest performance but is also the least safe, because if MySQL hangs or crashes, transactions within the last 1 second may be lost.
- **1**: When set to 1, it means a flush operation is performed on each transaction commit. This method has the lowest performance but is also the safest, because as long as the transaction commits successfully, the redo log record is definitely on disk, and there will be no data loss.
- **2**: When set to 2, it means that on each transaction commit, only the redo log content in the log buffer is written to the page cache (file system cache). The page cache is specifically used to cache files, and the file cached here is the redo log file. The performance and safety of this method are between the previous two.

The default value of the flushing strategy `innodb_flush_log_at_trx_commit` is 1; only when set to 1 will no data be lost. To ensure transaction durability, we must set it to 1.

In addition, the InnoDB storage engine has a background thread that, every `1` seconds, writes the contents of `redo log buffer` to the file system cache (`page cache`), and then calls `fsync` to flush to disk.

In other words, a redo log record of an uncommitted transaction may also be flushed to disk.

**Why?**

Because during transaction execution, redo log records are written to `redo log buffer`, and these redo log records will be flushed by the background thread.

In addition to the background thread's polling operation `1` times per second, there is another situation: when the space occupied by `redo log buffer` is about to reach half of `innodb_log_buffer_size`, the background thread will actively flush.

**innodb_flush_log_at_trx_commit=0**

When set to `0`, if MySQL hangs or crashes, there may be a loss of `1` seconds of data.

**innodb_flush_log_at_trx_commit=1**

When set to `1`, as long as the transaction commits successfully, the redo log record is definitely on disk, and there will be no data loss.

If MySQL hangs or crashes during transaction execution, this part of the log is lost, but the transaction was not committed, so losing the log causes no loss.

**innodb_flush_log_at_trx_commit=2**

When set to `2`, as long as the transaction commits successfully, the contents of `redo log buffer` are only written to the file system cache (`page cache`).

If MySQL merely hangs, there will be no data loss, but a crash may cause a loss of `1` seconds of data.

Summary:
- 0: Periodic flushing (best performance)

- 1: Flush on every commit (safest)

- 2: Write to page cache on every commit (performance and safety between the previous two)

---

**Why not flush directly after modifying data, but instead need a redo log?**

The data page size is `16KB`, and flushing is a random write, which is relatively time-consuming. If only a few `Byte` of data in a data page are modified, flushing the complete data page wastes performance.

If writing a redo log, a record may occupy only a few dozen `Byte`, containing only the tablespace number, data page number, disk file offset, and updated value, and moreover it is a sequential write, so the flushing speed is very fast.

Therefore, using the redo log form to record modification content far exceeds the performance of flushing data pages, making the database more capable of concurrency.

---

## Binary Log

The binlog is a logical log. Its recorded content is the original logic of statements, including the original SQL statements or row data changes, for example, "increment the age field of the row with id=2 by 1". It belongs to the `MySQL Server` layer and is independent of the storage engine.

### Record Formats

The binlog has three formats, which can be specified via the `binlog_format` parameter.

- **statement**
- **row**
- **mixed**

When `statement` is specified, the recorded content is the original text of the `SQL` statement, for example, executing a `update T set update_time=now() where id=1`.

When synchronizing data, the recorded `SQL` statement is executed, but there is a problem: `update_time=now()` here obtains the current system time, and executing it directly will cause the data to be inconsistent with that of the source database.

To solve this problem, we need to specify `row`. The recorded content is no longer a simple `SQL` statement, but also includes the specific data of the operation.

The content recorded in the `row` format does not show detailed information; it must be parsed out with the `mysqlbinlog` tool.

`update_time=now()` becomes a specific time `update_time=1627112756247`, and @1, @2, @3 after the condition are the original values of the 1st to 3rd fields of that row of data (**assuming this table has only 3 fields**).

This ensures the consistency of synchronized data. Usually, `row` is specified, which can bring better reliability to database recovery and synchronization.

However, this format requires more capacity for recording, takes up more space, and consumes more IO resources during recovery and synchronization, affecting execution speed.

Therefore, there is a compromise: specifying `mixed`, where the recorded content is a mix of the previous two.

MySQL will determine whether this `SQL` statement may cause data inconsistency. If so, it uses the `row` format; otherwise, it uses the `statement` format.

### Write Mechanism

The timing of binlog writes is also very simple. During transaction execution, the log is first written to `binlog cache`, and when the transaction commits, the `binlog cache` is written to the binlog file.

Because the binlog of a transaction cannot be split, no matter how large the transaction is, it must be ensured that it is written all at once, so the system allocates a block of memory to each thread as `binlog cache`.

We can control the size of a single thread's binlog cache via the `binlog_cache_size` parameter. If the stored content exceeds this parameter, it must be temporarily stored on disk (`Swap`).

### Flush Process

During the transaction commit phase, Binlog is uniformly written to the binlog cache by the Server layer, and flushed to disk according to the configuration at commit time, thereby ensuring transaction durability and consistency of primary-replica replication.

```text
Transaction executes SQL
   ↓
Generate Binlog Event
   ↓
Write to Binlog Cache (memory)
   ↓
Transaction enters commit phase
   ↓
Decide whether to flush to disk based on sync_binlog
   ↓
Transaction commit completed
```

**Write to Binlog Cache (memory)**

* Each transaction has a **binlog cache**
* binlog events are continuously generated during SQL execution
* This phase **does not involve disk IO**

**Write to Binlog File at Transaction Commit**

* Commit phase:

    * Write the contents of the binlog cache to the **binlog file**

**Binlog Flush (fsync)**

Controlled by the parameter **`sync_binlog`**:

| sync_binlog value | Behavior            | Risk         |
|---------------|---------------|------------|
| 0             | Flushing decided by OS     | May lose binlog |
| 1             | fsync on every transaction commit | Safest        |
| N             | fsync every N commits | Trade-off between performance and safety    |

**Only after the binlog is successfully written (and flushed) is the transaction considered successfully committed**. This is the **second phase** of two-phase commit.

### Two-Phase Commit (2PC)

MySQL's two-phase commit is intended to ensure **consistency between Redo Log (InnoDB) and Binlog (Server layer)**. At transaction commit, the commit process is split into a **prepare phase** and a **commit phase**.

Without 2PC, the following may occur:

* Data written successfully but binlog lost → primary-replica inconsistency
* Binlog written successfully but data not committed → primary-replica "extra data"

**Why is two-phase commit needed?**

**Redo Log and Binlog belong to different layers**:

| Log       | Layer            |
|----------|----------------|
| Redo Log | InnoDB engine      |
| Binlog   | MySQL Server layer |

Transaction commit requires **cross-component atomicity**, and it must be ensured that:

* Either **both succeed**
* Or **both fail**

Two-phase commit process:
```text
1. Execute transaction SQL
2. Modify Buffer Pool
3. Write Undo Log (for rollback / MVCC)

------ Phase 1 (Prepare) ------
4. Write Redo Log (prepare state) and flush to disk

------ Phase 2 (Commit) -------
5. Write Binlog (and decide whether to flush to disk based on sync_binlog)
6. Write Redo Log (commit state)
7. Transaction commit complete
```

---

## Undo Log

`undo log` is a log used for undoing and rolling back.

Before a transaction is committed, MySQL first records the data before the update into the undo log file. When the transaction rolls back or the database crashes, the undo log can be used to roll back.

`undo log` has two main purposes:

### 1. Rollback operations (implementing transaction atomicity)

When we perform a data update operation, we not only record the redo log but also the undo log. If the transaction rolls back for some reason, MySQL must execute a rollback operation at this point, using the undo log to restore the data to the state before the transaction began.

For example, if we execute the following delete statement:
```sql
delete from user where id = 1;
```

Then the undo log will record a corresponding insert statement — **a statement that performs the reverse operation** — to ensure that the data is restored when the transaction rolls back.
```sql
insert into user (id, field1, field2, ...) values (1, original_value1, original_value2, ...);
```

For example, if we execute an update statement:
```sql
update user set name = "Li Si" where id = 1;   ---before update name=Zhang San
```

At this point, the undo log will record a reverse update statement, as follows:
```sql
update user set name = "Zhang San" where id = 1;
```

If an exception occurs during this modification, the undo log can be used to implement a rollback operation to ensure transaction consistency.

### 2. Providing MVCC (Multi-Version Concurrency Control)

In MySQL's InnoDB storage engine, **Multi-Version Concurrency Control (MVCC) is implemented through the Undo Log**.

The Undo Log is responsible for saving the historical versions of data rows before they were modified, so that different transactions can see different versions of the data at the same point in time.

When a transaction executes an `UPDATE` or `DELETE` operation on a row record, InnoDB does not directly overwrite the old data. Instead, it:

1. Writes the **row data before modification** into the Undo Log
2. Saves in the current row record:

    * The `trx_id` of the current transaction
    * The `roll_pointer` pointing to the Undo Log
3. Links the new and old versions into a **version chain** through `roll_pointer`

In this way, a row record logically has multiple versions at the same time.

When executing a snapshot read (a normal `SELECT`):

1. InnoDB creates a **Read View** for the transaction
2. When reading a row record:

    * If the current version is visible to the transaction, return it directly
    * If it is not visible, search forward along the Undo Log version chain pointed to by `roll_pointer`
3. Find **the first historical version visible to the current transaction** and return it

The entire process does not lock and does not block write operations, and it guarantees transaction isolation.

### tips: Snapshot Read and Current Read

**Snapshot Read**

Reads and writes do not conflict; each read reads snapshot data.

- Under the Repeatable Read isolation level (the default isolation level): it is possible that the data read is not the latest data.
- Under the Read Committed isolation level: the data read by snapshot reads and current reads is the same, both being the latest.

* Based on Undo Log + Read View
* Reads historically visible versions
* No locking
* A normal `SELECT` is a snapshot read

**Current Read**

Each read reads the current latest data, but writing is not allowed while reading, and reading is not allowed while writing.

* Directly reads the latest version
* Ensures consistency through row locks / gap locks
* `UPDATE`, `DELETE`, `SELECT ... FOR UPDATE`, etc.

> Current reads do not use the Undo Log to trace back historical versions; instead, they lock the latest data and then read it.

**Undo Log Lifecycle**

* After a transaction is committed, the Undo Log **is not deleted immediately**; it still needs to provide historical versions for other transactions, and is cleaned up by InnoDB's **Purge thread** after confirming that no transaction references it.

---
