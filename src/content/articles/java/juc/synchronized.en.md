---
translationOf: /juc/synchronized/
locale: en
sourceHash: baa0aebf4f4148b4b9ce21062bc67e7032aa991535c2afedf5637e5fef2af844
engine: deepseek-chat
translatedAt: '2026-12-13'
reviewed: false
title: Detailed Explanation of synchronized
description: >-
  An in-depth analysis of the three application approaches, underlying
  principles, and lock escalation mechanisms of the Java synchronized keyword.
---
## Introduction

synchronized is the most commonly used lock in Java, and it is mainly applied in three ways:

> Synchronized methods, which lock the current object (this); the lock on the current object must be acquired before entering the synchronized code;
> Synchronized static methods, which lock the current class (the Class object is locked); the lock on the current class must be acquired before entering the synchronized code;
> Synchronized code blocks, which specify the object to lock and lock the given object; the lock on the given object must be acquired before entering the synchronized code block.

```java
// 关键字在实例方法上，锁为当前实例
public synchronized void instanceLock() {
    
}

// 关键字在静态方法上，锁为当前Class对象
public static synchronized void classLock() {
    
}

// 关键字在代码块上，锁为括号里面的对象
public void blockLock() {
    Object o = new Object();
    synchronized (o) {
        
    }
}
```

---

## The Four States of Locks

### Introduction

The lock escalation mechanism of `synchronized` is a core optimization strategy designed by the JVM to improve concurrency performance. By dynamically adjusting the synchronization approach, it achieves near-zero overhead under the "no contention" assumption, paying the cost of heavyweight synchronization only when necessary.

Before JDK 1.6, all locks were "heavyweight" locks, because they used the operating system's mutex. When one thread held the lock, other threads attempting to enter the `synchronized` block would be blocked until the lock was released. This involved thread context switching and switching between user mode and kernel mode, so efficiency was low.

To reduce the performance overhead of acquiring and releasing locks, JDK 1.6 introduced the concepts of "biased locking" and "lightweight locking", a major upgrade to `synchronized`.

In JDK 1.6 and later, an object has four lock states, ordered from lowest to highest level as follows:

1. Unlocked state
2. Biased lock state
3. Lightweight lock state
4. Heavyweight lock state

In general, locks can only be upgraded, not downgraded.

Comparison of different lock states:

| State   | Trigger Condition         | Core Mechanism                        | Performance   |
|------|--------------|-----------------------------|------|
| Unlocked   | Initial state         | Mark Word stores hashCode        | Best   |
| Biased lock  | First entry by a single thread      | Mark Word stores threadId; subsequent entries pass directly | Extremely low overhead |
| Lightweight lock | Multiple threads accessing alternately (no concurrency) | CAS + Lock Record (on the stack)       | Low overhead  |
| Heavyweight lock | Real contention among multiple threads      | OS Mutex + Monitor          | High overhead  |

> Since JDK 15, biased locking is no longer recommended.

Below, the characteristics of each lock state are described in detail first, followed by the lock escalation mechanism.

---

### Unlocked

The unlocked state is the initial state. No lock is placed on the resource, and any thread can attempt to operate on the resource.

---

### Biased Lock

**Biased locking** is an optimization strategy of the HotSpot virtual machine for synchronized code in **no-contention or minimal-contention** scenarios. It is the earliest and most lightweight optimization technique.

Its core idea is:
> If a thread acquires a lock, then for a period afterward, if that thread requests the same lock again, no synchronization operation (such as CAS or mutual exclusion) is needed; it is simply considered to already hold the lock.

In other words: **a biased lock is "biased" toward the first thread that acquires it**. As long as no other thread contends for it, that thread never needs to synchronize again.

Example:
```java
public class BiasedLockDemo {
    private final Object lock = new Object();

    public void doSomething() {
        synchronized (lock) {
            // 业务逻辑
        }
    }
}
```

- If only one thread calls `doSomething()`, the JVM will most likely enable biased locking for that `lock` object;
- If multiple threads call it alternately, the biased lock will be revoked and upgraded to a lightweight lock or even a heavyweight lock.

