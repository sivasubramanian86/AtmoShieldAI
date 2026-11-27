# ==============================================================================
# AtmoShieldAI - Production Multi-Stage Containerfile
# Stage 1: Compile React + Vite + Tailwind CSS SPA
# Stage 2: Hardened Python 3.12 ASGI Runtime (FastAPI + Multi-Agent Physics Swarm)
# ==============================================================================

# ------------------------------------------------------------------------------
# Stage 1: Frontend SPA Builder
# ------------------------------------------------------------------------------
FROM node:22-alpine AS frontend-builder

WORKDIR /build

# Copy dependency manifests
COPY frontend/package*.json ./

# Install exact dependencies
RUN npm ci --prefer-offline --no-audit

# Copy frontend source tree
COPY frontend/ ./

# Compile production bundle to /build/dist
RUN npm run build

# ------------------------------------------------------------------------------
# Stage 2: Hardened Python Runtime
# ------------------------------------------------------------------------------
FROM python:3.12-slim AS runtime

# Prevent Python from writing .pyc files and buffer stdout
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    ENVIRONMENT=production \
    PORT=8080

WORKDIR /app

# Install security updates and curl for container health check
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# Install Python requirements
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

# Copy backend application source
COPY backend/ ./backend/

# Copy compiled frontend SPA from Stage 1 into /app/frontend/dist
COPY --from=frontend-builder /build/dist ./frontend/dist

# Create unprivileged application user
RUN groupadd -r atmoshield && useradd -r -g atmoshield -s /bin/false -d /app atmoshield \
    && mkdir -p /app/data \
    && chown -R atmoshield:atmoshield /app

# Switch to non-root user
USER atmoshield

# Cloud Run / Container exposed port
EXPOSE 8080

# Health check probe
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
    CMD curl -f http://127.0.0.1:8080/health || exit 1

# Production ASGI entrypoint (single worker per container for safe SQLite WAL concurrency; Cloud Run scales horizontally)
CMD ["python", "-m", "uvicorn", "backend.app.main:app", "--host", "0.0.0.0", "--port", "8080", "--workers", "1"]
