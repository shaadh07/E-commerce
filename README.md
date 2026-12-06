
# Wogue — Full-Stack E-Commerce Platform

Wogue is a full-stack e-commerce web application built using Next.js, TypeScript, and Supabase, with Docker containerization, Kubernetes orchestration, and an automated CI/CD pipeline using GitHub Actions.

The project demonstrates modern web development, containerized application deployment, automated delivery, and scalable infrastructure.

## Live Demo

**Visit Website:** [https://wogue.vercel.app](https://wogue.vercel.app)

## Features

- Responsive e-commerce interface
- User registration and authentication
- Product browsing
- Shopping cart functionality
- Supabase database integration
- Server-side API routes
- Docker containerization
- Kubernetes orchestration
- Horizontal Pod Autoscaling
- Rolling updates
- Automated CI/CD pipeline
- Public cloud deployment

## Tech Stack

| Category | Technology |
|---|---|
| Frontend | Next.js, React |
| Language | TypeScript |
| Backend | Next.js API Routes |
| Database | PostgreSQL (Supabase) |
| Authentication | Supabase Auth |
| Runtime | Node.js |
| Containerization | Docker |
| Container Registry | Docker Hub |
| Orchestration | Kubernetes |
| CI/CD | GitHub Actions |
| Public Hosting | Vercel |
| Version Control | Git & GitHub |

## System Architecture

```mermaid
flowchart TD
    A[Developer] --> B[GitHub Repository]
    B --> C[GitHub Actions]
    B --> D[Vercel]
    C --> E[Docker Image Build]
    E --> F[Docker Hub]
    F --> G[Local Kubernetes Cluster]
    G --> H[Wogue Pods]
    G --> I[Horizontal Pod Autoscaler]
    H --> J[Supabase]
    D --> J
    K[Public Users] --> D
```

## DevOps Implementation

### Docker

- Multi-stage Docker build
- Node.js 24 slim base image
- Optimized Next.js standalone production build
- Non-root container execution
- Production-ready container configuration
- Docker Hub image versioning

Docker Hub Repository: [shaaad/wogue](https://hub.docker.com/r/shaaad/wogue)

### Kubernetes

The application is deployed to a local Kubernetes cluster using Docker Desktop.

| Configuration | Details |
|---|---|
| Deployment | wogue-deployment |
| Service | wogue-service |
| Service Type | ClusterIP |
| Container Port | 3000 |
| Service Port | 80 |
| Minimum Replicas | 2 |
| Maximum Replicas | 4 |
| CPU Scaling Target | 70% |
| Deployment Strategy | RollingUpdate |
| Revision History Limit | 5 |

Additional Kubernetes configurations include:

- CPU and memory resource requests and limits
- Readiness and liveness probes
- Horizontal Pod Autoscaling (HPA)
- Kubernetes Secrets
- Private container registry authentication
- Rolling deployment updates

### CI/CD Pipeline

GitHub Actions automates the build and deployment process whenever changes are pushed to the main branch.

```mermaid
flowchart TD
    A[Push to main] --> B[GitHub Actions]
    B --> C[Build Docker Image]
    C --> D[Tag Docker Image]
    D --> E[Push to Docker Hub]
    E --> F[Self-hosted Runner]
    F --> G[Update Kubernetes Deployment]
    G --> H[Verify Rollout]
```

Docker images are tagged with:

- Latest
- Git commit SHA

The self-hosted runner enables automated deployment to the local Kubernetes cluster.

### Public Cloud Deployment

The application is publicly hosted on Vercel with Supabase providing database and authentication services.

Vercel deployment operates independently of the local Kubernetes cluster, allowing users to access the application even when the development machine is offline.

## Project Structure

```text
wogue/
├── .github/
│   └── workflows/
│       └── ci-cd.yml
├── k8s/
│   ├── deployment.yaml
│   ├── service.yaml
│   ├── hpa.yaml
│   └── metrics-server-patch.yaml
├── public/
├── src/
├── supabase/
├── Dockerfile
├── .dockerignore
├── compose.yaml
├── next.config.ts
├── package.json
├── tsconfig.json
└── README.md
```

## Getting Started

### Prerequisites

- Node.js
- npm
- Git
- Supabase account
- Docker (optional)
- Kubernetes (optional)

### 1. Clone the Repository

```bash
git clone https://github.com/shaadh07/E-commerce.git
cd E-commerce
```

### 2. Install Dependencies

```bash
npm ci
```

### 3. Configure Environment Variables

Create a `.env.local` file in the project root.

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_publishable_key
```

Configure the corresponding Supabase database schema, authentication settings, and access policies.

Never commit private credentials or service role keys to version control.

### 4. Start the Development Server

```bash
npm run dev
```

Open http://localhost:3000 in your browser.

### 5. Create a Production Build

```bash
npm run build
npm start
```

## Running with Docker

Pull the published Docker image:

```bash
docker pull shaaad/wogue:latest
```

Run the container:

```bash
docker run -p 3000:3000 --env-file .env.local shaaad/wogue:latest
```

Registry authentication may be required.

Open http://localhost:3000.

## Running with Kubernetes

Ensure your Kubernetes cluster, Metrics Server, application secrets, and registry credentials are configured.

Apply the Kubernetes manifests:

```bash
kubectl apply -f k8s/deployment.yaml
kubectl apply -f k8s/service.yaml
kubectl apply -f k8s/hpa.yaml
```

Verify the deployment:

```bash
kubectl get pods
kubectl get deployments
kubectl get services
kubectl get hpa
```

Access the application locally:

```bash
kubectl port-forward service/wogue-service 8080:80
```

Open http://localhost:8080.

## Security Practices

- Environment-based credential management
- GitHub Actions Secrets
- Kubernetes Secrets
- Non-root Docker container execution
- Private registry authentication
- Separation of local and public deployment environments

## Project Objectives

- Build a modern full-stack e-commerce application.
- Implement authentication and database integration.
- Containerize applications using Docker.
- Implement scalable Kubernetes deployments.
- Automate software delivery using GitHub Actions.
- Understand production deployment and infrastructure management.

## Author

Developed by [shaadh07](https://github.com/shaadh07).

---

If you find this project interesting, consider giving the repository a star.
