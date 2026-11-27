#!/usr/bin/env bash
# ==============================================================================
# AtmoShieldAI - Unified Full-Stack Verification Script (Bash)
# Enforces 100% test coverage, Ruff linting, Mypy typing, Bandit SAST, and Vite build
# ==============================================================================
set -euo pipefail

echo -e "\033[1;36m============================================================\033[0m"
echo -e "\033[1;36m  AtmoShieldAI Quality Assurance & Verification Suite      \033[0m"
echo -e "\033[1;36m============================================================\033[0m"

# 1. Pytest Coverage Gate
echo -e "\n\033[1;33m[1/5] Executing Pytest Test Suite (100% Coverage Gate)...\033[0m"
python -m pytest backend/tests --cov=backend.app --cov-report=term-missing --cov-fail-under=100

# 2. Ruff Linter
echo -e "\n\033[1;33m[2/5] Executing Ruff Linter Check...\033[0m"
python -m ruff check backend

# 3. Mypy Strict Type Analysis
echo -e "\n\033[1;33m[3/5] Executing Mypy Strict Type Analysis...\033[0m"
python -m mypy backend --strict --explicit-package-bases

# 4. Bandit Security Scan
echo -e "\n\033[1;33m[4/5] Executing Bandit AST Security Scan...\033[0m"
python -m bandit -r backend/app -ll -ii

# 5. Frontend Tests & Build
echo -e "\n\033[1;33m[5/6] Executing Frontend 100% Coverage & Production Build...\033[0m"
cd frontend
npx tsc --noEmit
npm run test:coverage
npm run build
cd ..

# 6. AI Evaluation Suite
echo -e "\n\033[1;33m[6/6] Executing AI Evaluation Suite (100/100 Gate)...\033[0m"
python evals/run_evals.py

echo -e "\n\033[1;32m============================================================\033[0m"
echo -e "\033[1;32m  [SUCCESS] All 6 AtmoShieldAI Quality Gates Passed 100%!  \033[0m"
echo -e "\033[1;32m============================================================\033[0m"
