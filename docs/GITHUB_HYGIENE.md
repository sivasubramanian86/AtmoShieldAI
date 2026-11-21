# AtmoShieldAI GitHub Repository Hygiene & Standards

## 1. Quality Gates & Scorecard

| Category | Standard Enforced | Tooling / Check | Status |
|---|---|---|---|
| **Python Backend Tests** | 100.00% Statement Coverage (885/885) | `pytest` + `pytest-cov` | PASS (68/68) |
| **Frontend Tests** | Unit + Integration + i18n Verification | `vitest` + `@testing-library/react` | PASS (23/23) |
| **Type Safety** | Mypy Strict Mode + TypeScript 5 Strict | `mypy` + `tsc --noEmit` | PASS (0 errors) |
| **Linting & Formatting** | PEP8, Flake8, Black, Isort Standards | `ruff check` + `ruff format` | PASS (0 errors) |
| **Security SAST** | AST Vulnerability Inspection | `bandit -r backend/app -ll -ii` | PASS (0 CVEs) |
| **Secret Scanning** | Git History & Working Tree Scan | `gitleaks` | PASS (0 secrets) |
| **Repo Footprint Gate** | Repository Size < 10.0 MB | Custom size audit | PASS (3.32 MB) |
| **Documentation** | Architecture, API, Security & Operations | Markdown in `docs/` | PASS (100%) |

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
├── .github/
│   └── workflows/
│       └── ci.yml               # Automated CI/CD Pipeline (Lint, Test, SAST, Build)
├── backend/
│   ├── app/
│   │   ├── agents/              # Multi-agent micro-swarm definitions
│   │   ├── api/v1/              # Typed REST endpoints
│   │   ├── core/                # Exceptions, logging, Model Armor security
│   │   ├── models/              # Pydantic v2 schemas
│   │   └── services/            # Physical engines (ICRP, Cigarettes, IAQ)
│   └── tests/                   # 100% covered unit, integration & e2e suites
├── docs/                        # Engineering specifications & architecture
│   ├── ARCHITECTURE.md
│   ├── API_SPECIFICATION.md
│   ├── DEPLOYMENT_GUIDE.md
│   ├── SECURITY_AUDIT.md
│   └── GITHUB_HYGIENE.md
├── frontend/
│   ├── src/
│   │   ├── components/          # Views and common layout components
│   │   ├── i18n/                # 10 Indian language dictionaries
│   │   ├── services/            # API client with fallback simulation
│   │   └── test/                # Vitest test suite
│   ├── package.json
│   └── vite.config.ts
├── scripts/
│   └── verify_all.ps1           # Comprehensive 1-click verification script
├── Dockerfile                   # Multi-stage production container
├── pyproject.toml               # Python project configuration & tool configs
└── README.md                    # Primary repository overview
```
