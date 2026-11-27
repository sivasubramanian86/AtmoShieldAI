<#
.SYNOPSIS
  AtmoShieldAI - Google Cloud Run Automated Deployment Script (PowerShell)
.PARAMETER ProjectId
  Google Cloud Project ID
.PARAMETER Region
  GCP deployment region (default: asia-south1)
.PARAMETER ServiceName
  Cloud Run service identifier (default: atmoshield-ai)
#>

param(
    [Parameter(Mandatory=$false)]
    [string]$ProjectId = $env:GCP_PROJECT_ID,

    [Parameter(Mandatory=$false)]
    [string]$Region = "asia-south1",

    [Parameter(Mandatory=$false)]
    [string]$ServiceName = "atmoshield-ai"
)

$ErrorActionPreference = "Stop"

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "  AtmoShieldAI - Google Cloud Run Production Deployer       " -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan

if (-not $ProjectId) {
    $ProjectId = (gcloud config get-value project 2>$null)
}

if (-not $ProjectId) {
    Write-Host "[ERROR] GCP Project ID is required. Pass -ProjectId <id> or set GCP_PROJECT_ID env var." -ForegroundColor Red
    exit 1
}

$imageUri = "gcr.io/$ProjectId/$ServiceName`:latest"

Write-Host "`nTarget Project: $ProjectId" -ForegroundColor Green
Write-Host "Target Region:  $Region" -ForegroundColor Green
Write-Host "Service Name:   $ServiceName" -ForegroundColor Green
Write-Host "Container Image: $imageUri`n" -ForegroundColor Green

# 1. Build and push image with Cloud Build
Write-Host "[1/3] Submitting container build via Google Cloud Build..." -ForegroundColor Yellow
gcloud builds submit --tag $imageUri --project $ProjectId
if ($LASTEXITCODE -ne 0) {
    Write-Host "[FAIL] Container build failed." -ForegroundColor Red
    exit 1
}

# 2. Deploy to Cloud Run
Write-Host "`n[2/3] Deploying to Cloud Run ($Region)..." -ForegroundColor Yellow
gcloud run deploy $ServiceName `
    --image $imageUri `
    --platform managed `
    --region $Region `
    --project $ProjectId `
    --allow-unauthenticated `
    --port 8080 `
    --memory 1Gi `
    --cpu 1 `
    --min-instances 0 `
    --max-instances 5 `
    --set-env-vars "ENVIRONMENT=production,APP_NAME=AtmoShieldAI,USE_VERTEX_AI=true,GOOGLE_CLOUD_PROJECT=$ProjectId,GOOGLE_CLOUD_LOCATION=us-central1,DATABASE_URL=sqlite+aiosqlite:////tmp/atmoshield.db"

if ($LASTEXITCODE -ne 0) {
    Write-Host "[FAIL] Cloud Run deployment failed." -ForegroundColor Red
    exit 1
}

# 3. Retrieve service URL
Write-Host "`n[3/3] Inspecting deployment endpoint..." -ForegroundColor Yellow
$serviceUrl = (gcloud run services describe $ServiceName --platform managed --region $Region --project $ProjectId --format "value(status.url)")

Write-Host "`n============================================================" -ForegroundColor Green
Write-Host "  [SUCCESS] AtmoShieldAI Deployed to Google Cloud Run!" -ForegroundColor Green
Write-Host "  - Service Endpoint: $serviceUrl" -ForegroundColor Green
Write-Host "  - Health Endpoint:  $serviceUrl/health" -ForegroundColor Green
Write-Host "  - API Docs:         $serviceUrl/docs" -ForegroundColor Green
Write-Host "============================================================" -ForegroundColor Green
