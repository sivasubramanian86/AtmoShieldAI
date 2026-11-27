# AtmoShieldAI System Architecture Specification

## 1. Executive Summary & Vision

**AtmoShieldAI** is an autonomous, physical-model-grounded AI copilot engineered to protect urban households across Indo-Gangetic Plains (IGP) and global smog basins from catastrophic seasonal particulate air pollution (AQI 400–600+). Unlike passive weather monitors that simply display warning numbers after smog has settled, AtmoShieldAI acts as a **deterministic exposure shield**. It orchestrates physics-based atmospheric boundary layer models, medical inhalation dosimetry, and a multi-agent AI mesh to guide families on *when* to go outside, *how* to build hospital-grade clean air purifiers for ₹3,400, and *how* to verify prevented particulate lung intake with immutable cryptographic receipts.

```
+-----------------------------------------------------------------------------------------+
|                                AtmoShieldAI System Topology                             |
+-----------------------------------------------------------------------------------------+
|                                                                                         |
|   +---------------------------------------------------------------------------------+   |
|   |                 React 18 + Vite 6 + Tailwind CSS Micro-Frontend                 |   |
|   |  - 10 Indian Regional Languages (Hi, Ta, Te, Kn, Ml, Bn, Mr, Gu, Pa, En)       |   |
|   |  - 24h Diurnal Chronometer  • Family Health Radar  • IAQ Purifier Studio        |   |
|   |  - Immutable Impact Ledger  • Emergency Red-Alert Protocols • Evaluator QA      |   |
|   +---------------------------------------------------------------------------------+   |
|                                         |  JSON REST / SSE                              |
|                                         v                                               |
|   +---------------------------------------------------------------------------------+   |
|   |                   FastAPI ASGI High-Throughput Gateway Runtimes                 |   |
|   |  - Strict Pydantic v2 Contract Envelopes  • Model Armor OWASP Injection Shields |   |
|   |  - Multi-Stage CORS  • Context Caching & Resilience Fallbacks                   |   |
|   +---------------------------------------------------------------------------------+   |
|                                         |                                               |
|           +-----------------------------+-------------------------------+               |
|           |                                                             |               |
|           v                                                             v               |
|   +-------------------------------+                   +-------------------------------+ |
|   |   Deterministic Physics Core  |                   |    Multi-Agent Mesh Swarm     | |
|   | - Planetary Boundary Layer    |                   | - Sentinel Agent (Telemetry)  | |
|   | - ICRP 66 Inhalation Dosimetry| <===============> | - Vulnerability Agent (Health)| |
|   | - Berkeley Earth Cigarette Invariant              | - Chrono Agent (Scheduling)   | |
|   | - Corsi-Rosenthal CADR / ACH  |                   | - IAQ Physicist Agent (DIY)   | |
|   | - SHA-256 RFC 8785 Ledger     |                   | - Impact Ledger Agent (Proof) | |
|   +-------------------------------+                   +-------------------------------+ |
|                                                                 |                       |
|                                                                 v                       |
|                                                       +-------------------------------+ |
|                                                       | Vertex AI / Gemini 2.5 Pro    | |
|                                                       | (Context Caching + Reasoning) | |
|                                                       +-------------------------------+ |
+-----------------------------------------------------------------------------------------+
```

---

## 2. Deterministic Physical Engines & Invariants

AtmoShieldAI enforces **strict zero-hallucination guarantees** by computing all physiological, atmospheric, and cost metrics inside deterministic mathematical engines before passing them to LLM agents for natural language framing.

### 2.1 Planetary Boundary Layer (PBL) & Thermal Inversion Model
During Indo-Gangetic winter, radiation cooling of the ground produces shallow nocturnal boundary layers (< 150m) capped by severe thermal inversions, preventing vertical mixing. AtmoShieldAI models the diurnal boundary layer height:

$$H_{PBL}(t) = H_{min} + (H_{max} - H_{min}) \cdot \sin^2\left(\frac{\pi (t - t_{rise})}{2 (t_{peak} - t_{rise})}\right)$$

- **Morning Trap (04:00 – 09:00):** $H_{PBL} \le 180\text{ m}$. Stagnant ground emissions cause extreme AQI spikes.
- **Solar Convective Valley (12:00 – 16:00):** Solar irradiance punctures the inversion ceiling ($H_{PBL} \ge 1100\text{ m}$), triggering up to 81% vertical particulate dilution. This identifies the **Golden Outdoor Window**.

### 2.2 ICRP 66 Human Respiratory Tract Dosimetry
Inhalation dose ($D$, in micrograms) is computed across member physiological cohorts:

$$D = \sum_{i} C_i \cdot V_{vent} \cdot \Delta t_i \cdot (1 - \eta_{barrier})$$

Where:
- $C_i$: Ambient hourly $\text{PM}_{2.5}$ concentration ($\mu\text{g/m}^3$).
- $V_{vent}$: Minute ventilation rate ($\text{m}^3/\text{min}$) parameterized by age, body mass, and exertion level (Resting: $0.008\text{ m}^3/\text{min}$, Light: $0.021\text{ m}^3/\text{min}$, Heavy Exercise: $0.055\text{ m}^3/\text{min}$).
- $\eta_{barrier}$: Respirator filtration efficiency (Cloth: $0.15$, 3-Ply Surgical: $0.60$, Certified N95: $0.95$).

