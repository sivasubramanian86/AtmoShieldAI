# Testing Strategy & Verification Pyramid — AtmoShieldAI

AtmoShieldAI enforces a multi-tier testing pyramid across Python FastAPI (`backend/tests/`) and React/TypeScript (`frontend/src/test/` + `frontend/e2e/`) with strict 100% statement/line/function coverage and live headless Chromium verification.

---

## 1. Execution Commands

```bash
# Backend checks (format, lint, strict typing, SAST, secret scan, 100% coverage, evals)
python -m ruff format --check backend evals
python -m ruff check backend evals
python -m mypy backend --strict --explicit-package-bases
python -m bandit -r backend/app -ll -ii
python scripts/scan_secrets.py
python -m pytest backend/tests --cov=backend.app --cov-report=term-missing --cov-fail-under=100
python evals/run_evals.py

# Frontend unit, integration, 100% coverage, production build & Playwright Chromium E2E
cd frontend
npm run typecheck
npm run test:unit
npm run test:integration
npm run test:coverage
npm run build
npm run test:e2e
```

---

## 2. Test Pyramid Breakdown

| Tier | Location | Scope | Gate |
| :--- | :--- | :--- | :--- |
| **Backend Unit** | `backend/tests/unit/` | ICRP lung dosage, Berkeley Earth cigarette equivalence, GPS bounds, RAG retrieval, Model Armor security, hologram prompts, Pydantic models | 100% coverage (`--cov-fail-under=100`) |
| **Backend Integration** | `backend/tests/integration/` | Multi-agent ADK mesh, SQLite/Firestore persistence, diurnal telemetry trajectories | 100% coverage |
| **Backend E2E** | `backend/tests/e2e/` | Full ASGI REST API workflows across telemetry, family, routines, IAQ, impact, hologram chat | 100% coverage |
| **AI Evaluation** | `evals/` (`run_evals.py`, `eval_cases.json`) | Physics grounding, RAG retrieval, agent orchestration, SAIF security, elder guidance | **100.0 / 100.0** |
| **Frontend Unit** | `frontend/src/test/unit/` | `api-client.test.ts`, `i18n.test.tsx`, `components.test.tsx` (isolated components, normalizers, 10-language dictionaries) | 20 tests PASS |
| **Frontend Integration** | `frontend/src/test/integration/` | `hologram.test.tsx`, `views-and-app.test.tsx`, `coverage-100.test.tsx` (cross-view state, ErrorBoundary, audio fallback, accessibility interactions) | 19 tests PASS (100% Stmts/Funcs/Lines across 39 tests) |
| **Frontend E2E (Real Browser)** | `frontend/e2e/atmoshield.spec.ts` | Headless Chromium against live Vite preview + Uvicorn backend: WCAG landmarks, city switch, 10-language i18n, Chronometer scrub, Family Radar, Routine Shifter, IAQ Studio, SHA-256 Ledger, Settings, QA Modal, Prana Hologram + Escape key | 3 Chromium specs PASS (0 console/page errors) |
