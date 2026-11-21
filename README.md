> [!NOTE]
> **OFFICIAL PORTFOLIO SHOWCASE BY SIVASUBRAMANIAN**  
> **Original Creator & Copyright Holder:** Sivasubramanian ([@sivasubramanian86](https://github.com/sivasubramanian86))  
> **Provenance & IP Notice:** This repository is proprietary source-available research and showcase code under the **Proprietary Source-Available & Anti-Plagiarism License (v1.0)**.  
> **Contest & Hackathon Ban:** Strictly forbidden to submit, copy, scrape, re-license, or re-host this project, in whole or in part, to any hackathon, competition, or contest under another identity. Full forensic git commit ledgers and cryptographic timestamps are recorded.

# 🛡️ AtmoShieldAI
### Autonomous Winter Smog Resilience Copilot & Diurnal Community Clean-Air Mesh

[![License: Proprietary](https://img.shields.io/badge/License-Proprietary_Source--Available_v1.0-blue.svg)](LICENSE.md)
[![Python 3.12](https://img.shields.io/badge/Python-3.12%2B-blue.svg)](https://python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115%2B-009688.svg)](https://fastapi.tiangolo.com)
[![Google Cloud Run](https://img.shields.io/badge/Deploy-Cloud%20Run-4285F4.svg)](https://cloud.google.com/run)
[![Gemini 2.5 Flash](https://img.shields.io/badge/AI-Gemini%202.5%20Flash-8E24AA.svg)](https://deepmind.google/technologies/gemini/)
[![Zero Arithmetic Hallucination](https://img.shields.io/badge/Math-Deterministic%20Zero--Hallucination-success.svg)](#mathematical-proof)

---

## 🌟 Overview
**AtmoShieldAI** is a production-grade, multi-agent environmental copilot designed to empower urban families and communities navigating severe winter smog, catastrophic AQI spikes ($>500\,\text{PM}_{2.5}$), and dangerous indoor air stagnation.

Built natively on the **Google Cloud AI Builder** and **Gemini 2.5 Flash** ecosystem, AtmoShieldAI delivers:
1. **Diurnal Smog Chrono-Optimization**: Dynamically synchronizes family daily routines (commutes, school hours, outdoor exercise, ventilation) to atmospheric AQI valleys.
2. **Multimodal IAQ Vision Studio**: Computer vision audit of room drafts, HEPA purifier filter saturation, and NASA phyto-remediation houseplants.
3. **Zero-Hallucination Inhalation Physics**: Pure deterministic models calculating exact micrograms ($\mu\text{g}$) of $\text{PM}_{2.5}$ lung deposition avoided and Berkeley Earth cigarette equivalence.
4. **Community DIY Air-Cleaning Workbench**: Low-cost Corsi-Rosenthal box builder and wet-mopping filtration protocols for grassroots resilience.

---

## 🏗️ System Architecture

```
                       [ USER / FAMILY PROFILE ]
          (Location, Housing Type, Family Members, Health Profile)
                                   │
                                   ▼
                   [ Next.js 15+ Responsive GUI ]
      (Diurnal Timeline, Family Radar, DIY Studio, Impact Ledger)
                                   │
                      (HTTPS / REST + SSE Streams)
                                   │
                                   ▼
             [ FastAPI Backend on Google Cloud Run (8080) ]
                                   │
      ┌────────────────────────────┴────────────────────────────┐
      │                                                         │
      ▼                                                         ▼
[ MULTIMODAL VISION ENGINE ]                        [ TELEMETRY INGESTION BUS ]
• Filter Saturation Analyzer                        • Google Air Quality API (Live)
• Window Draft & Seal Inspector                     • CPCB / OpenAQ Fallback Adapter
• Phyto-Remediation Plant Classifier                • Diurnal Inversion Layer Model
      │                                                         │
      └────────────────────────────┬────────────────────────────┘
                                   │
                                   ▼
                [ MULTI-AGENT ORCHESTRATION LAYER ]
              (Google ADK / LangGraph Supervisor Mesh)
 ┌─────────────────────────────────────────────────────────────────────────────┐
 │ 1. SentinelForecasterAgent                                                  │
 │    Computes diurnal PM2.5 trajectories and predicts safe ventilation valleys│
 │                                                                             │
 │ 2. ChronoRoutineAgent                                                       │
 │    Optimizes family routines (commute, exercise, school, grocery runs)       │
 │                                                                             │
 │ 3. IndoorIAQPhysicistAgent                                                  │
 │    Synthesizes DIY filtration (Corsi-Rosenthal), seal hacks & ventilation  │
 │                                                                             │
 │ 4. VulnerabilityCopilotAgent                                                │
 │    Applies clinical exposure thresholds (pediatric, asthmatic, geriatric)   │
 └─────────────────────────────────────┬───────────────────────────────────────┘
                                       │
                                       ▼
                 [ DETERMINISTIC IMPACT LEDGER ENGINE ]
                      (Pure Deterministic Python)
  • Inhaled PM2.5 Dosage: D = VE * C_PM2.5 * t * (1 - Mask_Eff)
  • Cigarette Equivalence: 22 ug/m3 * 24h = 1 cigarette
  • Alveolar Deposition Ratio: ICRP Human Respiratory Tract Model
  • Carbon & Emissions Abatement: Commute mode shift & purifier energy opt.
                                       │
                                       ▼
        [ PERSISTENCE & SECURITY: Cloud Firestore + Secret Manager ]
```

---

## 🔬 Deterministic Exposure Formulas

### 1. Inhaled Particulate Deposition Formula
$$\text{Dose } (\mu\text{g}) = \sum_{i=1}^{n} \left[ V_{E,\text{cohort}} \times C_{\text{PM2.5}, i} \times t_i \times (1 - \eta_{\text{mask}}) \times (1 - \eta_{\text{indoor}}) \right]$$
* **$V_E$ (Minute Ventilation Rate):** Infant ($0.003\,\text{m}^3/\text{min}$), Child ($0.008$), Resting Adult ($0.010$), Exercising Adult ($0.045$), Senior ($0.009$).
* **$\eta_{\text{mask}}$ (Filtration Efficiency):** None ($0.0$), Cloth ($0.25$), Surgical ($0.60$), N95/FFP2 ($0.95$).

### 2. Berkeley Earth Cigarette Equivalence
$$\text{Cigarettes Equivalent} = \frac{\text{Average 24h PM}_{2.5} \text{ Concentration } (\mu\text{g}/\text{m}^3)}{22.0\,\mu\text{g}/\text{m}^3}$$

---

## 📄 License & Intellectual Property
Licensed under the **Proprietary Source-Available Portfolio & Anti-Plagiarism License (v1.0)**. See [`LICENSE.md`](LICENSE.md) for full terms and conditions.