---

### Lightweight Lock

A lightweight lock is an optimization mechanism of the JVM for the `synchronized` keyword in scenarios with low contention and short lock-holding times. It sits after biased locking and before heavyweight locking. It is the second stage in the HotSpot JVM's lock escalation path.

Although biased locking suits the scenario of **a single thread repeatedly acquiring the same lock**, once **multiple threads access alternately (without real concurrency)** (for example, thread A finishes and releases the lock, and thread B immediately acquires it), the biased lock is revoked, causing a performance penalty.

At this point, if multiple threads **do not contend simultaneously** (that is, there is no real concurrency) but instead **execute the synchronized block alternately**, then using an operating-system-level mutex (heavyweight lock) is overkill—because heavyweight locks involve kernel-mode switching and are expensive.

So the JVM introduced the **lightweight lock**:
> In the absence of **real concurrent contention** among multiple threads, fast locking/unlocking is achieved through **CAS (Compare-And-Swap)** operations and a **Lock Record on the thread stack**, avoiding entry into the operating system kernel.

**Limitations of lightweight locks**

1. **Spinning overhead**:
    - A lightweight lock itself contains no spinning logic (spinning occurs in the **attempt phase before inflation to a heavyweight lock**);
    - However, if multiple threads are **truly concurrent**, the lightweight lock will quickly fail and be upgraded to a heavyweight lock.

2. **Cannot handle high contention**:
    - Once contention is detected (CAS failure), the JVM immediately **inflates** the lock into a heavyweight lock;
    - After inflation, all subsequent operations go through the Monitor mechanism.

