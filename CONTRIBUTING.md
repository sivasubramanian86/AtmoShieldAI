# Contributing to AtmoShieldAI

Thank you for your interest in contributing to AtmoShieldAI. We maintain strict production-engineering standards to ensure the safety, mathematical accuracy, and reliability of our environmental dosimetry engine.

---

## 1. Code of Conduct

All contributors must adhere to the [Contributor Covenant v2.1](CODE_OF_CONDUCT.md).

---

## 2. Non-Negotiable Quality Gates

Every pull request must pass the full suite of automated quality gates before merge:

| Gate | Tool / Check | Standard |
|---|---|---|
| **Backend Coverage** | `pytest --cov=backend.app` | **$\ge 90\%$ statement coverage** (target 100%) |
| **Frontend Coverage** | `npm run test:coverage` (Vitest) | **$\ge 75\%$ line coverage** |
| **Python Linting** | `ruff check backend` | **0 errors, 0 warnings** |
| **Python Formatting** | `ruff format --check backend` | **100% formatted** |
| **Type Checking** | `mypy backend --strict` | **0 typing errors** across all modules |
| **SAST Security** | `bandit -r backend/app -ll -ii` | **0 medium/high vulnerabilities** |
| **Secret Scanning** | Gitleaks + `scan_secrets.py` | **0 credentials or secrets** |
| **TypeScript Build** | `npx tsc --noEmit && npm run build`| **0 compile errors** |
| **Container Build** | Docker multi-stage build | **Successful build** |

Run the unified local gate verification before opening a PR:
```powershell
# Windows
.\scripts\verify_all.ps1

# Linux / macOS
./scripts/verify_all.sh
```

---

## 3. Development Workflow

### A. Environment Setup
```bash
# 1. Clone repository
git clone https://github.com/sivasubramanian86/AtmoShieldAI.git
cd AtmoShieldAI

# 2. Setup backend
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\Activate.ps1
pip install -r requirements.txt
pip install ruff mypy bandit pytest pytest-cov pytest-asyncio pytest-mock

# 3. Setup frontend
cd frontend
npm ci
cd ..

# 4. Copy environment configuration
cp .env.example .env
```

### B. Branching Strategy
- Branch from `main`.
- Use descriptive branch prefixes:
  - `feat/<feature-name>` (e.g., `feat/sensor-integration`)
  - `fix/<bug-name>` (e.g., `fix/inversion-lid-calculation`)
  - `docs/<doc-name>` (e.g., `docs/add-dosimetry-benchmark`)
  - `test/<test-name>` (e.g., `test/iaq-mcda-coverage`)

### C. Conventional Commits Specification
All commit messages must follow the [Conventional Commits](https://www.conventionalcommits.org/) format:

```text
<type>(<scope>): <concise present-tense description>

[optional detailed explanation of architectural reasoning]

[optional footer, e.g., Closes #12]
```

**Permitted Types:**
- `feat`: New feature or agent capability
- `fix`: Bug fix in calculations or UI
- `docs`: Documentation updates only
- `test`: Adding or refactoring test suites
- `refactor`: Code reorganization with zero behavior change
- `perf`: Numerical optimization
- `ci`: CI/CD pipeline modifications
- `chore`: Dependency updates, manifests

---

## 4. Pull Request Submission Checklist

- [ ] Branch is rebased against latest `main`.
- [ ] Added unit and integration tests covering all new logic.
- [ ] `.\scripts\verify_all.ps1` runs and passes all 6 gates with zero errors.
- [ ] No `.env`, secrets, credentials, or binary models committed.
- [ ] Added documentation in `docs/` if modifying public contracts or physics formulas.
- [ ] If modifying UI, verified all 10 language locales in `frontend/src/i18n/locales/`.
