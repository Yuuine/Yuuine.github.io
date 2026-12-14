---
translationOf: /DevOps/Docker/
locale: en
sourceHash: d2f109e28d732025aeab91c2a876b6e93a9f2bbcd492ebdc0b086284350aa8ce
engine: deepseek-chat
translatedAt: '2026-12-14'
reviewed: false
codeMode: all
title: Getting Started with Docker Containerization
description: >-
  A beginner's guide to Docker containerization, from basic concepts to hands-on
  practice, helping you quickly master containerization technology.
---
## I. What Is Containerization

### 1. Introduction

**Containerization** is an **operating-system-level virtualization technology** that allows an application and its complete runtime environment (including code, binaries, libraries, configuration files, etc.) to be packaged into a lightweight, portable, self-contained execution unit called a **container**.

Unlike traditional virtual machines (VMs), containers **do not emulate hardware and do not include a complete guest operating system**. Instead, containers run directly on top of the host operating system's kernel and achieve **process isolation** and **resource limiting** through mechanisms provided by the kernel. Its core technologies include:

- **Namespaces**:  
  Provide isolated views so that each container has its own process IDs, network interfaces, mount points, user IDs, hostnames, etc. For example, the `pid` namespace isolates the process list, and the `net` namespace isolates the network stack.

- **Control Groups** (cgroups):  
  Limit, account for, and isolate the use of system resources such as CPU, memory, disk I/O, and network bandwidth by process groups, preventing a single container from exhausting host resources.

- **Union File Systems** (UnionFS):  
  Such as OverlayFS and AUFS, they support layered storage of images. Each layer represents a change (such as installing software or copying files), and multiple layers are stacked to form the final file system, enabling efficient building and sharing.

Once started, a container runs as an independent process on the host, featuring **fast startup** (millisecond level), **low overhead** (almost no performance loss), and **high-density deployment** (hundreds of containers can run on a single machine).

---

### 2. Why Do We Need Containerization?

#### Environment Consistency

Development, testing, staging, and production environments often differ (e.g., operating system versions, dependency libraries, configuration files). Containers "freeze" the environment into an image, ensuring that the application behaves consistently on any platform that supports a container runtime.

#### Dependency Isolation and Conflict Avoidance

Multiple applications may depend on different versions of the same software (e.g., JDK 1.8 and 17). Containers provide independent file systems and runtimes, completely avoiding "dependency hell."

#### Rapid Deployment and Elastic Scaling

Container images can be pre-built and cached; deployment only requires pulling the image and starting the process, with no complex installation scripts. Combined with orchestration systems (such as Kubernetes), second-level scaling can be achieved to handle traffic peaks.

#### Improved Resource Utilization

Compared with virtual machines (each of which requires a complete OS resource allocation), containers share the host kernel, resulting in extremely low memory and CPU overhead, significantly improving server resource utilization and reducing infrastructure costs.

#### Support for Modern Architectural Paradigms

Cloud-native practices such as microservices, Serverless, and CI/CD rely heavily on containerization:

- Each microservice can be packaged, deployed, and upgraded independently;
- CI pipelines can run tests in a clean, reproducible container environment;
- The application delivery unit is simplified from "package + configuration scripts" to "a single image."

---

Containerization is an **application-centric** delivery and runtime paradigm that, through operating-system-level isolation mechanisms, achieves **lightweight, portable, consistent, and efficient** software deployment.

> A container is not a "smaller virtual machine," but rather **an engineering practice that explicitly declares and encapsulates an application together with its runtime contract**.

Below, I will focus on the most popular containerization platform today—**Docker**.

## II. Docker Core Concepts

### 2.1 Docker Introduction

**Docker** is an open-source **containerization platform** used to package an application and all its dependencies (including code, runtime, system tools, libraries, and configuration) into a standardized, portable **container**, thereby achieving "**Build Once, Run Anywhere**".

Docker was first released in 2013 and quickly became the de facto standard for containerization technology. It not only provides a container runtime but also offers a complete ecosystem, including image building, container orchestration, service discovery, and other features, greatly simplifying the development, testing, and deployment processes of applications.

The core value of Docker lies in:

- **Simplified deployment**: Package applications and their dependencies into lightweight, portable containers
- **Environment consistency**: Ensure that applications behave consistently across development, testing, and production environments
- **Resource utilization**: Compared with virtual machines, containers share the host kernel and have lower resource overhead
- **Fast startup**: Container startup time is usually on the order of seconds, making it suitable for elastic scaling scenarios

### 2.2 Docker Core Components

The Docker system consists of multiple core components, forming a complete containerization ecosystem:

#### 2.2.1 **Docker Engine**

- **Definition**: The core daemon of Docker, responsible for container lifecycle management
- **Functions**:
    - Image building and management (build, pull, push)
    - Container creation and operation (run, start, stop)
    - Network and storage management
    - Security policy enforcement
- **Architecture**:
    - **Server**: Daemon (dockerd), which receives API requests and manages objects
    - **REST API**: Defines the interface for communicating with the Docker daemon
    - **Client**: Command-line tool (docker CLI), which sends requests to the daemon

