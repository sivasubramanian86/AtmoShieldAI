# Accessibility Statement (ACCESSIBILITY.md)

AtmoShieldAI is committed to ensuring digital accessibility for people with disabilities, environmental vulnerabilities, and non-native English speakers across India. We actively conform to the **Web Content Accessibility Guidelines (WCAG) 2.1 Level AA** standards.

---

## 1. Multilingual Indic Language Accessibility

Air pollution disproportionately affects populations who communicate in regional languages. AtmoShieldAI provides native localization across 10 Indian languages:

| Language | Script / ISO | Screen Reader Tested | Text Direction |
|---|---|---|---|
| **English** | Latin (`en`) | NVDA, VoiceOver, TalkBack | LTR |
| **हिन्दी (Hindi)** | Devanagari (`hi`) | NVDA (eSpeak/Vocalizer), TalkBack | LTR |
| **தமிழ் (Tamil)** | Tamil (`ta`) | VoiceOver, TalkBack | LTR |
| **తెలుగు (Telugu)** | Telugu (`te`) | TalkBack, eSpeak NG | LTR |
| **ಕನ್ನಡ (Kannada)** | Kannada (`kn`) | TalkBack, eSpeak NG | LTR |
| **മലയാളം (Malayalam)** | Malayalam (`ml`) | TalkBack, eSpeak NG | LTR |
| **বাংলা (Bengali)** | Bengali (`bn`) | NVDA, TalkBack | LTR |
| **मराठी (Marathi)** | Devanagari (`mr`) | TalkBack, NVDA | LTR |
| **ગુજરાતી (Gujarati)** | Gujarati (`gu`) | TalkBack | LTR |
| **ਪੰਜਾਬੀ (Punjabi)** | Gurmukhi (`pa`) | TalkBack | LTR |

- Dynamically updates `<html lang="...">` on locale change to enable proper text-to-speech pronunciation engine selection.
- All translations verified for regional dialect clarity, avoiding medical jargon where plain terminology aids immediate hazard comprehension.

---

## 2. Visual Contrast & Color-Blind Safety

- **Contrast Ratios:** All text, icons, and numerical AQI gauges maintain a minimum contrast ratio of **4.5:1** against backgrounds (and **7:1** for critical hazard callouts), complying with WCAG 2.1 AA.
- **Smog / Inversion Palette:** Designed with dual cues (numerical values + descriptive labels + iconography), ensuring information is never conveyed by color alone.
- **Color-Vision Deficiency:** Gauges and charts remain interpretable under Deuteranopia (green-blind), Protanopia (red-blind), and Tritanopia (blue-blind) simulated filters.

---

## 3. Screen Reader & Assistive Technology Features

- **ARIA Live Regions:** Critical inversion warnings and AQI threshold crossing alerts are broadcast using `aria-live="polite"` and `aria-atomic="true"` so assistive technologies announce updates without interrupting user flow.
- **Semantic HTML5:** Native landmark tags (`<header>`, `<nav>`, `<main>`, `<aside>`, `<section>`, `<footer>`) provide clean keyboard and rotor navigation.
- **Descriptive Alt Text:** All SVG graphs, diurnal timeline dials, and diagrams include detailed ARIA labels (`aria-label`) and descriptive titles.

---

## 4. Keyboard Navigation & Interaction

- **Landmark Navigation & Skip Link:** Includes a keyboard-focusable `Skip to main content` link (`#main-content`) plus `<header>`, `<aside aria-label="Primary Navigation">`, `<nav aria-label="Main Navigation">`, `<main id="main-content">`, and `<footer role="contentinfo">` landmarks.
- **Reduced Motion Support:** Respects `@media (prefers-reduced-motion: reduce)` in `frontend/src/index.css` for vestibular comfort.
- **Escape Key & ARIA Dialog Semantics:** Modal dialogs (`PranaHologramAssistant`, `QATestRunnerModal`, and `FamilyRadarView` Add Member dialog) expose `role="dialog"`, `aria-modal="true"`, and `aria-labelledby`, and dismiss cleanly upon pressing `Escape`.

---

## 5. Feedback & Support

If you encounter accessibility barriers or have suggestions for improving accessibility in AtmoShieldAI, please contact:
- **Email:** `sivasubramanian86@gmail.com`
- **GitHub Issues:** [AtmoShieldAI Accessibility Issues](https://github.com/sivasubramanian86/AtmoShieldAI/issues)
