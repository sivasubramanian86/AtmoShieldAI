# AtmoShieldAI Deployment & Cloud Run Operations Guide

## 1. Containerization Architecture

AtmoShieldAI employs an enterprise multi-stage Docker build producing a secure, minimal container image (~180MB) running as a non-privileged system user (`atmoshield:10001`).

```
+-----------------------------------------------------------+
| Stage 1: Frontend Asset Builder                           |
| Node.js 22-Alpine -> Vite 6 Build -> /dist SPA Bundle     |
+-----------------------------------------------------------+
                             |
                             v (static assets)
+-----------------------------------------------------------+
| Stage 2: Python Production Runtime                        |
| Python 3.12-Slim + Non-Root User (10001)                  |
| Uvicorn ASGI Server serving /api/v1 and mounted /gui      |
+-----------------------------------------------------------+
```

---

## 2. Environment Variables

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `ATMOSHIELD_ENV` | Optional | `production` | Environment tier (`development`, `staging`, `production`) |
| `ATMOSHIELD_PORT` | Optional | `8080` | Port for ASGI Uvicorn listener (Cloud Run standard) |
| `GEMINI_API_KEY` | Optional | `""` | Google Cloud Vertex AI / Gemini 2.5 API token |
| `ATMOSHIELD_STORAGE_PATH`| Optional | `/data/atmoshield.db` | Persistent SQLite/Litestream storage directory |
| `CORS_ORIGINS` | Optional | `["*"]` | Allowed web origins |

---

## 3. Local Docker Execution

```bash
# Build multi-stage container
docker build -t atmoshield-ai:latest .

# Run with container port mapping
docker run -d -p 8080:8080 \
  -e GEMINI_API_KEY="your-api-key" \
  --name atmoshield-container \
  atmoshield-ai:latest

# Verify health probe
curl http://localhost:8080/health
```

---

## 4. Google Cloud Run Serverless Deployment

Deploy using Google Cloud CLI:

```bash
# 1. Authenticate with Google Cloud
gcloud auth login
gcloud config set project YOUR_GCP_PROJECT_ID

# 2. Build and push image to Artifact Registry
gcloud artifacts repositories create atmoshield-repo \
    --repository-format=docker \
    --location=asia-south1 \
    --description="AtmoShieldAI Docker Repository"

gcloud builds submit --tag asia-south1-docker.pkg.dev/YOUR_GCP_PROJECT_ID/atmoshield-repo/atmoshield:latest .

# 3. Deploy to Cloud Run (Serverless, Auto-Scaling)
gcloud run deploy atmoshield-prod \
    --image asia-south1-docker.pkg.dev/YOUR_GCP_PROJECT_ID/atmoshield-repo/atmoshield:latest \
    --platform managed \
    --region asia-south1 \
    --allow-unauthenticated \
    --port 8080 \
    --memory 1Gi \
    --cpu 1 \
    --min-instances 0 \
    --max-instances 10 \
    --set-env-vars="ATMOSHIELD_ENV=production"
```

---

## 5. Production Observability & SLA

- **Health Endpoint:** `GET /health` responding `< 10ms`.
- **Zero-Downtime Rolling Deploys:** Cloud Run traffic shifting with zero cold-start failures.
- **Failover Mode:** Automatic physical simulation fallback if external LLM APIs face quota exhaustion (HTTP 429).
