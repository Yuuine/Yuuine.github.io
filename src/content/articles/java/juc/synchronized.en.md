---
translationOf: /juc/synchronized/
locale: en
sourceHash: baa0aebf4f4148b4b9ce21062bc67e7032aa991535c2afedf5637e5fef2af844
engine: deepseek-chat
translatedAt: '2026-12-14'
reviewed: false
codeMode: all
title: Detailed Explanation of synchronized
description: >-
  An in-depth analysis of the three application approaches, underlying
  principles, and lock escalation mechanisms of the Java synchronized keyword.
---
## Introduction

synchronized is the most commonly used lock in Java, and it has three main ways of being applied:

> Synchronized methods lock the current object (this); the lock on the current object must be acquired before entering the synchronized code;
> Synchronized static methods lock the current class (the Class object is locked); the lock on the current class must be acquired before entering the synchronized code;
> Synchronized code blocks specify the object to lock and lock the given object; the lock on the given object must be acquired before entering the synchronized code block.

```java
// The keyword is on an instance method, so the lock is the current instance
public synchronized void instanceLock() {
    
}

// The keyword is on a static method, so the lock is the current Class object
public static synchronized void classLock() {
    
}

// The keyword is on a code block, so the lock is the object inside the parentheses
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

Before JDK 1.6, all locks were "heavyweight" locks, because they used the operating system's mutex; when one thread held the lock, other threads attempting to enter the `synchronized` block would be blocked until the lock was released. This involved thread context switching and switching between user mode and kernel mode, so efficiency was low.

To reduce the performance cost of acquiring and releasing locks, JDK 1.6 introduced the concepts of "biased locking" and "lightweight locking", a major upgrade to `synchronized`.

In JDK 1.6 and later, an object has four lock states, which from lowest to highest level are:

1. Unlocked state
2. Biased lock state
3. Lightweight lock state
4. Heavyweight lock state

In general, locks can only be upgraded, not downgraded.

Comparison of different lock states:

| State   | Trigger Condition         | Core Mechanism                        | Performance   |
|------|--------------|-----------------------------|------|
| Unlocked   | Initial state         | Mark Word stores hashCode        | Best   |
| Biased lock  | First entry by a single thread      | Mark Word stores threadId; subsequent entries pass directly | Very low overhead |
| Lightweight lock | Multiple threads accessing alternately (no concurrency) | CAS + Lock Record (on the stack)       | Low overhead  |
| Heavyweight lock | Real contention among multiple threads      | OS Mutex + Monitor          | High overhead  |

> Since JDK 15, biased locking is no longer recommended.

The characteristics of the different lock states are described in detail below, followed by the lock escalation mechanism.

---

### Unlocked

The unlocked state is the initial state, where no lock is placed on the resource and any thread can attempt to operate on the resource.

---

### Biased Lock

**Biased locking** is an optimization strategy of the HotSpot virtual machine for synchronized code in **uncontended or rarely contended** scenarios, and it is the earliest and lightest-weight optimization technique.

Its core idea is:
> If a thread acquires a lock, then for a period afterward, if that thread requests the same lock again, no synchronization operation (such as CAS or mutual exclusion) is needed; it is simply considered to already hold the lock.

In other words: **a biased lock is "biased" toward the first thread that acquires it**; as long as no other thread contends, that thread never needs to synchronize again.

Example:
```java
public class BiasedLockDemo {
    private final Object lock = new Object();

