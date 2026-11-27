# Changelog

All notable changes to the **AtmoShieldAI** project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [1.2.0] - 2026-11-27

### Added
- **Frontend Test Pyramid & Headless Playwright E2E**: Organized `frontend/src/test/` into `unit/` (20 tests) and `integration/` (19 tests) at 100.00% coverage, plus real-browser Chromium E2E (`frontend/e2e/atmoshield.spec.ts`, `frontend/playwright.config.ts`) running against live FastAPI Uvicorn + Vite preview.
- **WCAG 2.1 AA Accessibility Hardening**: Added `#main-content` skip link, `<footer role="contentinfo">`, `<nav aria-label>`, `role="dialog"` + `aria-modal="true"` + `Escape` dismissal across modals, `@media (prefers-reduced-motion: reduce)`, semantic shortcut `<button>` controls, `htmlFor`/`id` bindings, and non-blocking `aria-live="polite"` geolocation notices replacing `window.alert`.
- **Non-Blocking Async & Bundle Efficiency**: Offloaded blocking Google GenAI & gTTS calls to `asyncio.to_thread` in `gemini_service.py` and `gemini_audio.py`; configured Vite `manualChunks` (`react-vendor`, `icons`, `i18n-locales`) eliminating >500 kB chunk warnings.
- **Governance & Alignment Docs**: Added `docs/ALIGNMENT.md`, `docs/TESTING.md`, `scripts/verify_repo_size.ps1`, and CI `playwright-e2e-gate` + `< 10 MB` repo check.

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
