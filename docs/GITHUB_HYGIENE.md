# AtmoShieldAI GitHub Repository Hygiene & Standards

## 1. Quality Gates & Scorecard

| Category | Standard Enforced | Tooling / Check | Status |
|---|---|---|---|
| **Python Backend Tests** | 100.00% Statement Coverage (`backend/app`) | `pytest` + `pytest-cov` | PASS (102 passed, 2 live ADC skipped) |
| **Frontend Unit & Integration** | 100.00% Statements, Functions & Lines (`unit/` + `integration/`) | `vitest --coverage` + `@testing-library/react` | PASS (39/39) |
| **Frontend E2E Browser** | Headless Chromium full-stack flows (`e2e/atmoshield.spec.ts`) | `playwright test` against FastAPI + Vite preview | PASS (3/3) |
| **AI Evaluation Suite** | 100.0 / 100.0 across 5 AI dimensions | `python evals/run_evals.py` | PASS (100/100) |
| **Type Safety** | Mypy Strict Mode + TypeScript 5 Strict | `mypy` + `tsc --noEmit` | PASS (0 errors) |
| **Linting & Formatting** | PEP8, Flake8, Black, Isort Standards | `ruff check` + `ruff format` | PASS (0 errors) |
| **Security SAST & Size** | AST Vulnerability Inspection & `< 10 MB` repo cap | `bandit` + `gitleaks` + `verify_repo_size.ps1` | PASS (0 issues) |
| **Ignore & Deploy Hygiene** | `.gitignore`, `.dockerignore`, `.gcloudignore`, `firebase.json` | Cloud Run + Firebase Hosting | PASS |
| **Documentation** | Architecture, API, Alignment, Security & Testing | Markdown in `docs/` & root | PASS (100%) |

---

## 2. Commit Message Standards

Conventional Commits format is strictly required:

```
<type>(<scope>): <short imperative summary>

[optional body]

[optional footer(s)]
```

- `feat`: A new user-facing capability or physical calculation
- `fix`: A bug fix or calibration update
- `docs`: Documentation updates
- `test`: Adding or updating test suites
- `refactor`: Code change that neither fixes a bug nor adds a feature
- `chore`: Maintenance, CI/CD pipeline, or dependency updates

---

## 3. Directory Layout Hygiene

```
AtmoShieldAI/
├── .github/workflows/ci.yml     # Automated CI/CD Pipeline (Secrets, Lint, 100% Coverage, Evals, Docker)
├── backend/
│   ├── app/
│   │   ├── agents/              # Multi-agent micro-swarm (Router, Sentinel, Vulnerability, Chrono, IAQ, Ledger)
│   │   ├── api/v1/              # Typed REST endpoints (telemetry, family, routines, iaq, impact, workflow)
│   │   ├── core/                # Exceptions, structured logging, Model Armor SAIF security
│   │   ├── models/              # Pydantic v2 schemas
│   │   └── services/            # Physical engines, RAG, Storage, Gemini + modular audio & fallback helpers
│   └── tests/                   # 100% covered unit, integration & e2e suites
├── evals/                       # Automated 5-dimension AI Evaluation Suite (100/100 score)
├── docs/                        # Engineering specifications & architecture
├── frontend/
│   ├── e2e/                     # Headless Chromium Playwright E2E suite (`atmoshield.spec.ts`)
│   ├── src/
│   │   ├── components/          # Modular views, Prana 3D Hologram, Holistic Bio-Defense, ErrorBoundary
│   │   ├── i18n/                # 10 Indian language dictionaries
│   │   ├── services/            # Modular API client, normalizers, serializers, regional mock data
│   │   └── test/                # 100% covered Vitest suite organized into `unit/` & `integration/`
│   ├── package.json
│   ├── playwright.config.ts
│   └── vite.config.ts
├── scripts/                     # Local runners, verification suite, secret scan, Cloud Run deployers
├── .dockerignore                # Container build context exclusions
├── .gcloudignore                # Google Cloud Build context exclusions
├── firebase.json                # Firebase Hosting CDN + Cloud Run proxy rewrites + security headers
├── Dockerfile                   # Multi-stage production container
├── pyproject.toml               # Python project configuration & tool configs
└── README.md                    # Primary repository overview
```
