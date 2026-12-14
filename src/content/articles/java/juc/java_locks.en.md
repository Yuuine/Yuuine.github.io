---
translationOf: /juc/java_locks/
locale: en
sourceHash: 0ad0793ed0c1087c89ffd86af861f25a46c1021deb3e25cfd087d78a138a65a0
engine: deepseek-chat
translatedAt: '2026-12-14'
reviewed: false
codeMode: all
title: Java Locks
description: >-
  A comprehensive introduction to lock mechanisms in Java, from synchronized to
  ReentrantLock, and further to read-write locks and condition variables.
---
## Preface

In multithreaded and concurrent scenarios, how can data safety and consistency be ensured? The locking mechanism is precisely one of the key technologies for solving this problem.

Java provides multiple lock implementations, from the most basic `synchronized` keyword to more advanced explicit locks (such as `ReentrantLock`), and further to various read-write locks, condition variables, etc., forming a complete concurrency control system.

The following text classifies locks from different perspectives and introduces the lock implementations in Java.

## Lock Classification

### Classification by Blocking vs. Non-Blocking

**Pessimistic Lock**

The core idea is: assume the worst case will definitely happen, i.e., concurrent access is bound to conflict, so a lock must be acquired before accessing shared resources to ensure exclusivity.

In Java, **all blocking-based mutual exclusion locks are essentially pessimistic locks**, because the lock is acquired before the operation, preventing other threads from entering the critical section.

Examples:
> `synchronized`
> `ReentrantLock`
> Database row locks, table locks

`synchronized` and `ReentrantLock` will be explained in detail below.

**Optimistic Lock**

The core idea is: assume the worst case will not happen, i.e., concurrent modifications are unlikely to conflict, so no lock is acquired; instead, when committing an update, it checks whether the data has been modified by others. If it has been modified, it fails and retries or reports an error.

In Java, optimistic locks are implemented based on version comparison or CAS, and conflicts are resolved through a retry mechanism.

The Java concurrency package makes extensive use of CAS to implement lock-free concurrency:
| Class | Description |
|----|------|
| `AtomicInteger` | Based on `Unsafe.compareAndSwapInt()` |
| `AtomicReference` | CAS supporting object references |
| `ConcurrentHashMap` | Uses CAS + synchronized in put operations (locking a single Node/bucket) |
| `StampedLock` (optimistic read) | Supports tryOptimisticRead() |



Comparison:
| Dimension    | Optimistic Lock                     | Pessimistic Lock            |
|-------|-------------------------|----------------|
| Concurrency model  | Lock-free, non-blocking                  | Locking, blocking          |
| Applicable scenarios  | Read-heavy, few conflicts (e.g., likes, views)        | Write-heavy, strong consistency (e.g., payments, inventory) |
| Performance    | High throughput (no context switching)             | Performance drops sharply under high contention       |
| Failure handling  | Requires a retry mechanism (e.g., for loop + sleep) | Blocks and waits, no explicit failure     |
| Implementation complexity | Must handle retries and the ABA problem            | Simple logic, but must prevent deadlocks     |
| Cross-JVM | Difficult (requires DB or Redis support)      | Can be implemented via distributed locks      |

---

### Classification by Lock Implementation

**Built-in Lock (JVM Level)**

For example, the `synchronized` lock is implemented by the JVM, which automatically controls lock acquisition and release.

**Explicit Lock (JUC Level)**

Implemented based on the `Lock` interface, such as `ReentrantLock` , requiring manual lock acquisition and release.

---

### Classification by Reentrancy

**Reentrant Lock**

A reentrant lock means that the same thread can acquire the same lock multiple times without causing a deadlock. Each time the lock is acquired, the lock's "hold counter" is incremented by 1; each time it is released, the counter is decremented by 1; the lock is truly released only when the counter reaches zero.

Reentrant locks support recursive calls, as well as inheritance and composition. Locks in Java are basically all reentrant locks.

**Non-Reentrant Lock**

A non-reentrant lock means that the same thread can acquire a lock only once at a time; acquiring it again will block.

Non-reentrant locks are basically not used in Java; just be aware of them.

---

### Classification by Read/Write Dimension

**Mutual Exclusion Lock**

Only one thread is allowed to access shared resources at any given time, regardless of whether the thread is "reading" or "writing". Also called an Exclusive Lock or Write Lock.

Characteristics:
> Strong consistency guarantee: fully serialized access.
> Simple and reliable: clear logic, less error-prone.
> Performance bottleneck: even if multiple threads are only "reading", they must queue up.

**Read-Write Lock**

