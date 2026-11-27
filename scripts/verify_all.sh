#!/usr/bin/env bash
# ==============================================================================
# AtmoShieldAI - Unified Full-Stack Verification Script (Bash)
# Enforces 100% coverage, Ruff, Mypy, Bandit, Secret Scan, Vite build & Playwright E2E
# ==============================================================================
set -euo pipefail

echo -e "\033[1;36m============================================================\033[0m"
echo -e "\033[1;36m  AtmoShieldAI Quality Assurance & Verification Suite      \033[0m"
echo -e "\033[1;36m============================================================\033[0m"

echo -e "\n\033[1;33m[1/9] Executing Secret Scan...\033[0m"
python scripts/scan_secrets.py

echo -e "\n\033[1;33m[2/9] Executing Ruff Format & Lint Check...\033[0m"
python -m ruff format --check backend evals
python -m ruff check backend evals

echo -e "\n\033[1;33m[3/9] Executing Mypy Strict Type Analysis...\033[0m"
python -m mypy backend --strict --explicit-package-bases

echo -e "\n\033[1;33m[4/9] Executing Bandit AST Security Scan...\033[0m"
python -m bandit -r backend/app -ll -ii

echo -e "\n\033[1;33m[5/9] Executing Pytest Test Suite (100% Coverage Gate)...\033[0m"
python -m pytest backend/tests --cov=backend.app --cov-report=term-missing --cov-fail-under=100

echo -e "\n\033[1;33m[6-8/9] Executing Frontend Unit, Integration, 100% Coverage, Build & Playwright E2E...\033[0m"
cd frontend
npm run typecheck
npm run test:unit
npm run test:integration
npm run test:coverage
npm run build
npm run test:e2e
cd ..

echo -e "\n\033[1;33m[9/9] Executing AI Evaluation Suite (100/100 Gate)...\033[0m"
python evals/run_evals.py

echo -e "\n\033[1;32m============================================================\033[0m"
echo -e "\033[1;32m  [SUCCESS] All 9 AtmoShieldAI Quality Gates Passed 100%!  \033[0m"
echo -e "\033[1;32m============================================================\033[0m"
