<#
.SYNOPSIS
  AtmoShieldAI - Unified Full-Stack Verification Script (PowerShell)
.DESCRIPTION
  Runs 100% test coverage, Ruff linting, Mypy strict typing, Bandit SAST, Vitest frontend tests, and Vite production build.
#>

$ErrorActionPreference = "Stop"
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "  AtmoShieldAI Quality Assurance & Verification Suite" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan

# 1. Pytest with 100% statement coverage requirement
Write-Host "`n[1/6] Executing Pytest Test Suite (100% Coverage Gate)..." -ForegroundColor Yellow
python -m pytest backend/tests --cov=backend.app --cov-report=term-missing --cov-fail-under=100
if ($LASTEXITCODE -ne 0) {
    Write-Host "[FAIL] Pytest failed or coverage below 100%." -ForegroundColor Red
    exit 1
}

# 2. Ruff Linting Check
Write-Host "`n[2/6] Executing Ruff Linter Check..." -ForegroundColor Yellow
python -m ruff check backend
if ($LASTEXITCODE -ne 0) {
    Write-Host "[FAIL] Ruff linting errors detected." -ForegroundColor Red
    exit 1
}

# 3. Mypy Strict Typing
Write-Host "`n[3/6] Executing Mypy Strict Type Analysis..." -ForegroundColor Yellow
python -m mypy backend --strict --explicit-package-bases
if ($LASTEXITCODE -ne 0) {
    Write-Host "[FAIL] Mypy strict typing violations found." -ForegroundColor Red
    exit 1
}

# 4. Bandit Security SAST
Write-Host "`n[4/6] Executing Bandit AST Security Scan..." -ForegroundColor Yellow
python -m bandit -r backend/app -ll -ii
if ($LASTEXITCODE -ne 0) {
    Write-Host "[FAIL] Bandit detected security vulnerabilities." -ForegroundColor Red
    exit 1
}

# 5. Frontend Unit & Integration Tests (Vitest)
Write-Host "`n[5/6] Executing Frontend Vitest Testing Suite..." -ForegroundColor Yellow
Push-Location "frontend"
try {
    $cmd = Get-Command "npm.cmd" -ErrorAction SilentlyContinue
    $npmCmd = if ($cmd) { $cmd.Source } else { $null }
    if (-not $npmCmd -and (Test-Path "C:\Program Files\nodejs\npm.cmd")) {
        $npmCmd = "C:\Program Files\nodejs\npm.cmd"
    }
    if (-not $npmCmd) {
        $npmCmd = "npm"
    }
    & $npmCmd run test:coverage
    if ($LASTEXITCODE -ne 0) {
        Write-Host "[FAIL] Frontend Vitest tests or 100% coverage gate failed." -ForegroundColor Red
        exit 1
    }

    # 6. Frontend TypeScript & Vite Production Build
    Write-Host "`n[6/7] Executing Frontend Production Build..." -ForegroundColor Yellow
    & $npmCmd run build
    if ($LASTEXITCODE -ne 0) {
        Write-Host "[FAIL] Frontend build failed." -ForegroundColor Red
        exit 1
    }
} finally {
    Pop-Location
}

# 7. AI Evaluation Suite (Score = 100)
Write-Host "`n[7/7] Executing AI Evaluation Suite (100/100 Gate)..." -ForegroundColor Yellow
python evals/run_evals.py
if ($LASTEXITCODE -ne 0) {
    Write-Host "[FAIL] AI Evaluation score below 100." -ForegroundColor Red
    exit 1
}

Write-Host "`n============================================================" -ForegroundColor Green
Write-Host "  [SUCCESS] All 7 AtmoShieldAI Quality Gates Passed 100%!" -ForegroundColor Green
Write-Host "============================================================" -ForegroundColor Green
exit 0