Read-write locks are further divided into **read locks (shared locks)** and **write locks (exclusive locks)**. Multiple threads can acquire read locks simultaneously (concurrent reads), but only one thread can acquire a write lock at any given time (while writing, other threads are prohibited from reading or writing).

Simply put, reads and writes are mutually exclusive, writes and writes are mutually exclusive, and reads and reads are not mutually exclusive.

In Java, `ReentrantReadWriteLock` is a read-write lock (provided by JUC).
> `readLock()` returns the read lock `ReadLock`
> `writeLock()` returns the write lock `WriteLock`

Both are implemented based on AQS, and internally use a single `int` where the upper 16 bits store the read lock count and the lower 16 bits store the write lock count.

tips: Java allows lock downgrading from a **write lock** to a **read lock**, which is used to ensure data visibility.

Example:
```java
writeLock.lock();
try {
    data = fetchDataFromDB(); // update data
    
    // downgrade: acquire the read lock first, then release the write lock
    readLock.lock();
} finally {
    writeLock.unlock(); // release the write lock, but the read lock is still held
}

try {
    // at this point other threads can read concurrently, but cannot write
    useData(data);
} finally {
    readLock.unlock();
}
```

---

### Classification by Fairness

**Fair Lock**

The core idea is the "first come, first served" principle:

When the lock is released, the thread that has been waiting the longest gets priority to acquire the lock.

**Non-Fair Lock**

The core idea is the "queue-jumping priority" principle:

When the lock is released, a newly arriving thread can directly attempt to seize the lock without having to queue. Only if the seizure fails does it join the tail of the waiting queue.

Taking `ReentrantLock` as an example, by default it is a **non-fair lock**, and a fair lock can be specified through the constructor.

```Java
// Non-fair lock (default)
ReentrantLock nonFairLock = new ReentrantLock(); 

// Fair lock
ReentrantLock fairLock = new ReentrantLock(true);
```

> The `synchronized` lock is always non-fair.

---

### Classification by Lock State (from the Perspective of JVM Optimization)

> Lock-free
> Biased lock
> Lightweight lock
> Heavyweight lock

---

## Spin Locks and Adaptive Spin Locks

Blocking or waking up a Java thread requires the operating system to switch CPU state to accomplish this, and this state transition consumes processor time. If the content in a synchronized block is too simple, the time consumed by the state transition may be longer than the time spent executing the user code.

In many scenarios, the lock on a synchronized resource is held for only a very short time. Switching threads for such a short period—the time spent suspending and resuming threads—may cost the system more than it gains. If the physical machine has multiple processors and can let two or more threads execute in parallel at the same time, we can let the thread that requests the lock later not give up its CPU execution time, and see whether the thread holding the lock will release it soon.

To make the current thread "wait a moment," we need to let the current thread spin. If, after the spin completes, the thread that previously locked the synchronized resource has already released the lock, then the current thread can directly acquire the synchronized resource without blocking, thereby avoiding the overhead of thread switching. This is a spin lock.

A spin lock itself has drawbacks; it cannot replace blocking. Although spin waiting avoids the overhead of thread switching, it occupies processor time. If the lock is held for only a very short time, spin waiting works very well. Conversely, if the lock is held for a long time, the spinning thread will only waste processor resources in vain. Therefore, the spin waiting time must have a certain limit. If the spin exceeds the specified number of times (the default is 10, which can be changed using `-XX:PreBlockSpin`) without successfully acquiring the lock, the thread should be suspended. Note that JDK 6+ introduced adaptive spin locks, where the number of spins is no longer fixed but dynamically adjusted by the JVM based on the previous spin result.

The implementation principle of spin locks is likewise CAS. The `do-while` loop in the source code of `AtomicInteger` that calls `unsafe` to perform an increment operation is a spin operation: if modifying the value fails, it spins through the loop until the modification succeeds.

Spin locks were introduced in JDK 1.4.2 and are enabled using `-XX:+UseSpinning`. In JDK 6 they became enabled by default, and adaptive spin locks (adaptive spinning) were introduced.

Adaptive means that the spin time (number of spins) is no longer fixed, but is determined by the previous spin time on the same lock and the state of the lock's owner. If, on the same lock object, a spin has just successfully acquired the lock and the thread holding the lock is running, then the virtual machine will consider it very likely that this spin will succeed again, and it will therefore allow the spin to wait for a longer time. If, for a certain lock, spins have rarely succeeded in acquiring it, then in future attempts to acquire this lock the spin process may be omitted and the thread blocked directly, avoiding wasting processor resources.
