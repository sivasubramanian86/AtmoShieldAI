# AtmoShieldAI Deployment & Cloud Operations Guide

## 1. Containerization & Hosting Architecture

AtmoShieldAI supports two complementary Google Cloud deployment modes:
1. **Google Cloud Run (Full-Stack Container):** Multi-stage Docker image serving FastAPI ASGI (`/api/v1`, `/health`, `/docs`) and the compiled React SPA (`/gui`).
2. **Firebase Hosting + Cloud Run API Proxy:** Firebase Hosting serves `frontend/dist` at `/` over global CDN and rewrites `/api/**`, `/health`, `/docs`, and `/openapi.json` to the `atmoshield-ai` Cloud Run service (`asia-south1`).

```
+-----------------------------------------------------------+
| Stage 1: Frontend Asset Builder                           |
| Node.js 22-Alpine -> Vite 6 Build -> /dist SPA Bundle     |
+-----------------------------------------------------------+
                             |
                             v (static assets)
+-----------------------------------------------------------+
| Stage 2: Python Production Runtime                        |
| Python 3.12-Slim + Non-Root User (atmoshield)             |
| Uvicorn ASGI Server (--workers 1, SQLite WAL /tmp)        |
+-----------------------------------------------------------+
```

---

## 2. Environment Variables

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `ENVIRONMENT` | Optional | `development` (`production` in container) | Runtime tier (`development`, `test`, `production`) |
| `PORT` | Optional | `8080` | ASGI listening port (Cloud Run standard) |
| `USE_VERTEX_AI` | Recommended | `true` | Enforces Vertex AI Enterprise Platform with ADC/WIF |
| `GOOGLE_CLOUD_PROJECT` | Required (Prod) | `genai-apac-2026-491004` | GCP Project ID for Vertex AI & Secret Manager |
| `GOOGLE_CLOUD_LOCATION` | Optional | `us-central1` | Vertex AI region for Gemini 2.5 & Live Audio |
| `DATABASE_URL` | Optional | `sqlite+aiosqlite:///./atmoshield.db` (`sqlite+aiosqlite:////tmp/atmoshield.db` on Cloud Run) | Async SQLite persistence URI |
| `CORS_ORIGINS` | Optional | Localhost dev URLs | Explicit allowed origins |
| `CORS_ORIGIN_REGEX` | Optional | `https://[a-z0-9-]+\.(web\.app\|firebaseapp\.com\|run\.app)$` | Allowed Firebase Hosting and Cloud Run origins |
| `GOOGLE_AIR_QUALITY_API_KEY` | Optional | `""` | Google Maps Air Quality API key (falls back to WAQI / diurnal physics) |

---

## 3. Ignore & Build Hygiene

- **`.gcloudignore`**: Excludes `.git/`, `.github/`, `.agent_state/`, `.projectmem/`, `backend/tests/`, `evals/`, `docs/`, `scripts/`, local SQLite files, caches, `node_modules/`, and secrets from Cloud Build context uploads.
- **`.dockerignore`**: Excludes VCS metadata, caches, tests, docs, local `.env*`, and credentials from Docker build contexts.

---

## 4. Google Cloud Run Deployment

```powershell
# Windows PowerShell
.\scripts\deploy_cloudrun.ps1 -ProjectId genai-apac-2026-491004 -Region asia-south1
```

```bash
# Linux / macOS
./scripts/deploy_cloudrun.sh genai-apac-2026-491004 asia-south1 atmoshield-ai
```

---

## 5. Firebase Hosting Deployment

`firebase.json` and `.firebaserc` configure global CDN hosting with OWASP security headers and Cloud Run rewrites:

```bash
cd frontend && npm run build && cd ..
npx -y firebase-tools@latest deploy --only hosting
```

---

## 6. Production Observability & SLA

- **Health Endpoint:** `GET /health` responding `< 10ms`.
- **Failover Cascade:** Vertex AI Gemini -> Candidate Fallback -> Deterministic Physics / `gTTS` Audio (Tier 4).
- **Security Headers:** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`.
