---
translationOf: /DevOps/Docker/
locale: en
sourceHash: d2f109e28d732025aeab91c2a876b6e93a9f2bbcd492ebdc0b086284350aa8ce
engine: deepseek-chat
translatedAt: '2026-12-13'
reviewed: false
title: Getting Started with Docker Containerization
description: >-
  A beginner's guide to Docker containerization, from basic concepts to hands-on
  practice, helping you quickly master containerization technology.
---
## I. What Is Containerization

### 1. Introduction

**Containerization** is an **operating system-level virtualization technology** that allows an application and its complete runtime environment (including code, binaries, libraries, configuration files, etc.) to be packaged into a lightweight, portable, self-contained execution unit called a **container**.

Unlike traditional virtual machines (VMs), containers **do not emulate hardware and do not include a complete guest operating system**. Instead, containers run directly on top of the host operating system kernel and achieve **process isolation** and **resource limiting** through mechanisms provided by the kernel. Its core technologies include:

- **Namespaces**:
  Provide isolated views so that each container has its own process IDs, network interfaces, mount points, user IDs, hostnames, etc. For example, the `pid` namespace isolates the process list, and the `net` namespace isolates the network stack.

- **Control Groups** (cgroups):
  Limit, record, and isolate the use of system resources such as CPU, memory, disk I/O, and network bandwidth by process groups, preventing a single container from exhausting host resources.

- **Union File Systems** (UnionFS):
  Such as OverlayFS and AUFS, they support layered storage of images. Each layer represents a change (such as installing software or copying files), and multiple layers are stacked to form the final file system, enabling efficient building and sharing.

Once started, a container runs as an independent process on the host, featuring **fast startup** (millisecond level), **low overhead** (almost no performance loss), and **high-density deployment** (hundreds of containers can run on a single machine).

---

### 2. Why Do We Need Containerization?

#### Environment Consistency

Development, testing, staging, and production environments often differ (such as OS versions, dependency libraries, and configuration files). Containers "freeze" the environment into an image, ensuring that the application behaves consistently on any platform that supports a container runtime.

#### Dependency Isolation and Conflict Avoidance

Multiple applications may depend on different versions of the same software (such as JDK 1.8 and 17). Containers provide independent file systems and runtimes, completely avoiding "dependency hell."

#### Rapid Deployment and Elastic Scaling

Container images can be pre-built and cached; deployment only requires pulling the image and starting the process, with no complex installation scripts. Combined with orchestration systems (such as Kubernetes), second-level scaling can be achieved to handle traffic peaks.

#### Improved Resource Utilization

Compared with virtual machines (each of which needs to be allocated complete OS resources), containers share the host kernel, with extremely low memory and CPU overhead, significantly improving server resource utilization and reducing infrastructure costs.

#### Support for Modern Architectural Paradigms

Cloud-native practices such as microservices, Serverless, and CI/CD rely heavily on containerization:

- Each microservice can be packaged, deployed, and upgraded independently;
- CI pipelines can run tests in a clean, reproducible container environment;
- The application delivery unit is simplified from "package + configuration scripts" to "a single image."

---

Containerization is an **application-centric** delivery and runtime paradigm that, through operating system-level isolation mechanisms, achieves **lightweight, portable, consistent, and efficient** software deployment.

> A container is not a "smaller virtual machine," but rather **an engineering practice that explicitly declares and encapsulates an application together with its runtime contract**.

Below, I will focus on the most popular containerization platform today—**Docker**.

## II. Docker Core Concepts

### 2.1 Introduction to Docker

**Docker** is an open-source **containerization platform** used to package an application and all of its dependencies (including code, runtime, system tools, libraries, and configuration) into a standardized, portable **container**, thereby achieving "**Build Once, Run Anywhere**."

Docker was first released in 2013 and quickly became the de facto standard for containerization technology. It not only provides a container runtime but also offers a complete ecosystem, including image building, container orchestration, service discovery, and other features, greatly simplifying the application development, testing, and deployment process.

The core value of Docker lies in:

- **Simplified deployment**: Package the application and its dependencies into lightweight, portable containers
- **Environment consistency**: Ensure that the application behaves consistently across development, testing, and production environments
- **Resource utilization**: Compared with virtual machines, containers share the host kernel and have lower resource overhead
- **Fast startup**: Container startup time is typically on the order of seconds, making it suitable for elastic scaling scenarios

### 2.2 Docker Core Components