#### 2.2.2 **Docker Images**

- **Definition**: Read-only templates that contain everything needed to run an application (code, runtime, libraries, environment variables, configuration files)
- **Characteristics**:
    - **Layered storage**: Based on Union File System, each layer represents a change
    - **Shareable**: Multiple images can share common layers, saving storage space
    - **Immutability**: Once an image is built, its contents cannot be modified; new images can only be built based on it
- **Image identification**:
    - Format: `[registry/][namespace/]repository[:tag]`
    - Examples: `nginx:latest`, `mycompany/myapp:v1.2.3`

#### 2.2.3 **Docker Containers**

- **Definition**: Running instances of images, and the entities that actually execute applications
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
│    Container    │  ← Container layer (writable)
├─────────────────┤
│    Layer N      │  ← Application layer (read-only)
├─────────────────┤
│    Layer N-1    │  ← Runtime layer (read-only)
├─────────────────┤
│    Layer ...    │  ← Dependency layer (read-only)
├─────────────────┤
│    Layer 1      │  ← Base system layer (read-only)
├─────────────────┤
│    Base Layer   │  ← Operating system layer (read-only)
└─────────────────┘
```

- **Base layer**: Usually the operating system (such as Ubuntu or Alpine Linux)
- **Intermediate layers**: Installation of dependency packages and runtime environments
- **Application layer**: Application code and configuration
- **Container layer**: Modifications generated at runtime (temporary)

#### 2.3.2 **Detailed Explanation of Dockerfile Instructions**

A Dockerfile is a text file for building images and contains a series of build instructions:

| Instruction    | Purpose                                      | Example                                             |
|----------------|----------------------------------------------|-------------------------------------------------|
| **FROM**       | Specifies the base image                     | `FROM ubuntu:20.04`                             |
| **RUN**        | Executes commands and creates a new layer    | `RUN apt-get update && apt-get install -y curl` |
| **COPY**       | Copies files from the local system to the image | `COPY . /app`                                   |
| **ADD**        | Advanced copy (supports URLs and automatic extraction) | `ADD app.tar.gz /app/`                          |
| **CMD**        | Specifies the default command when the container starts | `CMD ["python", "app.py"]`                      |
| **ENTRYPOINT** | Configures the container startup entry point | `ENTRYPOINT ["/usr/local/bin/python"]`          |
| **ENV**        | Sets environment variables                   | `ENV NODE_ENV=production`                       |
| **EXPOSE**     | Declares the container listening port        | `EXPOSE 8080`                                   |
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
    - Adopt multi-stage builds to reduce the final image size

### 2.4 Docker Networking Mechanism

Docker provides multiple network modes to meet the needs of different scenarios:

#### 2.4.1 **Built-in Network Drivers**

- **Bridge**:
    - The default network mode; containers are connected through a virtual bridge
    - Containers can communicate with each other via IP; external access requires port mapping
    - Suitable for single-host deployment scenarios

- **Host**:
    - Containers directly use the host network stack
    - No network performance loss, but port conflicts must be noted
    - Suitable for performance-sensitive scenarios

- **None**:
    - Containers have no network interfaces and are completely isolated
    - Suitable for security isolation scenarios

- **Overlay**:
    - Supports communication between containers across hosts
    - Used for Docker Swarm clusters

#### 2.4.2 **Custom Networks**

Custom networks provide a more flexible solution for communication between containers and can achieve network isolation and more fine-grained control.

### 2.5 Docker Data Management

The ephemerality of containers requires us to properly handle data persistence:

#### 2.5.1 **Volumes**

- **Features**:
    - Persistent data storage managed by Docker
    - Shared across containers and independent of the container lifecycle
    - Supports performance optimization and backup

#### 2.5.2 **Bind Mounts**

- **Features**:
    - Directly mounts host directories into containers
    - Suitable for development debugging and configuration file sharing
    - The host path must exist

#### 2.5.3 **tmpfs**

- **Features**:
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

| Command            | Purpose                          | Example                                    |
|--------------------|----------------------------------|---------------------------------------|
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
# Limit CPU and memory
# --memory-swap sets the total amount of memory + swap, 1g - 512m = 512m swap
docker run -m 512m --cpus=1.5 --memory-swap=1g myapp

# Limit disk I/O
docker run --blkio-weight=300 myapp

# View container resource usage
docker stats container_name
```

### 3.2 Docker Networking in Practice

#### 3.2.1 **Custom Network Operations**

```bash
# Create a custom bridge network
docker network create --driver bridge mynetwork

# Connect the container to the network
docker run --network mynetwork myapp

# View the network list
docker network ls
```

### 3.3 Docker Data Management in Practice

#### 3.3.1 **Volume Operations**

```bash
# Create and use a data volume
docker volume create mydata
docker run -v mydata:/app/data myapp
```

#### 3.3.2 **Bind Mount Operations**

```bash
# Bind mount example
docker run -v /host/path:/container/path myapp
```

#### 3.3.3 **tmpfs Mount Operations**

```bash
# tmpfs mount example
docker run --tmpfs /tmp:rw,noexec,nosuid,size=100m myapp
```
