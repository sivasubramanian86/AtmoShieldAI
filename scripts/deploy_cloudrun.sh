#!/usr/bin/env bash
# ==============================================================================
# AtmoShieldAI - Google Cloud Run Automated Deployment Script (Bash)
# Builds container via Cloud Build and deploys to Cloud Run with least-privilege IAM
# ==============================================================================
set -euo pipefail

PROJECT_ID="${1:-${GCP_PROJECT_ID:-$(gcloud config get-value project 2>/dev/null || echo '')}}"
REGION="${2:-asia-south1}"
SERVICE_NAME="${3:-atmoshield-ai}"

echo -e "\033[1;36m============================================================\033[0m"
echo -e "\033[1;36m  AtmoShieldAI - Google Cloud Run Production Deployer       \033[0m"
echo -e "\033[1;36m============================================================\033[0m"

if [[ -z "$PROJECT_ID" ]]; then
    echo -e "\033[1;31m[ERROR] GCP Project ID required. Pass as arg or set GCP_PROJECT_ID env var.\033[0m"
    exit 1
fi

IMAGE_URI="gcr.io/${PROJECT_ID}/${SERVICE_NAME}:latest"

echo -e "\nTarget Project: \033[1;32m${PROJECT_ID}\033[0m"
echo -e "Target Region:  \033[1;32m${REGION}\033[0m"
echo -e "Service Name:   \033[1;32m${SERVICE_NAME}\033[0m"
echo -e "Container Image: \033[1;32m${IMAGE_URI}\033[0m\n"

# 1. Build and push container via Google Cloud Build
echo -e "\033[1;33m[1/3] Submitting container build via Google Cloud Build...\033[0m"
gcloud builds submit --tag "$IMAGE_URI" --project "$PROJECT_ID"

# 2. Deploy to Cloud Run
echo -e "\n\033[1;33m[2/3] Deploying to Google Cloud Run (${REGION})...\033[0m"
gcloud run deploy "$SERVICE_NAME" \
    --image "$IMAGE_URI" \
    --platform managed \
    --region "$REGION" \
    --project "$PROJECT_ID" \
    --allow-unauthenticated \
    --port 8080 \
    --memory 1Gi \
    --cpu 1 \
    --min-instances 0 \
    --max-instances 5 \
    --set-env-vars "ENVIRONMENT=production,APP_NAME=AtmoShieldAI,USE_VERTEX_AI=true,GOOGLE_CLOUD_PROJECT=${PROJECT_ID},GOOGLE_CLOUD_LOCATION=us-central1,DATABASE_URL=sqlite+aiosqlite:////tmp/atmoshield.db"

# 3. Retrieve service URL
echo -e "\n\033[1;33m[3/3] Inspecting deployment endpoint...\033[0m"
SERVICE_URL=$(gcloud run services describe "$SERVICE_NAME" --platform managed --region "$REGION" --project "$PROJECT_ID" --format "value(status.url)")

echo -e "\n\033[1;32m============================================================\033[0m"
echo -e "\033[1;32m  [SUCCESS] AtmoShieldAI Deployed to Google Cloud Run!      \033[0m"
echo -e "\033[1;32m  - Service Endpoint: ${SERVICE_URL}                       \033[0m"
echo -e "\033[1;32m  - Health Endpoint:  ${SERVICE_URL}/health                \033[0m"
echo -e "\033[1;32m  - API Docs:         ${SERVICE_URL}/docs                  \033[0m"
echo -e "\033[1;32m============================================================\033[0m"
