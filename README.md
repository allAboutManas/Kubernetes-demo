# Kubernetes Orchestration — Simple Demo

## What is Orchestration?

Imagine you have a website. One day your server crashes at 3 AM. Nobody is awake to restart it. Your site stays down until morning.

**Orchestration solves this.** You tell Kubernetes: *"I want 3 copies of my app running at all times."*

If one crashes, Kubernetes sees only 2 are running, so it automatically starts a new one. If traffic spikes, you can tell it to add more copies. If a machine dies, it moves the app to a healthy machine.

**That's orchestration — you declare what you want, Kubernetes makes it happen and keeps it that way.**

---

## What This Demo Does

It's a single Node.js app that shows a visit counter. We deploy 3 copies of it using Kubernetes.

```
User → http://localhost:30080 → K8s Service → picks one of 3 app copies → responds
                ↑                                       ┌──────────┐
            NodePort                                ┌──→│  App Pod │
            (door to                                  │   └──────────┘
           the outside)    ┌──────────────────┐       │   ┌──────────┐
                           │   K8s Service     │───────┼──→│  App Pod │
                           │ (internal router) │       │   └──────────┘
                           └──────────────────┘       │   ┌──────────┐
                                                      └──→│  App Pod │
                                                          └──────────┘
```

---

## Prerequisites — What You Need

Install these 3 tools:

### 1. Docker
Docker turns your app into a portable box (container). No matter where you run it, it works the same.
```bash
# macOS
brew install --cask docker
# Open Docker Desktop from Applications
docker --version   # should show Docker version 24+

# Linux (Ubuntu)
sudo apt update && sudo apt install docker.io
sudo usermod -aG docker $USER
# Log out and back in
docker --version

# Windows
# Download Docker Desktop from https://docs.docker.com/desktop/
```

### 2. kubectl
kubectl is how you talk to Kubernetes — it's like a remote control.
```bash
# macOS
brew install kubectl

# Linux
curl -LO "https://dl.k8s.io/release/$(curl -L -s https://dl.k8s.io/release/stable.txt)/bin/linux/amd64/kubectl"
sudo install -o root -g root -m 0755 kubectl /usr/local/bin/kubectl

# Verify
kubectl version --client
```

### 3. Minikube
Minikube runs a real Kubernetes cluster on your laptop — free, no cloud needed.
```bash
# macOS
brew install minikube

# Linux
curl -LO https://storage.googleapis.com/minikube/releases/latest/minikube-linux-amd64
sudo install minikube-linux-amd64 /usr/local/bin/minikube

# Verify
minikube version
```

---

## Step 1 — Start Kubernetes on Your Machine

```bash
minikube start
```

This creates a single-node Kubernetes cluster on your laptop. Wait for `Done! kubectl is now configured`.

---

## Step 2 — Build the App into a Container

```bash
eval $(minikube docker-env)    # Tell Docker to build images inside minikube
docker build -t myapp:latest . # Build the container image
```

**What `eval $(minikube docker-env)` does:** Instead of building the image on your host machine, it builds directly inside the minikube VM. This way Kubernetes can find the image without needing a registry.

---

## Step 3 — Deploy to Kubernetes

```bash
kubectl apply -f k8s/deployment.yaml
```

This command reads the YAML file and tells Kubernetes: *"Create a Deployment with 3 copies, and a Service to expose them."*

**What's happening:**
- Kubernetes reads your declaration
- It creates 3 pods (each running your app)
- It creates a Service that routes traffic to those pods
- It exposes port 30080 so you can access it from outside

---

## Step 4 — See It Running

```bash
# Check all pods are up
kubectl get pods

# Check the service
kubectl get svc

# Open the app
minikube service myapp-service
# → Opens http://192.168.49.2:30080 in your browser
```

Or manually visit: `http://$(minikube ip):30080`

---

## Step 5 — Watch Orchestration in Action

### 5.1 Self-healing — Kill a pod and watch it come back

```bash
# Open two terminals.
# Terminal 1: Watch pods
kubectl get pods -w

# Terminal 2: Delete a pod
kubectl delete pod -l app=myapp
```

**What you'll see:** The pod gets deleted → Kubernetes notices 3 replicas are no longer running → It immediately starts a new one. The visit counter resets on that pod (it's per-pod), but the service keeps working because the other 2 pods still handle requests.

### 5.2 Scaling — Add and remove copies

```bash
# Scale up to 5 copies
kubectl scale deployment myapp --replicas=5
kubectl get pods   # Now you have 5 pods!

# Scale down to 1 copy
kubectl scale deployment myapp --replicas=1
kubectl get pods   # Back to 1 pod
```

### 5.3 Rolling update — Change the app without downtime

```bash
# Make a code change (edit app.js — change the greeting message)
# Then rebuild and redeploy:
docker build -t myapp:latest .
kubectl rollout restart deployment myapp

# Watch the update happen:
kubectl rollout status deployment myapp
```

Kubernetes doesn't shut down all pods at once. It starts new pods with the updated code, then gradually removes old ones — so users never see downtime.

---

## Step 6 — Clean Up

```bash
kubectl delete -f k8s/deployment.yaml   # Remove the app from K8s
minikube stop                            # Shut down the cluster
```

---

## What You Just Learned

| Concept | What it means in plain English |
|---------|-------------------------------|
| **Container** | A box with your app and everything it needs to run |
| **Pod** | Kubernetes wraps your container in a pod — it's the smallest thing K8s manages |
| **Deployment** | Tells K8s: "run N copies of this pod, and if one dies, restart it" |
| **Service** | Gives your pods a stable address. Even if pods come and go, the service address stays the same. |
| **Orchestration** | You say **what** you want (3 copies, always running, on port 30080). K8s figures out **how** to make it happen — and keeps it that way. |

---

## The Two Files That Make This Work

### `Dockerfile` — tells Docker how to package your app
```dockerfile
FROM node:20-alpine          # Start with a small Node.js image
COPY . /app                  # Copy our code in
RUN npm install              # Install dependencies
CMD ["node", "app.js"]       # Run the app
```

### `k8s/deployment.yaml` — tells Kubernetes what to run
```yaml
# Deployment: I want 3 copies of my app, always.
replicas: 3
containers:
  - image: myapp:latest
    ports:
      - containerPort: 3000

# Service: Expose those copies on port 30080.
type: NodePort
ports:
  - nodePort: 30080
```

That's it. **Two files** is all you need to orchestrate an app on Kubernetes.