    public void doSomething() {
        synchronized (lock) {
            // business logic
        }
    }
}
```

- If only one thread calls `doSomething()`, the JVM will most likely enable biased locking for that `lock` object;
- If multiple threads call it alternately, the biased lock will be revoked and upgraded to a lightweight lock or even a heavyweight lock.

---

### Lightweight Lock

A lightweight lock is an optimization mechanism of the JVM for the `synchronized` keyword in low-contention, short-duration lock-holding scenarios, positioned after biased locking and before heavyweight locking. It is the second stage in the HotSpot JVM's lock escalation path.

Although biased locking suits scenarios where **a single thread repeatedly acquires the same lock**, once **multiple threads access alternately (without real concurrency)** (for example, thread A finishes and releases the lock, and thread B immediately acquires it), the biased lock is revoked, causing a performance loss.

At this point, if multiple threads **do not contend simultaneously** (that is, there is no real concurrency) but instead **execute the synchronized block alternately**, using an operating-system-level mutex (heavyweight lock) is overkill—because heavyweight locks involve kernel-mode switching and are expensive.

So the JVM introduced the **lightweight lock**:
> In the absence of **real concurrent contention** among multiple threads, fast locking/unlocking is achieved through **CAS (Compare-And-Swap)** operations and a **Lock Record on the thread stack**, avoiding entry into the operating system kernel.

**Limitations of lightweight locks**

1. **Spinning overhead**:
    - The lightweight lock itself does not include spinning logic (spinning occurs in the **attempt phase before inflation to a heavyweight lock**);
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
            // short critical section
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

A heavyweight lock is the final form of the `synchronized` keyword in the JVM under **high-concurrency contention** scenarios, and it is also the "heaviest" lock mechanism. It relies directly on the operating system's **mutex** and **thread scheduling**, hence the name "heavyweight".

When multiple threads **truly concurrently contend for the same lock**:

- The biased lock has already failed (been revoked);
- The CAS attempt of the lightweight lock fails (because the object header has already been modified by another thread);

At this point, continuing to use spinning or the lightweight mechanism would waste CPU resources (busy waiting), so the JVM **inflates** the lock into a heavyweight lock, letting the operating system take over managing thread blocking and waking.

> Core idea: **use thread suspension/waking instead of CPU spinning to save resources**.

In the JVM, the implementation of heavyweight locks is based on the **Monitor** object, also called **ObjectMonitor**.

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

> - `biased_lock`: whether bias is enabled (0=disabled, 1=enabled)
> - `lock`: lock state (01=unlocked/biased, 00=lightweight, 10=heavyweight, 11=GC)

By **reusing these 64 bits**, the JVM stores different information in different states, achieving lock management with "zero extra memory overhead."

---

### 1. **Unlocked State (Normal / Unlocked)**
- **Initial state**: the object has just been created and has not entered any synchronized block.
- **Mark Word**: stores the object's `hashCode` (if `hashCode()` has not been called, it can be overwritten for locking).
- **Characteristics**: completely free of synchronization overhead.

> Note: once `obj.hashCode()` is called, the JVM **permanently disables biased locking for that object** (because the hashCode needs stable storage).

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
3. It performs a **CAS** to replace the Mark Word with:
    - `threadId = A`
    - `epoch` (used for bulk revocation)
    - `biased_lock = 1`
4. When A enters again later: **it directly compares the threadId and proceeds if it matches** (no CAS, no blocking).

#### Revocation
When thread B attempts to acquire the lock on the same object:
- The JVM pauses thread A (SafePoint)
- It checks whether A is still inside the synchronized block:
    - If A has exited → the bias is revoked directly and the object returns to **unlocked**
    - If A is still executing → the lock is escalated to a **lightweight lock**

---

### 3. **Lightweight Locking**

#### Trigger Conditions
- After the biased lock is revoked, multiple threads access **alternately** (no true concurrency)
- Or multiple threads contend directly in a non-biased environment

#### How It Works
1. Thread A enters synchronized:
    - It creates a **Lock Record** in **its own stack frame**
    - **CAS replaces the object's Mark Word with a pointer to the Lock Record**
    - The lowest bit of the Mark Word is set to `00`
2. Thread B attempts to enter:
    - It finds that the Mark Word is already occupied (pointing to A's Lock Record)
    - It **spins several times** (10 by default, controlled by the `_spin` parameter)
    - If A has exited (restoring the Mark Word), B successfully acquires the lock via CAS
    - If spinning fails → the lock is escalated to a **heavyweight lock**

---

### 4. **Heavyweight Lock (Heavyweight / Inflated)**

#### Trigger Conditions
- Lightweight lock spinning fails
- Multiple threads engage in **true concurrent contention**
- Or a directly high-concurrency scenario

#### How It Works
1. The JVM allocates a **Monitor object** for the object
2. The Mark Word points to the Monitor address, with the lowest two bits set to `10`
3. Monitor structure:
    - `_owner`: the current owning thread
    - `_EntryList`: blocking queue (BLOCKED state)
    - `_WaitSet`: wait() wait set
4. Contending threads enter `_EntryList` and call the OS's `mutex.lock()` to suspend
5. When the lock is released, one thread in `_EntryList` is woken up (**non-fair**)

---

```mermaid
graph TD
A[Object creation, no lock] --> B{Whether biased locking is enabled}
    B -->|Yes| C[Biased lock, thread A]
    B -->|No| D[Lightweight lock, thread A CAS]
    C -->|Thread B enters| E[Check biased lock holder thread]
    E -->|Thread A has exited| F[Revoke bias]
    E -->|Thread A still executing| G[Upgrade to lightweight lock]
    F --> D
    G --> H[Thread B spins CAS]
    H -->|Success| I[Thread B holds lightweight lock]
    H -->|Failure, threshold exceeded| J[Upgrade to heavyweight lock]
    D -->|Multithread contention| J
    J --> K[Monitor queue, block and wake up]
```

> - **Escalation is irreversible**: once it becomes a heavyweight lock, it will not be downgraded (unless the object is reclaimed)
> - **Escalation is a one-way performance compromise**: from "zero overhead" → "user-mode spinning" → "kernel-mode blocking"

---
