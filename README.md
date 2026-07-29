# 🐳 Docker — From Zero to Containerized

> **A hands-on guide to understanding Docker by actually building and containerizing a Node.js app.**

If you've ever heard "it works on my machine" — Docker is the fix. This repo walks you through Docker fundamentals with real examples, from writing your first Dockerfile to orchestrating multi-container apps with Docker Compose.

---

## 📖 Table of Contents

- [What Even Is Docker?](#what-even-is-docker)
- [Key Concepts You Need to Know](#key-concepts-you-need-to-know)
- [Project Structure](#project-structure)
- [The Dockerfile — Evolution](#the-dockerfile--evolution)
- [Multi-Stage Builds](#multi-stage-builds)
- [Docker Compose — Multiple Containers](#docker-compose--multiple-containers)
- [How to Run This Yourself](#how-to-run-this-yourself)
- [Useful Docker Commands](#useful-docker-commands)
- [Common Mistakes & Gotchas](#common-mistakes--gotchas)
- [What I Learned](#what-i-learned)

---

## What Even Is Docker?

Think of Docker like a **shipping container** for your code. Just like how shipping containers standardized global trade (any ship can carry any container), Docker standardizes how software is packaged and run.

**Without Docker:**
```
Developer A: "It works on my machine"
Developer B: "Well it doesn't work on mine"
Server: "I have no idea what either of you want"
```

**With Docker:**
```
Everyone: "Just run the container. It works everywhere."
```

A Docker container bundles your code + all its dependencies (OS, runtime, libraries) into one portable unit. Build once, run anywhere.

---

## Key Concepts You Need to Know

Before we dive in, here are the building blocks:

| Concept | What It Is | Real-World Analogy |
|---------|-----------|-------------------|
| **Image** | A blueprint/template for your container | A recipe 📝 |
| **Container** | A running instance of an image | The actual dish you cooked 🍳 |
| **Dockerfile** | Instructions to build an image | Step-by-step cooking instructions 👨‍🍳 |
| **Registry** | Where images are stored (e.g., Docker Hub) | A cookbook library 📚 |
| **Volume** | Persistent storage that survives container restarts | Your fridge — food stays even if you leave the kitchen 🧊 |
| **Port Mapping** | Connecting container ports to your machine | A door between the container and the outside world 🚪 |

### The Mental Model

```
  Dockerfile          Image              Container
  (blueprint)  --->  (template)  --->   (running app)
                      
  "How to build"     "What to run"      "Actually running"
```

---

## Project Structure

```
Docker-Learning/
├── docker-compose.yml          # 🐙 Multi-container orchestration (app + Postgres)
├── LICENSE                     # 📜 MIT License
├── README.md                   # 📖 You are here
└── test/
    ├── .dockerignore           # 🚫 Files excluded from Docker build context
    ├── Dockerfile              # 🔧 Production-ready Dockerfile (node:18-slim)
    ├── Dockerfile.naive        # 📚 Original "naive" Dockerfile (for comparison)
    ├── Dockerfile.multistage   # ⚡ Multi-stage build example
    ├── app.js                  # 📦 Express app setup
    ├── server.js               # 🚀 Server entry point
    ├── package.json            # 📋 Node.js dependencies
    └── package-lock.json       # 🔒 Locked dependency versions
```

**What does the app do?**  
It's a simple Express.js server that responds with a JSON message on the root route (`/`). The app itself is intentionally simple — the focus here is on **how we containerize it**, not the app logic.

---

## The Dockerfile — Evolution

One of the most valuable things I learned: **your first Dockerfile will work, but it won't be good.** Here's how mine evolved.

### ❌ Version 1: The Naive Approach (`Dockerfile.naive`)

This is how most people write their first Dockerfile — start from Ubuntu, manually install everything:

```dockerfile
FROM ubuntu

RUN apt-get update
RUN apt-get install -y curl
RUN curl -sL https://deb.nodesource.com/setup_18.x | bash -
RUN apt-get upgrade -y
RUN apt-get install -y nodejs

COPY package.json package.json
COPY package-lock.json package-lock.json
COPY server.js server.js
COPY app.js app.js

RUN npm install

ENTRYPOINT [ "node", "server.js" ]
```

**What's wrong with this?**
- 🐘 **Huge image** (~1GB+) — includes the entire Ubuntu OS
- 🔓 **Runs as root** — security risk
- 📦 **6 separate RUN layers** — each one adds to image size
- 🔧 **Manual Node.js installation** — why, when official images exist?
- 📭 **No WORKDIR** — files dumped in `/`
- 📭 **No EXPOSE** — port isn't documented

### ✅ Version 2: The Right Way (`Dockerfile`)

```dockerfile
FROM node:18-slim

WORKDIR /app

COPY package*.json ./

RUN npm install --omit=dev

COPY app.js server.js ./

USER node

EXPOSE 8000

ENTRYPOINT ["node", "server.js"]
```

**What changed and why:**

| Change | Before | After | Why |
|--------|--------|-------|-----|
| Base image | `ubuntu` (~1GB) | `node:18-slim` (~200MB) | Official images are pre-configured and smaller |
| Working directory | `/` (root) | `/app` | Organized, no file conflicts |
| Dependencies | `npm install` | `npm install --omit=dev` | Don't ship devDependencies to production |
| User | `root` | `node` | Never run containers as root in production |
| Port | Not documented | `EXPOSE 8000` | Self-documenting for other developers |
| Install layers | 6 RUN commands | 1 RUN command | Fewer layers = smaller image |

> 💡 **Key insight:** The `node:18-slim` image already has Node.js installed. Using it eliminates 5 of the 6 `RUN` commands from the naive version. Always check [Docker Hub](https://hub.docker.com/) for official images before building from a generic OS.

---

## Multi-Stage Builds

Once you're comfortable with basic Dockerfiles, multi-stage builds are the next level. They let you use one image for **building** and a different (smaller) image for **running**.

See [`Dockerfile.multistage`](test/Dockerfile.multistage) for the full annotated example. Here's the concept:

```dockerfile
# Stage 1: Build environment (has npm, build tools, devDependencies)
FROM node:18 AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY app.js server.js ./

# Stage 2: Production (only the slim runtime + your built code)
FROM node:18-slim AS production
WORKDIR /app
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/app.js /app/server.js ./
USER node
EXPOSE 8000
ENTRYPOINT ["node", "server.js"]
```

**Why this matters:**
- The `builder` stage is **discarded** — it never ends up in your final image
- Production image has **no npm, no build tools, no devDependencies**
- For real apps with TypeScript/bundling, this difference is massive

```bash
# Build and compare sizes
docker build -t my-app-basic .
docker build -f Dockerfile.multistage -t my-app-multi .
docker images | grep my-app
```

---

## Docker Compose — Multiple Containers

Real applications rarely run alone. Your app needs a database, maybe a cache, a message queue. Docker Compose lets you define and run **multi-container setups** with a single file.

The [`docker-compose.yml`](docker-compose.yml) in this repo sets up:
1. **app** — our Node.js Express server
2. **db** — a PostgreSQL 16 database

### Key Concepts Covered

```yaml
services:
  app:
    build:
      context: ./test
      dockerfile: Dockerfile
    ports:
      - "8000:8000"
    environment:
      - DATABASE_URL=postgresql://appuser:apppassword@db:5432/myappdb
    depends_on:
      db:
        condition: service_healthy    # Wait for DB to be READY, not just started
    
  db:
    image: postgres:16-alpine
    volumes:
      - pgdata:/var/lib/postgresql/data   # Data persists across restarts
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U appuser -d myappdb"]

volumes:
  pgdata:                               # Named volume declaration
```

**What to notice:**
- **`depends_on` with `service_healthy`** — The app doesn't start until Postgres is actually accepting connections (not just when the container starts)
- **Named volumes** — `pgdata` survives `docker compose down`. Only `docker compose down -v` wipes it
- **Service networking** — The app reaches Postgres using `db` as the hostname. Docker Compose creates a network where services find each other by name
- **Alpine images** — `postgres:16-alpine` is ~80MB vs ~400MB for the full image

### Running It

```bash
# Start everything
docker compose up

# Start in background
docker compose up -d

# View logs
docker compose logs -f

# Stop everything (data preserved)
docker compose down

# Stop and DELETE all data
docker compose down -v
```

---

## How to Run This Yourself

### Prerequisites
- [Docker](https://docs.docker.com/get-docker/) installed on your machine

### Option 1: Single Container

```bash
# Clone and navigate
git clone https://github.com/ShreyasUday/Docker-Learning.git
cd Docker-Learning/test

# Build the image
docker build -t my-node-app .

# Run the container
docker run -d -p 8000:8000 my-node-app

# Test it
curl http://localhost:8000
# Output: {"message":"helleww"}
```

### Option 2: Docker Compose (App + Database)

```bash
git clone https://github.com/ShreyasUday/Docker-Learning.git
cd Docker-Learning

# Start both services
docker compose up -d

# Test the app
curl http://localhost:8000

# Check Postgres is running
docker compose ps
```

### Option 3: Try Different Dockerfiles

```bash
cd Docker-Learning/test

# Build with the naive Dockerfile (to see the size difference)
docker build -f Dockerfile.naive -t app-naive .

# Build with the optimized Dockerfile
docker build -t app-optimized .

# Build with multi-stage
docker build -f Dockerfile.multistage -t app-multistage .

# Compare image sizes
docker images | grep app-
```

---

## Useful Docker Commands

Here's a cheat sheet of commands I use all the time:

### 🔨 Building & Running

```bash
# Build an image from a Dockerfile
docker build -t <image-name> .

# Build using a specific Dockerfile
docker build -f Dockerfile.multistage -t <image-name> .

# Run a container from an image
docker run -d -p <host-port>:<container-port> <image-name>

# Run and enter a container interactively (great for debugging)
docker run -it <image-name> bash
```

### 📊 Inspecting

```bash
# List all running containers
docker ps

# List ALL containers (including stopped ones)
docker ps -a

# List all images on your machine
docker images

# View logs from a container
docker logs <container-id>

# Peek inside a running container
docker exec -it <container-id> bash
```

### 🐙 Docker Compose

```bash
# Start all services
docker compose up -d

# Stop all services
docker compose down

# View logs (follow mode)
docker compose logs -f

# Rebuild after code changes
docker compose up --build
```

### 🧹 Cleanup

```bash
# Stop a running container
docker stop <container-id>

# Remove a stopped container
docker rm <container-id>

# Remove an image
docker rmi <image-name>

# Nuclear option: remove ALL stopped containers, unused images, etc.
docker system prune -a
```

---

## Common Mistakes & Gotchas

Things I ran into so you don't have to:

### ❌ Using a generic OS as your base image
```dockerfile
# 🚫 Installing Node.js manually on Ubuntu
FROM ubuntu
RUN apt-get update && apt-get install -y curl
RUN curl -sL https://deb.nodesource.com/setup_18.x | bash -
RUN apt-get install -y nodejs

# ✅ Use the official image — it's smaller, faster, and maintained
FROM node:18-slim
```

### ❌ Running as root
```dockerfile
# 🚫 Default is root — security risk
ENTRYPOINT ["node", "server.js"]

# ✅ Use the built-in non-root user
USER node
ENTRYPOINT ["node", "server.js"]
```

### ❌ Not exposing/mapping ports
```bash
# 🚫 Container runs but you can't access it
docker run my-app

# ✅ Map the ports!
docker run -p 8000:8000 my-app
```

### ❌ Copying node_modules into the image
```dockerfile
# 🚫 Don't copy node_modules — it's OS-specific and bloated
COPY . .

# ✅ Copy only what you need, let npm install handle dependencies
COPY package*.json ./
RUN npm install
```

### ❌ No .dockerignore
```
# 🚫 Without .dockerignore, Docker sends EVERYTHING to the build daemon
# Including node_modules, .git, and test files

# ✅ Add a .dockerignore (just like .gitignore)
node_modules
.git
npm-debug.log
```

### ❌ Too many RUN layers
```dockerfile
# 🚫 Each RUN creates a new layer (bigger image)
RUN apt-get update
RUN apt-get install -y curl
RUN apt-get install -y nodejs

# ✅ Chain commands to reduce layers
RUN apt-get update && apt-get install -y curl nodejs
```

---

## What I Learned

1. **Always use official base images** — `node:18-slim` over `ubuntu` + manual installs. Smaller, faster, maintained.
2. **Layer caching is your friend** — Copy `package.json` before source code so dependency installs are cached.
3. **Never run as root** — Add `USER node` (or equivalent) to your Dockerfile.
4. **`.dockerignore` is not optional** — Without it, you're sending gigabytes of `node_modules` and `.git` to the build daemon.
5. **Multi-stage builds are worth learning** — Even for simple apps, they teach you to think about what actually needs to be in production.
6. **Docker Compose is how real apps work** — Single containers are for learning; Compose is for building.
7. **`docker exec -it <id> bash`** is your best debugging tool — Jump inside a running container and poke around.
8. **Healthchecks matter** — `depends_on` alone doesn't wait for a service to be _ready_, only _started_. Use `service_healthy`.

---

## 🗺️ Learning Roadmap

- [x] Write a basic Dockerfile
- [x] Optimize with official base images
- [x] Add `.dockerignore`
- [x] Explore **multi-stage builds** for smaller images
- [x] Learn **Docker Compose** for multi-container setups
- [ ] Set up **Docker + CI/CD** with GitHub Actions
- [ ] Dive into **Docker networking** deep dive
- [ ] Explore **Kubernetes** basics

---

## 🛠️ Tech Stack

- **Runtime:** Node.js 18
- **Framework:** Express.js 5
- **Containerization:** Docker & Docker Compose
- **Database:** PostgreSQL 16
- **Base Image:** `node:18-slim` (optimized from `ubuntu`)

---

## 📜 License

This project is licensed under the [MIT License](LICENSE) — feel free to learn from it, fork it, and build on it.

---

<p align="center">
  <i>Built while learning Docker 🐳 — because the best way to learn is to build and teach.</i>
</p>