The Docker system consists of multiple core components that form a complete containerization ecosystem:

#### 2.2.1 **Docker Engine**

- **Definition**: The core daemon of Docker, responsible for container lifecycle management
- **Functions**:
    - Image building and management (build, pull, push)
    - Container creation and running (run, start, stop)
    - Network and storage management
    - Security policy enforcement
- **Architecture**:
    - **Server**: The daemon (dockerd), which receives API requests and manages objects
    - **REST API**: Defines the interface for communicating with the Docker daemon
    - **Client**: The command-line tool (docker CLI), which sends requests to the daemon

#### 2.2.2 **Docker Images**

- **Definition**: Read-only templates that contain everything needed to run an application (code, runtime, libraries, environment variables, configuration files)
- **Characteristics**:
    - **Layered storage**: Based on the Union File System, each layer represents a change
    - **Shareable**: Multiple images can share common layers, saving storage space
    - **Immutability**: Once an image is built, its contents cannot be modified; new images can only be built based on it
- **Image identification**:
    - Format: `[registry/][namespace/]repository[:tag]`
    - Examples: `nginx:latest`, `mycompany/myapp:v1.2.3`

#### 2.2.3 **Docker Containers**

- **Definition**: Running instances of images, the entities that actually execute the application
- **Lifecycle**:
    - Create → Start → Running → Stop → Remove (rm)
- **Characteristics**:
    - **Isolation**: Independent file system, network stack, and process space
    - **Resource limits**: CPU, memory, and I/O usage can be controlled through cgroups
    - **Ephemerality**: Unless data volumes are used, data is lost after the container is deleted

#### 2.2.4 **Docker Registry**

- **Role**: A central repository for storing and distributing Docker images
- **Types**:
    - **Public registries**: Docker Hub (official), Quay.io
    - **Private registries**: Harbor, Docker Trusted Registry, self-hosted registries
    - **Cloud provider registries**: AWS ECR, Google GCR, Azure ACR
- **Functions**:
    - Image version management (tag system)
    - Access control and security scanning
    - Image caching and acceleration

### 2.3 Docker Image Build Mechanism

Docker image building is based on **layered storage** and **Copy-on-Write** mechanisms, which are the core of its efficiency:

#### 2.3.1 **Image Layered Structure**

```text
┌─────────────────┐  
│    Container    │  ← 容器层（可写）
├─────────────────┤
│    Layer N      │  ← 应用层（只读）
├─────────────────┤
│    Layer N-1    │  ← 运行时层（只读）
├─────────────────┤
│    Layer ...    │  ← 依赖层（只读）
├─────────────────┤
│    Layer 1      │  ← 基础系统层（只读）
├─────────────────┤
│    Base Layer   │  ← 操作系统层（只读）
└─────────────────┘
```

- **Base layer**: Usually the operating system (such as Ubuntu or Alpine Linux)
- **Intermediate layers**: Installing dependency packages and runtime environments
- **Application layer**: Application code and configuration
- **Container layer**: Modifications produced at runtime (temporary)

#### 2.3.2 **Detailed Explanation of Dockerfile Instructions**

A Dockerfile is a text file for building images that contains a series of build instructions:

| Instruction    | Purpose                                      | Example                                            |
|----------------|----------------------------------------------|---------------------------------------------------|
| **FROM**       | Specifies the base image                     | `FROM ubuntu:20.04`                               |
| **RUN**        | Executes a command and creates a new layer   | `RUN apt-get update && apt-get install -y curl` |
| **COPY**       | Copies files from the local system into the image | `COPY . /app`                          |
| **ADD**        | Advanced copy (supports URLs and automatic extraction) | `ADD app.tar.gz /app/`                    |
| **CMD**        | Specifies the default command when the container starts | `CMD ["python", "app.py"]`              |
| **ENTRYPOINT** | Configures the container startup entry point | `ENTRYPOINT ["/usr/local/bin/python"]`                 |
| **ENV**        | Sets environment variables                   | `ENV NODE_ENV=production`                       |
| **EXPOSE**     | Declares the port the container listens on   | `EXPOSE 8080`                                 |
| **VOLUME**     | Creates a mount point                        | `VOLUME ["/data"]`                              |
| **WORKDIR**    | Sets the working directory                   | `WORKDIR /app`                                  |
| **LABEL**      | Adds metadata labels                         | `LABEL version="1.0"`                           |

#### 2.3.3 **Build Cache and Optimization**