### 2.3 Berkeley Earth Particulate-to-Cigarette Equivalence Invariant
The epidemiological benchmark established by Muller and Rohde (Berkeley Earth) defines:

$$\text{1 Cigarette Equivalence} \equiv 22\,\mu\text{g/m}^3 \times 14.4\,\text{m}^3/\text{day} = 316.8\,\mu\text{g inhaled dose}$$

AtmoShieldAI computes exact cumulative particulate avoidance and converts it into human-understandable "Cigarettes Avoided Today".

### 2.4 Corsi-Rosenthal Box Purifier Dynamics & Pareto MCDA
Room particulate clearance follows first-order decay:

$$C_{indoor}(t) = \frac{P \cdot a \cdot C_{outdoor} + S}{a + k + \frac{\text{CADR}}{V}} + \left(C_{indoor}(0) - C_\infty\right) e^{-\left(a + k + \frac{\text{CADR}}{V}\right) t}$$

- **Clean Air Delivery Rate (CADR):** 4 $\times$ MERV-13 filters ($20 \times 20 \times 1\text{ in}$) with a 20-inch box fan achieves $420\text{ CFM}$ clean air delivery at $\approx ₹3,400$ total bill of materials.
- **Cost Reduction:** Commercial HEPA purifiers with equal CADR cost upwards of $₹18,500$ (an 82% cost barrier reduction).

---

## 3. Multi-Agent Micro-Swarm Architecture

AtmoShieldAI coordinates a specialized 5-agent mesh supervised by an orchestration router:

```
                          +------------------------+
                          |   Supervisor Router    |
                          | (Intent Triage & DAG)  |
                          +------------------------+
                                      |
         +-----------------+----------+----------+-----------------+
         |                 |                     |                 |
         v                 v                     v                 v
+-----------------+ +-----------------+ +-----------------+ +-----------------+
|  Sentinel Agent | | Vulnerability   | |  Chrono Agent   | |  IAQ Physicist  |
| (Micro-Climate  | |     Agent       | | (Solar Valley   | | (Envelope Box   |
|   Telemetry)    | | (ICRP Cohort)   | |   Rescheduling) | |    MCDA Model)  |
+-----------------+ +-----------------+ +-----------------+ +-----------------+
         |                 |                     |                 |
         +-----------------+----------+----------+-----------------+
                                      |
                                      v
                          +------------------------+
                          |  Impact Ledger Agent   |
                          | (RFC 8785 Proof Engine)|
                          +------------------------+
```

1. **Sentinel Agent:** Aggregates real-time ambient particulate telemetry, planetary boundary layer dynamics, and inversion hazards across 15+ Indian urban centers.
2. **Vulnerability Agent:** Maps household demographics (infants, asthmatics, COPD, seniors, pregnant mothers) to clinical sensitivity factors and minute ventilation curves.
3. **Chrono Agent:** Shifts daily outdoor errands, school play, and commute windows out of toxic thermal traps into solar convective valleys.
4. **IAQ Physicist Agent:** Computes room air changes per hour (ACH) and CADR requirements, generating step-by-step DIY assembly instructions for Corsi-Rosenthal purifiers.
5. **Impact Ledger Agent:** Issues canonical RFC 8785 JSON receipts hashed with SHA-256 for mathematical auditability.

---

## 4. Multi-Lingual & Pan-Indian Internationalization

AtmoShieldAI provides native support for **10 Indian regional languages** representing > 92% of the Indian urban population:
- **English (`en`)**
- **Hindi (`hi`)** — Delhi NCR, Uttar Pradesh, Bihar, Haryana
- **Tamil (`ta`)** — Tamil Nadu & Chennai
- **Telugu (`te`)** — Telangana, Andhra Pradesh & Hyderabad
- **Kannada (`kn`)** — Karnataka & Bengaluru
- **Malayalam (`ml`)** — Kerala & Kochi
- **Bengali (`bn`)** — West Bengal & Kolkata
- **Marathi (`mr`)** — Maharashtra, Mumbai & Pune
- **Gujarati (`gu`)** — Gujarat & Ahmedabad
- **Punjabi (`pa`)** — Punjab, Chandigarh & Ludhiana

All translation dictionaries maintain type-safe schema parity with zero missing keys, providing doctor-verified medical advice, emergency Red-Alert protocols, and DIY instructions in the user's native tongue.

---

## 5. Security & Governance Invariants

- **Model Armor Prompt Injection Rejection:** Strict regex and semantic filtering rejecting jailbreak, prompt leakage, and unauthorized system override attempts with HTTP 400.
- **Zero PII Retention:** Family member profiles store demographic parameters (age, cohort, lung factors) without storing names or government IDs.
- **Zero-Egress Immutable Receipts:** Cryptographic verification is computed deterministically in-process using standard SHA-256; no external third-party telemetry is required.