Example:
```java
public class LightweightLockDemo {
    private final Object lock = new Object();

    public void method() {
        synchronized (lock) {
            // 短临界区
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

- If t1 and t2 **hardly overlap in execution** (for example, t2 starts only after t1 finishes), the JVM may use a lightweight lock;
- If the two are **highly concurrent**, it will quickly be upgraded to a heavyweight lock.

> Critical section: refers to a block of code that can be executed by only one thread at a time.

---

### Heavyweight Lock

A heavyweight lock is the final implementation form of the `synchronized` keyword in the JVM under **high-concurrency contention** scenarios, and it is the "heaviest" lock mechanism. It relies directly on the operating system's **mutex** and **thread scheduling**, hence the name "heavyweight".

When multiple threads **truly contend concurrently for the same lock**:

- The biased lock has already become invalid (revoked);
- The lightweight lock's CAS attempt fails (because the object header has been modified by another thread);

At this point, continuing to use spinning or the lightweight mechanism would waste CPU resources (busy waiting), so the JVM **inflates** the lock into a heavyweight lock, letting the operating system take over managing thread blocking and waking.

> Core idea: **Use thread suspension/waking instead of CPU spinning to save resources**.

In the JVM, the heavyweight lock is implemented based on the **Monitor** object, also known as **ObjectMonitor**.

---

## Lock Escalation Mechanism

In a 64-bit JVM, every Java object has an **Object Header**, and its most critical part is the **Mark Word**, which occupies 8 bytes (64 bits).

### Mark Word Layout (varies with lock state)

| Lock State       | Mark Word Content (64-bit)         |
|-----------|----------------------------|
| **Unlocked**    | `unused:25                 | hashCode:31 | unused:1 | age:4 | biased_lock:0 | lock:01`                     |
| **Biased Lock**   | `thread:54                 | epoch:2 | unused:1 | age:4 | biased_lock:1 | lock:01`                      |
| **Lightweight Lock**  | `pointer_to_lock_record:62 | lock:00`                                                  |
| **Heavyweight Lock**  | `pointer_to_monitor:62     | lock:10`                                                      |
| **GC Mark** | `lock:11`                  |

> - `biased_lock`: Whether biased locking is enabled (0=disabled, 1=enabled)
> - `lock`: Lock state (01=unlocked/biased, 00=lightweight, 10=heavyweight, 11=GC)

The JVM **reuses these 64 bits** to store different information in different states, achieving "zero extra memory overhead" lock management.

---

### 1. **Unlocked State (Normal / Unlocked)**
- **Initial state**: The object has just been created and has not entered any synchronized block.
- **Mark Word**: Stores the object's `hashCode` (if `hashCode()` has not been called, it can be overwritten for locking).
- **Characteristics**: Completely free of synchronization overhead.

> Note: Once `obj.hashCode()` is called, the JVM will **permanently disable biased locking for that object** (because the hashCode needs stable storage).

---

### 2. **Biased Locking**

#### Trigger Conditions
- **4 seconds** after JVM startup (default delay, can be disabled via `-XX:BiasedLockingStartupDelay=0`)
- The object has not been hashed (`hashCode()` has not been called)
- No GC movement has occurred (G1/CMS may affect this)
- The first thread enters a synchronized block for the first time

#### How It Works
1. Thread A enters `synchronized(obj)` for the first time.
2. The JVM checks whether the object is biasable (`biased_lock=0` and no hashcode).
3. Executes **CAS** to replace the Mark Word with:
    - `threadId = A`
    - `epoch` (used for bulk revocation)
    - `biased_lock = 1`
4. When A enters again later: **directly compares threadId, and if it matches, proceeds** (no CAS, no blocking).

#### Revocation
When thread B attempts to acquire the lock on the same object:
- The JVM pauses thread A (SafePoint)
- Checks whether A is still inside the synchronized block:
    - If it has exited → directly revoke the bias and return to **unlocked**
    - If it is still executing → escalate to a **lightweight lock**

---

### 3. **Lightweight Locking**

#### Trigger Conditions
- After biased locking is revoked, multiple threads **access alternately** (no true concurrency)
- Or multiple threads contend directly in a non-biased environment

#### How It Works
1. Thread A enters synchronized:
    - Creates a **Lock Record** in **its own stack frame**
    - **CAS replaces the object's Mark Word with a pointer to the Lock Record**
    - Sets the lowest bit of the Mark Word to `00`
2. Thread B attempts to enter:
    - Finds that the Mark Word is already occupied (pointing to A's Lock Record)
    - **Spins several times** (default 10, controlled by the `_spin` parameter)
    - If A has exited (restoring the Mark Word), B successfully acquires it via CAS
    - If spinning fails → escalate to a **heavyweight lock**

---

### 4. **Heavyweight Lock (Heavyweight / Inflated)**

#### Trigger Conditions
- Lightweight lock spinning fails
- Multiple threads **truly contend concurrently**
- Or directly in high-concurrency scenarios

#### How It Works
1. The JVM allocates a **Monitor object** for the object
2. The Mark Word points to the Monitor address, with the lowest two bits set to `10`
3. Monitor structure:
    - `_owner`: the current owning thread
    - `_EntryList`: blocking queue (BLOCKED state)
    - `_WaitSet`: wait() wait set
4. Contending threads enter `_EntryList` and call the OS's `mutex.lock()` to suspend
5. When the lock is released, wakes up one thread in `_EntryList` (**non-fair**)

---

```mermaid
graph TD
A[对象创建 无锁] --> B{是否启用偏向锁}
    B -->|是| C[偏向锁 线程A]
    B -->|否| D[轻量级锁 线程A CAS]
    C -->|线程B 进入| E[检查偏向持有线程]
    E -->|线程A 已退出| F[撤销偏向]
    E -->|线程A 仍执行| G[升级轻量级锁]
    F --> D
    G --> H[线程B 自旋 CAS]
    H -->|成功| I[线程B 持有轻量级锁]
    H -->|失败 超过阈值| J[升级重量级锁]
    D -->|多线程竞争| J
    J --> K[Monitor 队列 阻塞唤醒]
```

> - **Escalation is irreversible**: once it becomes a heavyweight lock, it will not be downgraded (unless the object is reclaimed)
> - **Escalation is a one-way performance compromise**: from "zero overhead" → "user-mode spinning" → "kernel-mode blocking"

---
