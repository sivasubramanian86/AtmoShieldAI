# AtmoShieldAI - Stitch MCP Design Specification & Screen Catalog

- **Stitch Project:** `AtmoShieldAI Diurnal Resilience Platform`
- **Project ID:** `13651152753519393478` (`projects/13651152753519393478`)
- **Stitch Design System:** `AtmoShield Synthetic Telemetry` (ID: `assets/7a9bad27d5334cfea39a6ccec0b7b20d`)
- **Aesthetic:** Cyber-Scientific Atmospheric Telemetry & Clean-Tech Resilience
- **Model Engine:** `GEMINI_3_8_FLASH`

---

## 1. Generated Stitch Screens Manifest

| Viewport | Screen ID | Title | Dimensions | Cloud Screenshot Asset |
|---|---|---|---|---|
| **DESKTOP (Master)** | `c0be98fdc7554605b25a1d4f2b56fff4` | `Family Air Shield - Winter Smog Defense` | 2560 x 8590 px | [Download Family Hub Screen](https://stitch.googleapis.com/v1/projects/13651152753519393478/files/0e45008f3e584d36a326e5c796ef7a7f:download) |
| **DESKTOP (Telemetry)** | `d7c1a0d4ae91467fb81d9cee22447c6c` | `AtmoShieldAI - Diurnal PBL Inversion & Chronometer` | 2562 x 7918 px | [Download Chronometer Screen](https://stitch.googleapis.com/v1/projects/13651152753519393478/files/387ded03e0b245e8b6528621b521d2ae:download) |
| **MOBILE** | `4c10c4b0cade4ccc9d648950904b87f3` | `AtmoShieldAI - Mobile Diurnal Telemetry` | 780 x 2792 px | [Download Mobile Screen](https://stitch.googleapis.com/v1/projects/13651152753519393478/files/90498c77a7d7411a82c0dd93b6f8e5de:download) |

---

## 2. Design System Tokens (`design.md`)

```yaml
---
name: AtmoShield Synthetic Telemetry
colors:
  surface: '#11131c'
  surface-dim: '#11131c'
  surface-bright: '#373943'
  surface-container-lowest: '#0c0e17'
  surface-container-low: '#191b24'
  surface-container: '#1d1f29'
  surface-container-high: '#282933'
  surface-container-highest: '#32343e'
  on-surface: '#e1e1ef'
  on-surface-variant: '#bcc9cd'
  primary: '#4cd7f6'
  primary-container: '#06b6d4'
  secondary: '#4edea3'
  secondary-container: '#00a572'
  tertiary: '#ffb95f'
  tertiary-container: '#e79400'
  error: '#ffb4ab'
  error-container: '#93000a'
  background: '#11131c'
typography:
  headline-xl:
    fontFamily: Inter
    fontSize: 40px
    fontWeight: '700'
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
  telemetry-metric-lg:
    fontFamily: JetBrains Mono
    fontSize: 36px
    fontWeight: '600'
  label-sm:
    fontFamily: JetBrains Mono
    fontSize: 10px
    fontWeight: '500'
---
```

---

## 3. Screen Structure Aligned to Challenge 6

1. **Top Meteorological Alert & Telemetry Strip:**
   - Critical Inversion alert banner with real-time barometric pressure (1016.4 hPa), ambient temp (14.8°C), ground wind (0.8 m/s), RH (86.4%), and ventilation coefficient (1,120 m²/s).
2. **Module 1: Diurnal 24-Hour Planetary Boundary Layer (PBL) Chronometer & Inversion Curve:**
   - Dual-axis synchronization showing nocturnal temperature inversion ceiling (<220m) trapping hazardous smog vs solar convective clearance valley (12:00 to 16:00 IST) lifting to ~1,250m.
3. **Module 2: Demographic Vulnerability Radar Cards:**
   - Pediatric (Aarav, 4yo: 2.4x alveolar ventilation per kg bodyweight).
   - Geriatric (Dadi Savitri, 71yo: COPD, cardiovascular risk, SpO2 monitoring).
   - Asthmatic Mother (Priya, 38yo: Peak expiratory flow morning drop).
   - Adult Runner / Commuter (Vikram, 41yo: 3.8x strenuous cardio ventilation shift).
4. **Module 3: Routine Chrono-Shifter Panel:**
   - Baseline schedule vs shifted schedule with N95 barrier upgrade indicators and microgram reduction calculations.
5. **Module 4: IAQ Studio - Corsi-Rosenthal DIY Box Purifier:**
   - Room volume calculator (65.5 m³ / 5.0 ACH), 3D exploded diagram of 20" fan + 4x MERV-13 filters, INR Bill of Materials (₹3,400 total vs ₹12,500 commercial HEPA), and MCDA Pareto ranking table.
6. **Module 5: Impact Ledger & Cryptographic Verification:**
   - Micrograms PM2.5 avoided (8,432 µg), Berkeley Earth cigarette equivalence (17.4 cigarettes avoided), and SHA-256 tamper-evident receipt verification box.
