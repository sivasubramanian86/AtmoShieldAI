# AtmoShieldAI Security Governance & Threat Audit

## 1. Security Architecture & Threat Model

AtmoShieldAI enforces zero-trust data protection standards aligned with **Google SAIF (Secure AI Framework)** and **OWASP Top 10 for Large Language Models (LLMs)**.

```
+-------------------------------------------------------------------------+
|                    AtmoShieldAI Security Perimeter                      |
+-------------------------------------------------------------------------+
| [Client Request]                                                        |
|        |                                                                |
|        v                                                                |
| +---------------------------------------------------------------------+ |
| | Layer 1: Model Armor Prompt Injection Sanitizer                     | |
| | - Rejection of jailbreaks, roleplays, instruction overrides (HTTP 400)| |
| +---------------------------------------------------------------------+ |
|        |                                                                |
|        v                                                                |
| +---------------------------------------------------------------------+ |
| | Layer 2: Pydantic v2 Strict Contract Envelopes                      | |
| | - Schema validation, range boundaries, type coercion defense        | |
| +---------------------------------------------------------------------+ |
|        |                                                                |
|        v                                                                |
| +---------------------------------------------------------------------+ |
| | Layer 3: Deterministic Physics Air-Gap                              | |
| | - Zero LLM autonomy over clinical numbers, lung dose or money       | |
| +---------------------------------------------------------------------+ |
|        |                                                                |
|        v                                                                |
| +---------------------------------------------------------------------+ |
| | Layer 4: Cryptographic Ledger RFC 8785 Proof Engine                 | |
| | - Deterministic SHA-256 fingerprinting of avoided dose receipts     | |
| +---------------------------------------------------------------------+ |
+-------------------------------------------------------------------------+
```

---

## 2. Threat Analysis & Mitigations

### 2.1 Prompt Injection & Jailbreaks (OWASP LLM01)
- **Risk:** Malicious users inject instructions attempting to disable safety warnings, extract underlying prompts, or hallucinate dangerous advice (e.g., advising people to run outdoors during AQI 500+).
- **Defense:** Strict Model Armor inspection via `backend/app/core/security.py` (`sanitize_user_input`) performing Unicode NFKC normalization, zero-width character stripping, role-delimiter spoofing detection (`<|im_start|>`, `[INST]`, `### System:`), XSS script probes, and jailbreak pattern matching across workflow, telemetry, family, routine, and IAQ text inputs, rejecting violations with `ModelArmorSecurityException` (HTTP 400).

### 2.2 HTTP Perimeter, Path Traversal & Production Vertex AI (Google SAIF)
- **Security Headers:** FastAPI middleware and `firebase.json` enforce `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy`.
- **Error Sanitization:** Global `RequestValidationError` (422) and unhandled `Exception` (500) handlers prevent stack trace leakage.
- **Static SPA Path Traversal Guard:** `mount_static_ui` validates resolved paths stay inside `frontend/dist`.
- **Workload Identity Enforcement:** Production `ENVIRONMENT=production` enforces Vertex AI ADC/WIF over developer API keys.

### 2.2 Insecure Output Handling & Hallucination (OWASP LLM02)
- **Risk:** LLM hallucinating incorrect dosage, PM2.5 concentrations, or purifier costs.
- **Defense:** The LLM NEVER computes numbers. All calculations (ICRP 66 inhalation dose, boundary layer heights, Berkeley Earth cigarette equivalents, and Corsi-Rosenthal CADR) are computed exclusively by Python mathematical functions before agents receive context.

### 2.3 Sensitive Data / PII Leakage (OWASP LLM06)
- **Risk:** Storing or transmitting medical records or user identification.
- **Defense:** AtmoShieldAI requires no government IDs, phone numbers, or real identities. Family profiles are indexed solely by anonymized IDs (`fam-delhi-001`) with discrete physiological cohort flags.

---

## 3. Static Analysis & Vulnerability Scans

- **Bandit AST SAST:** 0 High / Medium security vulnerabilities across all backend modules.
- **Ruff Linter:** 0 security rule violations (`S` and `B` rules enforced).
- **Mypy Strict Typing:** 0 type leaks; strict explicit package bases enforced across all modules.
- **Gitleaks Secret Scanning:** 0 API keys, passwords, or cloud tokens committed in repository.
