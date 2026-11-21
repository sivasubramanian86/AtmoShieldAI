# Security Policy

AtmoShieldAI implements defense-in-depth engineering adhering to the **Google Secure AI Framework (SAIF)**, OWASP Top 10 for LLM Applications, and zero-trust container architecture.

---

## Supported Versions

Only the latest release on the default branch receives active security updates and vulnerability patches.

| Version | Supported | Status |
|---|---|---|
| `1.0.x` | :white_check_mark: | Active Maintenance (LTS) |
| `< 1.0.0` | :x: | End of Life (Deprecated) |

---

## Reporting a Vulnerability

We take system security, personal privacy, and algorithmic integrity seriously. If you discover a vulnerability, misconfiguration, or algorithmic exploit in AtmoShieldAI:

1. **Do NOT open a public GitHub Issue.**
2. Send an email directly to the maintainer: **`sivasubramanian86@gmail.com`**
3. Include:
   - Detailed description of the vulnerability.
   - Step-by-step reproduction instructions or Proof-of-Concept (PoC).
   - Potential impact assessment.
   - Any suggested remediations.

### Response Timelines (SLA)
- **Initial Acknowledgment:** Within **24 hours**
- **Triage & Severity Assessment:** Within **48 hours**
- **Remediation & Patch Release:** Within **7 days** (Critical) or **14 days** (Moderate)
- **Public Disclosure:** Coordinated after patch deployment.

---

## Threat Model & Security Controls

### 1. Model Armor & Adversarial Prompt Injection Defense
- All dynamic prompts to the multi-agent mesh (Chronos, Inversion Sentinel, Vulnerability Auditor, IAQ Physicist, Impact Ledger) pass through structured JSON schemas with strict regex validation.
- Agent system prompts enforce strict boundary isolation: user free-text cannot alter mathematical constants (ICRP 66 deposition fractions, Berkeley Earth cigarette equivalence factors, or ACH calculations).

### 2. Zero-PII Invariant
- AtmoShieldAI does **not** store or transmit Personally Identifiable Information (PII).
- Family profiles use local anonymous UUIDs (`fam_xyz`).
- Respiratory vulnerability profiles record clinical tiers (`healthy`, `asthma`, `copd`, `cardiovascular`) without medical record IDs, names, or contact data.

### 3. Cryptographic Data Integrity
- Inhalation impact receipts emitted by the `ImpactLedgerAgent` are signed with HMAC-SHA256 (`signature` field). Any tampering with PM2.5 dosage or routine timestamps invalidates receipt verification.

### 4. Container & Cloud Run Isolation
- The production container runs as an unprivileged system user (`atmoshield:atmoshield`, UID 10001) in a read-only root filesystem with ephemeral `/tmp`.
- Google Cloud Run enforces Workload Identity Federation (WIF) and Application Default Credentials (ADC); no static API keys or credentials are baked into container images or checked into source control.

### 5. Automated CI/CD SAST & Secret Auditing
- Continuous integration on every push enforces **Gitleaks** secret detection, **Bandit** AST vulnerability scanning (`-ll -ii`), and custom regex entropy scans.
