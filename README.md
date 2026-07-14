# AI Task Processing Platform

This repository contains a full-stack AI task processing platform built with MongoDB, Express, React, Node.js, Redis, a Python background worker, Docker, Kubernetes, Argo CD, and CI/CD support.

## Features
- JWT-based authentication with bcrypt password hashing
- MongoDB-backed task storage and history
- Redis queue for asynchronous task processing
- Python worker that updates tasks from pending to running to success or failed
- Dockerfiles for frontend, backend, and worker
- Docker Compose for local development
- Kubernetes manifests for namespace, deployments, services, ingress, configmaps, secrets, probes, and resource requests/limits
- GitHub Actions CI/CD workflow for build, test, image push, and infra tag updates

## Local development
```bash
docker compose up --build
```

Then open:
- Frontend: http://localhost:3000
- Backend: http://localhost:5000

## Redis usage
- For local development, Redis can run locally or through Docker Compose.
- For production-style deployment, set `REDIS_URL` to your managed Redis endpoint such as Amazon ElastiCache.
- The app reads `REDIS_URL` from the environment, so no code change is required when switching between local Redis and managed Redis.

## Deployment notes
- The Kubernetes manifests live in [infra/k8s](infra/k8s).
- A separate infrastructure repository structure is included in [infra-repo](infra-repo).
- Argo CD can point to that infrastructure repository for GitOps-based deployment.

Render quick-deploy
-------------------
You can deploy the backend and worker to Render quickly using the included `render.yaml` manifest. Steps:

1. Go to https://render.com and create or sign in to your account.
2. Connect your GitHub account and grant Render access to this repository.
3. In Render, choose "Import from repo" and select this repository. Render will detect the services in `render.yaml`.
4. For each service (`ai-task-backend` and `ai-task-worker`) set the following environment variables in the Render dashboard (do not commit secrets to the repo):
	- `MONGO_URI` — your MongoDB connection string
	- `REDIS_URL` — your Redis connection string
	- `JWT_SECRET` — a secret string for signing JWTs
5. Start the services. Render will build the Docker images and deploy the services.

Notes:
- The `render.yaml` file intentionally omits secret values. Add them in Render's service settings.
- After deploy, update the frontend `VITE_API_URL` environment variable (in your GitHub Pages build or other frontend host) to point to the backend public URL.
