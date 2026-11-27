<#
.SYNOPSIS
  AtmoShieldAI - Unified Full-Stack Verification Script (PowerShell)
.DESCRIPTION
  Runs 100% backend/frontend coverage, Ruff, Mypy, Bandit, Secret Scan, Repo Size gate,
  Playwright headless Chromium E2E tests, and AI Evaluations (100/100).
#>

$ErrorActionPreference = "Stop"
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "  AtmoShieldAI Quality Assurance & Verification Suite" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan

# 1. Secret Scan & Repo Size Check
Write-Host "`n[1/9] Executing Multi-Layer Secret Scan & Repo Size Check..." -ForegroundColor Yellow
python scripts/scan_secrets.py
if ($LASTEXITCODE -ne 0) { exit 1 }
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/verify_repo_size.ps1
if ($LASTEXITCODE -ne 0) { exit 1 }

# 2. Ruff Linting & Formatting Check
Write-Host "`n[2/9] Executing Ruff Format & Lint Check..." -ForegroundColor Yellow
python -m ruff format --check backend evals
if ($LASTEXITCODE -ne 0) { exit 1 }
python -m ruff check backend evals
if ($LASTEXITCODE -ne 0) { exit 1 }

# 3. Mypy Strict Typing
Write-Host "`n[3/9] Executing Mypy Strict Type Analysis..." -ForegroundColor Yellow
python -m mypy backend --strict --explicit-package-bases
if ($LASTEXITCODE -ne 0) { exit 1 }

# 4. Bandit Security SAST
Write-Host "`n[4/9] Executing Bandit AST Security Scan..." -ForegroundColor Yellow
python -m bandit -r backend/app -ll -ii
if ($LASTEXITCODE -ne 0) { exit 1 }

# 5. Pytest with 100% statement coverage
Write-Host "`n[5/9] Executing Pytest Test Suite (100% Coverage Gate)..." -ForegroundColor Yellow
python -m pytest backend/tests --cov=backend.app --cov-report=term-missing --cov-fail-under=100
if ($LASTEXITCODE -ne 0) { exit 1 }

# 6-8. Frontend Typecheck, Unit/Integration (100% Coverage), Build & Playwright E2E
Push-Location "frontend"
try {
    if (-not (Get-Command "npm" -ErrorAction SilentlyContinue) -and (Test-Path "C:\Program Files\nodejs")) {
        $env:PATH = "C:\Program Files\nodejs;" + $env:PATH
    }

    Write-Host "`n[6/9] Executing Frontend TypeScript & Unit/Integration 100% Coverage..." -ForegroundColor Yellow
    npm run typecheck
    if ($LASTEXITCODE -ne 0) { exit 1 }
    npm run test:unit
    if ($LASTEXITCODE -ne 0) { exit 1 }
    npm run test:integration
    if ($LASTEXITCODE -ne 0) { exit 1 }
    npm run test:coverage
    if ($LASTEXITCODE -ne 0) { exit 1 }

    Write-Host "`n[7/9] Executing Frontend Vite Production Build..." -ForegroundColor Yellow
    npm run build
    if ($LASTEXITCODE -ne 0) { exit 1 }

    Write-Host "`n[8/9] Executing Headless Playwright Chromium E2E Suite..." -ForegroundColor Yellow
    npm run test:e2e
    if ($LASTEXITCODE -ne 0) { exit 1 }
} finally {
    Pop-Location
}

# 9. AI Evaluation Suite (Score = 100)
Write-Host "`n[9/9] Executing AI Evaluation Suite (100/100 Gate)..." -ForegroundColor Yellow
python evals/run_evals.py
if ($LASTEXITCODE -ne 0) { exit 1 }

Write-Host "`n============================================================" -ForegroundColor Green
Write-Host "  [SUCCESS] All 9 AtmoShieldAI Quality Gates Passed 100%!" -ForegroundColor Green
Write-Host "============================================================" -ForegroundColor Green
exit 0
