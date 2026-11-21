## Description of Changes
<!-- Provide a concise explanation of what this pull request changes and why. -->

## Type of Change
- [ ] `feat`: New feature or agent capability
- [ ] `fix`: Bug fix in dosimetry calculation, API, or UI
- [ ] `docs`: Documentation addition or correction
- [ ] `test`: New tests or test refactoring
- [ ] `perf`: Numerical calculation performance optimization
- [ ] `ci`: GitHub Actions or automation scripts update
- [ ] `chore`: Dependency updates or project configuration

## Quality Gate Verification Checklist
Before submitting this PR, verify that all local checks have completed successfully:

- [ ] **Backend Tests:** 100% statement coverage achieved (`pytest --cov=backend.app --cov-fail-under=90`).
- [ ] **Frontend Tests:** Vitest test suite passes (`npm run test:coverage` in `frontend/`).
- [ ] **Python Linting:** Zero errors with `ruff check backend`.
- [ ] **Python Formatting:** Formatted cleanly with `ruff format --check backend`.
- [ ] **Type Checking:** Zero errors with `mypy backend --strict`.
- [ ] **Security SAST:** Zero high/medium vulnerabilities with `bandit -r backend/app -ll -ii`.
- [ ] **Secret Scanning:** Zero credentials detected via `python scripts/scan_secrets.py`.
- [ ] **Unified Verification:** `.\scripts\verify_all.ps1` (or `./scripts/verify_all.sh`) passed 100%.
- [ ] **i18n Verified:** If UI changed, all 10 language dictionaries in `frontend/src/i18n/locales/` updated.
- [ ] **No Sensitive Files:** No `.env`, `*.db`, `node_modules/`, or large binaries committed.

## Related Issues
<!-- Reference any related issue (e.g. Closes #12) -->
