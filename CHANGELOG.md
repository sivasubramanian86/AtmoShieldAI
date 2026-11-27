# Changelog

All notable changes to the **AtmoShieldAI** project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [1.1.0] - 2026-11-27

### Added
- **AI Evaluation Suite (`evals/`)**: Automated 5-dimension evaluation harness (`evals/run_evals.py`, `evals/datasets/eval_cases.json`) achieving **100.0 / 100.0** across Physics Grounding, Agentic RAG Retrieval, Multi-Agent Orchestration, Google SAIF Security, and Hologram Elder Guidance.
- **Modular Architecture Refactors**:
  - Split `gemini_service.py` into `gemini_service.py`, `gemini_audio.py`, and `gemini_fallbacks.py`.
  - Split `prana-hologram-assistant.tsx` into `prana-hologram-assistant.tsx`, `prana-orb-canvas.tsx`, and `prana-constants.ts`.
  - Split `api-client.ts` into `api-client.ts`, `api-normalizers.ts`, and `api-serializers.ts`.
  - Extracted `today-audio-briefing-bar.tsx` and added `error-boundary.tsx`.
- **Google Cloud Run & Firebase Hosting Readiness**: Added `.gcloudignore`, hardened `.dockerignore`, added `firebase.json` + `.firebaserc` with Cloud Run proxy rewrites and OWASP security headers, and aligned `cloudrun/service.yaml` + deploy scripts.
- **Google SAIF & OWASP Hardening**: Added HTTP security headers middleware, global 422/500 error sanitization handlers, static UI path traversal guard, GPS coordinate bounds, SQLite `busy_timeout`, Unicode NFKC + role-delimiter + XSS Model Armor checks across endpoints, and production Vertex AI enforcement.
- **100% Dual-Stack Test Coverage**: 100.00% backend statement coverage (1,194 / 1,194) and 100.00% frontend statements/functions/lines across 39 Vitest tests.

---

## [1.0.0] - 2026-11-21

### Added
- **Multi-Agent Inversion Layer Shield Mesh**: `ChronoRoutineAgent`, `SentinelForecasterAgent`, `VulnerabilityCopilotAgent`, `IndoorIAQPhysicistAgent`, `DeterministicImpactLedgerAgent`, and `SupervisorRouterAgent`.
- **Frontend SPA**: React 18, Vite 6, Tailwind CSS with 10-language Indic i18n, Prana 3D Hologram Assistant, Holistic Bio-Defense Guide, and Evaluator QA Test Runner Modal.
- **Automated CI/CD & Documentation**: `.github/workflows/ci.yml`, `docs/` specs, and community governance standards.