Docker uses a caching mechanism during the build process to improve efficiency:

- **Caching principle**: Each instruction is compared with the previous layer; if they are exactly the same, the cache is reused
- **Optimization strategies**:
    - Place layers that change less frequently earlier in the Dockerfile
    - Place `COPY package.json .` and `RUN npm install` together to leverage dependency caching
    - Use a `.dockerignore` file to exclude unnecessary files
    - Use Multi-stage Build to reduce the final image size

### 2.4 Docker Networking Mechanism

Docker provides multiple network modes to meet the needs of different scenarios:

#### 2.4.1 **Built-in Network Drivers**

- **Bridge**:
    - The default network mode; containers are connected through a virtual bridge
    - Containers can communicate with each other via IP; external access requires port mapping
    - Suitable for single-host deployment scenarios

- **Host**:
    - The container directly uses the host's network stack
    - No network performance loss, but port conflicts must be noted
    - Suitable for performance-sensitive scenarios

- **None**:
    - The container has no network interface and is completely isolated
    - Suitable for security isolation scenarios

- **Overlay**:
    - Supports container communication across hosts
    - Used for Docker Swarm clusters

#### 2.4.2 **Custom Networks**

Custom networks provide a more flexible solution for communication between containers, enabling network isolation and more granular control.

### 2.5 Docker Data Management

The ephemerality of containers requires us to properly handle data persistence:

#### 2.5.1 **Volumes**

- **Characteristics**:
    - Persistent data storage managed by Docker
    - Shared across containers and independent of the container lifecycle
    - Supports performance optimization and backup

#### 2.5.2 **Bind Mounts**

- **Characteristics**:
    - Directly mounts a host directory into the container
    - Suitable for development and debugging and for sharing configuration files
    - The host path must exist

#### 2.5.3 **tmpfs**

- **Characteristics**:
    - Data is stored only in host memory
    - Data is lost after the container stops
    - Suitable for storing sensitive information (such as keys)

## III. Docker Hands-on Operations

### 3.1 Docker Container Management

Docker container lifecycle management is the core of daily operations:

#### 3.1.1 **Container Lifecycle**

```mermaid
graph LR
    A[Created] --> B[Running]
    B --> C[Paused]
    B --> D[Stopped]
    C -.-> B
    D -.-> B
    D --> E[Removed]
    B --> F[Restarted]
    F --> B
    F --> D
```

#### 3.1.2 **Common Management Commands**

| Command            | Purpose                          | Example                                 |
|--------------------|----------------------------------|-----------------------------------------|
| **docker run**     | Create and start a container     | `docker run -d -p 80:80 nginx`        |
| **docker start**   | Start a stopped container        | `docker start container_name`         |
| **docker stop**    | Gracefully stop a container      | `docker stop container_name`          |
| **docker kill**    | Forcefully terminate a container | `docker kill container_name`          |
| **docker ps**      | List running containers          | `docker ps -a` (list all)                 |
| **docker exec**    | Execute a command in a running container | `docker exec -it container_name bash` |
| **docker logs**    | View container logs              | `docker logs -f container_name`       |
| **docker inspect** | View detailed container information | `docker inspect container_name`       |

#### 3.1.3 **Resource Limits and Monitoring**

Docker provides various resource limit options:

```bash
# 限制 CPU 和内存
# --memory-swap 设置的是 内存+swap 的总量，1g - 512m = 512m swap
docker run -m 512m --cpus=1.5 --memory-swap=1g myapp

# 限制磁盘 I/O
docker run --blkio-weight=300 myapp

# 查看容器资源使用情况
docker stats container_name
```

### 3.2 Docker Networking in Practice

#### 3.2.1 **Custom Network Operations**

```bash
# 创建自定义桥接网络
docker network create --driver bridge mynetwork

# 容器连接到网络
docker run --network mynetwork myapp

# 查看网络列表
docker network ls
```

### 3.3 Docker Data Management in Practice

#### 3.3.1 **Volume Operations**

```bash
# 创建并使用数据卷
docker volume create mydata
docker run -v mydata:/app/data myapp
```

#### 3.3.2 **Bind Mount Operations**

```bash
# 绑定挂载示例
docker run -v /host/path:/container/path myapp
```

#### 3.3.3 **tmpfs Mount Operations**

```bash
# tmpfs 挂载示例
docker run --tmpfs /tmp:rw,noexec,nosuid,size=100m myapp
```
