---
translationOf: /juc/thread_pool_details/
locale: en
sourceHash: 45734f20508746a4adc17487a51046969f199aca04fce4ac6fba30bf85158945
engine: deepseek-chat
translatedAt: '2026-12-14'
reviewed: false
codeMode: all
title: Thread Pool Explained
description: >-
  A detailed explanation of the working principles, core parameter
  configuration, and best practices of Java thread pools to improve system
  performance and response speed.
---
## Introduction

A thread pool is a design pattern for managing and reusing thread resources. By pre-creating a certain number of threads and assigning tasks to these threads for execution, it avoids the overhead caused by frequently creating and destroying threads, thereby improving system performance and responsiveness.

Frequently creating and destroying threads leads to a waste of system resources, especially in high-concurrency scenarios. By reusing existing threads, a thread pool reduces the number of thread creations and destructions, thereby improving the overall efficiency of the system.

Main benefits:

1. **Reduced resource consumption**: Threads in a thread pool can be reused. Once a thread completes a task, it is not destroyed immediately but returns to the pool to wait for the next task. This avoids the overhead caused by frequently creating and destroying threads.
2. **Improved responsiveness**: A thread pool maintains a certain number of core threads. When a task arrives, it can be handed directly to these existing, idle threads for execution, eliminating the time needed to create threads and allowing tasks to be processed more quickly.
3. **Improved thread manageability**: A thread pool allows us to manage the threads in the pool in a unified way. We can configure the size of the thread pool (core thread count, maximum thread count), the type and size of the task queue, the rejection policy, and so on. This makes it possible to control the total number of concurrent threads, prevent resource exhaustion, and ensure system stability. At the same time, a thread pool usually provides monitoring interfaces, making it easy to understand the running status of the pool (such as how many active threads there are and how many tasks are queued), which facilitates tuning.

---

## Executor Framework

### Introduction to the Java Executor Framework

The `Executor` framework is the core component for concurrent programming provided in the `java.util.concurrent` package. Since its introduction in `Java 5`, it has significantly simplified the management of multithreaded tasks. The core design philosophy of this framework is to decouple "task submission" from "task execution," thereby achieving efficient reuse and management of threads and avoiding the resource overhead and complexity brought by directly using the `Thread` class.

In addition, `Executor` also helps avoid the this escape problem.
> In traditional multithreaded programming, if an object starts a thread in its constructor and passes the `this` reference to that thread, the object may be accessed by other threads before it is fully constructed, resulting in unpredictable behavior. By using the `Executor` framework, task submission and execution are separated, avoiding starting threads during object construction and thus effectively preventing the this escape problem.

### ThreadPoolExecutor

The thread pool implementation class `ThreadPoolExecutor` is the core class of the `Executor` framework.

### Thread Pool Parameter Analysis

The `ThreadPoolExecutor` class provides four constructors. The most comprehensive constructor is as follows:

```java
    /**
     * Creates a new ThreadPoolExecutor with the given initial parameters.
     */
    public ThreadPoolExecutor(int corePoolSize,//the number of core threads in the thread pool
                              int maximumPoolSize,//the maximum number of threads in the thread pool
                              long keepAliveTime,//the maximum time that excess idle threads will wait for new tasks before terminating when the number of threads is greater than the number of core threads
                              TimeUnit unit,//time unit
                              BlockingQueue<Runnable> workQueue,//the task queue used to store tasks waiting to be executed
                              ThreadFactory threadFactory,//the thread factory used to create threads; the default is generally sufficient
                              RejectedExecutionHandler handler//the rejection policy; when too many tasks are submitted to be processed in time, we can customize a policy to handle the tasks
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

The 3 most important parameters of `ThreadPoolExecutor`:

- `corePoolSize` : The number of core threads that are always kept alive in the thread pool and will not be reclaimed even when idle (unless `allowCoreThreadTimeOut` is set).
- `maximumPoolSize` : The maximum number of threads that the thread pool is allowed to create. When all core threads are busy and the task queue is full, new threads will be created until this number is reached.
- `workQueue`: When a new task arrives, it first checks whether the number of currently running threads has reached the core thread count. If so, the new task will be placed in the queue.

Other common parameters of `ThreadPoolExecutor`:

- `keepAliveTime`: When the number of threads in the thread pool is greater than `corePoolSize`, if no new tasks are submitted at this time, threads beyond the core threads will not be destroyed immediately but will wait until the waiting time exceeds `keepAliveTime` before being reclaimed and destroyed.
- `unit` : The time unit of the `keepAliveTime` parameter.
- `threadFactory` : Used when the executor creates new threads.
- `handler` : Rejection policy.

---

### Task Queue

| Queue                    | Characteristics          | Applicable Scenarios        |
|-----------------------|-------------|-------------|
| `ArrayBlockingQueue`  | Bounded, stable performance     | **Recommended**      |
| `LinkedBlockingQueue` | Default capacity Integer.MAX_VALUE (approximately unbounded) | **High OOM risk** |
| `SynchronousQueue`    | Does not store tasks, hands them directly to threads | High concurrency, short tasks     |
| `DelayQueue`          | Scheduled tasks        | Scheduled thread pool       |


### `ThreadPoolExecutor` Rejection Policies

If the number of currently running threads reaches the maximum thread count and the queue is also full of tasks, `ThreadPoolExecutor` defines some policies:

- `ThreadPoolExecutor.AbortPolicy`: Throws `RejectedExecutionException` to reject the handling of the new task.
- `ThreadPoolExecutor.CallerRunsPolicy`: Calls the executing thread itself to run the task, that is, directly runs the rejected task (`run`) in the thread that calls the `execute` method. If the executor has been shut down, the task will be discarded. Therefore, this policy will reduce the submission speed of new tasks and affect the overall performance of the program. If your application can tolerate this delay and you require that every task request be executed, you can choose this policy.
- `ThreadPoolExecutor.DiscardPolicy`: Does not handle the new task and directly discards it.
- `ThreadPoolExecutor.DiscardOldestPolicy`: This policy discards the earliest unprocessed task request.

Quick comparison:
| Policy                    | Behavior     | Usage Recommendation     |
|-----------------------|--------|----------|
| `AbortPolicy`         | Throws exception    | Default, fail fast  |
| `CallerRunsPolicy`    | Caller thread executes | **Peak shaving and rate limiting** |
| `DiscardPolicy`       | Discards task    | Unimportant tasks    |
| `DiscardOldestPolicy` | Discards oldest task  | Not recommended      |

### Creating a Thread Pool

In Java, there are mainly two ways to create a thread pool
1. Create directly through the `ThreadPoolExecutor` constructor (recommended)**

All parameters can be precisely controlled, providing higher controllability and safety.
Example:
```java
import java.util.concurrent.*;

