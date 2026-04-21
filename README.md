# 🐳 Docker — From Zero to Containerized

> **A hands-on guide to understanding Docker by actually building and containerizing a Node.js app.**

If you've ever heard "it works on my machine" — Docker is the fix. This repo is my learning journey with Docker, documented so **you** can follow along too.

---

## 📖 Table of Contents

- [What Even Is Docker?](#what-even-is-docker)
- [Key Concepts You Need to Know](#key-concepts-you-need-to-know)
- [Project Structure](#project-structure)
- [The Dockerfile — Line by Line](#the-dockerfile--line-by-line)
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
Docker/
└── test/
    ├── Dockerfile          # 🔧 Instructions to build the image
    ├── app.js              # 📦 Express app setup
    ├── server.js           # 🚀 Server entry point
    ├── package.json        # 📋 Node.js dependencies
    └── package-lock.json   # 🔒 Locked dependency versions
```

**What does the app do?**  
It's a simple Express.js server that responds with a JSON message on the root route (`/`). The app itself is intentionally simple — the focus here is on **how we containerize it**, not the app logic.

---

## The Dockerfile — Line by Line

This is where the magic happens. Let's break it down:

```dockerfile
# 1️⃣ Start with a base image
# We're using Ubuntu as our foundation — it's like choosing which OS to install
FROM ubuntu

# 2️⃣ Update the package manager
# Just like running "sudo apt update" on a fresh Ubuntu install
RUN apt-get update

# 3️⃣ Install curl (we need it to download Node.js)
# The -y flag auto-confirms the installation (no interactive prompts in Docker!)
RUN apt-get install -y curl

# 4️⃣ Add the Node.js 18 repository
# This tells Ubuntu WHERE to find Node.js packages
RUN curl -sL https://deb.nodesource.com/setup_18.x | bash -

# 5️⃣ Upgrade existing packages
RUN apt-get upgrade -y

# 6️⃣ Install Node.js (now available from the repo we added)
RUN apt-get install -y nodejs

# 7️⃣ Copy our project files into the container
# Format: COPY <from-your-machine> <to-inside-container>
COPY package.json package.json
COPY package-lock.json package-lock.json
COPY server.js server.js
COPY app.js app.js

# 8️⃣ Install Node.js dependencies
RUN npm install

# 9️⃣ Define the command that runs when the container starts
# ENTRYPOINT vs CMD — ENTRYPOINT can't be easily overridden, making it the "must-run" command
ENTRYPOINT [ "node", "server.js" ]
```

### 💡 Pro Tips from this Dockerfile

- **Why copy `package.json` before the source code?** Docker uses layer caching. If your source code changes but `package.json` doesn't, Docker skips re-running `npm install`. This makes rebuilds way faster.
- **Why `-y` in `apt-get install`?** Docker builds are non-interactive. Without `-y`, the build would hang waiting for you to type "yes."
- **ENTRYPOINT vs CMD?** Use `ENTRYPOINT` when you want the container to always run a specific command. Use `CMD` when you want to provide a default that can be overridden.

---

## How to Run This Yourself

### Prerequisites
- [Docker](https://docs.docker.com/get-docker/) installed on your machine

### Step 1: Clone this repo
```bash
git clone https://github.com/ShreyasUday/Docker-Learning.git
cd Docker-Learning/test
```

### Step 2: Build the Docker image
```bash
# The -t flag gives our image a name (tag)
# The . tells Docker to look for the Dockerfile in the current directory
docker build -t my-node-app .
```

You'll see Docker executing each step from the Dockerfile. First build takes a few minutes (downloading Ubuntu, Node.js, etc.). Subsequent builds are faster thanks to **layer caching**.

### Step 3: Run the container
```bash
# -p 8000:8000 maps port 8000 on YOUR machine to port 8000 INSIDE the container
# -d runs the container in "detached" mode (in the background)
docker run -d -p 8000:8000 my-node-app
```

### Step 4: Test it!
```bash
curl http://localhost:8000
# Output: {"message":"helleww"}
```

Or just open [http://localhost:8000](http://localhost:8000) in your browser. 🎉

---

## Useful Docker Commands

Here's a cheat sheet of commands I use all the time:

### 🔨 Building & Running

```bash
# Build an image from a Dockerfile
docker build -t <image-name> .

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

### ❌ Forgetting `-y` in apt-get install
```dockerfile
# 🚫 This will hang forever
RUN apt-get install curl

# ✅ Always use -y for non-interactive installs
RUN apt-get install -y curl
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
COPY package.json package.json
RUN npm install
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

1. **Docker isn't as scary as it looks** — Once you understand images, containers, and Dockerfiles, the rest clicks.
2. **Layer caching is your friend** — Structure your Dockerfile so that rarely-changing steps come first.
3. **Always use `.dockerignore`** — Just like `.gitignore`, it keeps unnecessary files out of your image.
4. **Start simple** — Don't try to learn Docker Compose, Kubernetes, and CI/CD all at once. Containerize one app first.
5. **`docker exec -it <id> bash`** is your best debugging tool — Jump inside a running container and poke around.

---

## 🗺️ What's Next?

- [ ] Add a `.dockerignore` file to optimize builds
- [ ] Explore **multi-stage builds** for smaller images
- [ ] Learn **Docker Compose** for multi-container setups
- [ ] Set up **Docker + CI/CD** with GitHub Actions
- [ ] Dive into **Docker networking** and **volumes**

---

## 🛠️ Tech Stack

- **Runtime:** Node.js 18
- **Framework:** Express.js 5
- **Containerization:** Docker
- **Base Image:** Ubuntu

---

<p align="center">
  <i>Built while learning Docker 🐳 — because the best way to learn is to build and teach.</i>
</p>
