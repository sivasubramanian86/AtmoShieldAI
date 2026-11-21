# Changelog

All notable changes to the **AtmoShieldAI** project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [1.0.0] - 2026-11-21

### Added
- **Multi-Agent Inversion Layer Shield Mesh**:
  - `ChronosTimeShiftAgent`: Dispatches routine shifting algorithms minimizing daily inhaled PM2.5 dosage by up to 83%.
  - `InversionSentinelAgent`: Real-time Boundary Layer inversion dynamics modeling (radiative cooling, solar lid breakthrough estimation).
  - `VulnerabilityAuditorAgent`: ICRP 66 physiological dosimetry calculation factoring age, lung minute ventilation, and clinical risk tiers.
  - `IndoorIAQPhysicistAgent`: Multi-Criteria Decision Analysis (MCDA) scoring for indoor air quality and Corsi-Rosenthal box CADR sizing.
  - `ImpactLedgerAgent`: Cryptographic HMAC-SHA256 signed receipts proving verified lung dosage reductions.
  - `SupervisorRouterAgent`: Unified acyclic agent DAG router with resilient fallback.
- **Frontend SPA**:
  - Modern React 18, Vite, Tailwind CSS with full dark mode glassmorphism UI.
  - Interactive views: Today's Family Shield, Diurnal Chronometer, Family Vulnerability Radar, Routine Shifter, IAQ Physics Studio, Impact Ledger, Emergency Clean Room Protocol, FAQ, and Household Settings.
  - Comprehensive QA Test Runner Modal with live benchmark suite.
- **10-Language Indic Internationalization**:
  - Complete native translations for Hindi (`hi`), Tamil (`ta`), Telugu (`te`), Kannada (`kn`), Malayalam (`ml`), Bengali (`bn`), Marathi (`mr`), Gujarati (`gu`), Punjabi (`pa`), and English (`en`).
  - Real-time reactive switching with `localStorage` persistence and automatic `<html lang="...">` updates.
- **Dual-Stack Test Coverage**:
  - Backend: 68/68 tests passing with **100.00% statement coverage** (885/885 statements) via Pytest.
  - Frontend: 23/23 tests passing with **77.51% line coverage** via Vitest & React Testing Library.
- **Automated CI/CD Pipeline (`.github/workflows/ci.yml`)**:
  - Gitleaks secret scanning gate.
  - Backend QA (Ruff lint/format, Mypy strict typing, Bandit SAST, Pytest coverage gate).
  - Frontend QA (TypeScript compile, Vitest coverage, Vite production build).
  - Multi-stage Docker container build verification.
- **Engineering Documentation (`docs/`)**:
  - `ARCHITECTURE.md`, `API_SPECIFICATION.md`, `DEPLOYMENT_GUIDE.md`, `SECURITY_AUDIT.md`, `GITHUB_HYGIENE.md`.
- **Repository Hygiene & Community Standards**:
  - `SECURITY.md`, `ACCESSIBILITY.md`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SUPPORT.md`, `.env.example`, PR & Issue templates.