ExecutorService customPool = new ThreadPoolExecutor(
    5,                  // corePoolSize
    10,                 // maximumPoolSize
    60L, TimeUnit.SECONDS,  // keepAliveTime
    new ArrayBlockingQueue<>(100),  // Bounded queue, capacity 100
    Executors.defaultThreadFactory(),
    new ThreadPoolExecutor.CallerRunsPolicy()  // Rejection policy
);
```

2. Create through the `Executors` factory class

Through the `Executors` utility class, various types of thread pools can be created, including:

- `FixedThreadPool`: A thread pool with a fixed number of threads. The number of threads in this thread pool never changes. When a new task is submitted, if there is an idle thread in the thread pool, it will be executed immediately. If not, the new task will be temporarily stored in a task queue, and when a thread becomes idle, the task in the task queue will be processed.
- `SingleThreadExecutor`: A thread pool with only one thread. If more than one task is submitted to this thread pool, the tasks will be saved in a task queue, and when the thread is idle, the tasks in the queue will be executed in first-in-first-out order.
- `CachedThreadPool`: A thread pool whose number of threads can be adjusted according to actual conditions. The number of threads in the thread pool is not fixed, but if there are idle threads that can be reused, reusable threads will be used first. If all threads are working and new tasks are submitted, new threads will be created to handle the tasks. After all threads finish executing their current tasks, they will return to the thread pool for reuse.
- `ScheduledThreadPool`: A thread pool that runs tasks after a given delay or executes tasks periodically.

The "Alibaba Java Development Manual" mandates that thread pools must not be created using `Executors`, but rather through the `ThreadPoolExecutor` constructor. This approach can more clearly define the operating rules of the thread pool and avoid the risk of resource exhaustion.

The disadvantages of the thread pool objects returned by `Executors` are as follows:

- `FixedThreadPool` and `SingleThreadExecutor`: Use the blocking queue `LinkedBlockingQueue`, and the maximum length of the task queue is `Integer.MAX_VALUE`, which can be regarded as unbounded and may accumulate a large number of requests, thereby causing OOM.
- `CachedThreadPool`: Uses the synchronous queue `SynchronousQueue`, and the number of threads allowed to be created is `Integer.MAX_VALUE`. If there are too many tasks and the execution speed is slow, a large number of threads may be created, thereby causing OOM.
- `ScheduledThreadPool` and `SingleThreadScheduledExecutor`: Use the unbounded delayed blocking queue `DelayedWorkQueue`, and the maximum length of the task queue is `Integer.MAX_VALUE`, which may accumulate a large number of requests, thereby causing OOM.

---

## Thread Pool Parameter Best Practices

First, determine the type of tasks the thread pool will execute

1. CPU-intensive tasks
Characteristics: Almost no blocking, mainly consumes CPU resources
Design goal: **Reduce thread switching overhead**, maximize CPU utilization
Recommended configuration:
```text
corePoolSize = number of CPU cores
maximumPoolSize = number of CPU cores + 1
workQueue = bounded queue
```

2. IO-intensive tasks
Characteristics: Heavy blocking (DB/RPC/HTTP, etc.)
Design goal: **Still fully utilize CPU resources while blocked**
```text
corePoolSize = CPU cores * 2 ~ CPU cores * 4
maximumPoolSize = larger
workQueue = bounded queue
```

---
