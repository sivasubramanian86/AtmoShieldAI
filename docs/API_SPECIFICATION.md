# AtmoShieldAI REST & WebSocket API Specification

## Overview

The AtmoShieldAI API is built on FastAPI with strict Pydantic v2 validation contracts, OpenAPI 3.1 schema definitions, and Model Armor OWASP Top 10 for LLMs security filtering.

- **Base URL:** `/api/v1`
- **Specification Format:** OpenAPI 3.1
- **Interactive Swagger UI:** `/docs`
- **ReDoc Documentation:** `/redoc`
- **Health Probe:** `/health`

---

## 1. System Health & Probes

### `GET /health`
Liveness and readiness probe for container orchestrators (Google Cloud Run / Kubernetes).

**Response (200 OK):**
```json
{
  "status": "healthy",
  "service": "AtmoShieldAI-Backend",
  "environment": "production"
}
```

---

## 2. Telemetry & Atmospheric Boundary Layer

### `GET /api/v1/telemetry/forecast`
Fetches diurnal 24-hour planetary boundary layer forecast and thermal inversion risk curve for a target city.

**Query Parameters:**
- `city` (string, optional, default: `"New Delhi"`): City name.
- `date` (string, optional, ISO YYYY-MM-DD): Target forecast date.

**Response (200 OK):**
```json
{
  "city": "New Delhi",
  "date": "2026-11-21",
  "peak_pm25_hour": 4,
  "peak_pm25_value": 485.0,
  "valley_pm25_hour": 14,
  "valley_pm25_value": 92.0,
  "summary": "Severe shallow nocturnal inversion trapping emissions below 180m until 09:00. Thermal solar clearance valley opens 12:15 - 15:45.",
  "hourly_forecast": [
    {
      "hour": 4,
      "time_label": "04:00",
      "pm25": 485.0,
      "pm10": 620.0,
      "aqi": 490,
      "temperature_c": 11.5,
      "humidity_pct": 88,
      "boundary_layer_height_m": 120,
      "inversion_risk": "severe",
      "dispersion_index": 12,
      "is_inversion_hazard": true,
      "is_convective_valley": false
    }
  ]
}
```

### `GET /api/v1/telemetry/current`
Fetches current hour atmospheric conditions (Google Air Quality API -> WAQI live feed -> deterministic diurnal fallback).

### `GET /api/v1/telemetry/gps`
Resolves GPS coordinates (`latitude` in `[-90, 90]`, `longitude` in `[-180, 180]`) via Haversine distance to the nearest metropolitan airshed and returns its 24-hour `DiurnalForecast`.

---

## 3. Household Family Management

### `POST /api/v1/family`
Registers or updates household demographic profile and clinical vulnerability weights.

**Request Body:**
```json
{
  "id": "fam-delhi-001",
  "family_name": "Sharma Household",
  "city": "New Delhi",
  "neighborhood": "Rohini Sector 14",
  "housing_type": "apartment",
  "members": [
    {
      "id": "mem-001",
      "name": "Ramesh Sharma",
      "cohort": "senior",
      "age": 71,
      "conditions": ["copd", "cardiovascular"],
      "default_mask": "surgical"
    }
  ]
}
```

---

## 4. Routine Shifter & Exposure Minimization

### `POST /api/v1/routines/optimize`
Applies diurnal solar valley shifting algorithm to minimize toxic microgram intake.

**Request Body:**
```json
{
  "family_id": "fam-delhi-001",
  "activities": [
    {
      "id": "act-001",
      "member_id": "mem-001",
      "activity_name": "Morning Walk",
      "activity_type": "outdoor_exercise",
      "scheduled_hour": 6,
      "duration_minutes": 45,
      "is_outdoor": true,
      "mask_used": "none"
    }
  ]
}
```

**Response (200 OK):**
```json
{
  "plan_id": "plan-7741",
  "family_id": "fam-delhi-001",
  "total_pm25_avoided_ug": 8432.5,
  "total_cigarettes_avoided": 17.42,
  "optimizations": [
    {
      "activity_id": "act-001",
      "member_name": "Ramesh Sharma",
      "activity_name": "Morning Walk",
      "original_start_hour": 6,
      "optimized_start_hour": 13,
      "time_shift_hours": 7,
      "original_exposure_pm25_ug": 3120.0,
      "optimized_exposure_pm25_ug": 412.5,
      "pm25_avoided_ug": 2707.5,
      "recommended_barrier": "n95_respirator",
      "clearance_explanation": "Shifted into midday solar convective boundary layer clearance window."
    }
  ]
}
```

---

## 5. IAQ Studio & Purifier Audit

### `POST /api/v1/iaq/audit`
Executes Multi-Criteria Decision Analysis (MCDA) to size room CADR and rank Corsi-Rosenthal purifiers against commercial HEPA.

---

## 6. Cryptographic Impact Ledger

### `POST /api/v1/impact/receipt`
Issues an immutable, tamper-evident SHA-256 signed receipt of prevented lung particulate dose formatted according to RFC 8785 Canonical JSON.

---

## 7. Multi-Agent Swarm Orchestration

### `POST /api/v1/workflow/execute`
Runs the complete multi-agent DAG (Sentinel -> Vulnerability -> Chrono -> IAQ -> Ledger) in a single asynchronous request.

### `POST /api/v1/workflow/triage`
Model Armor sanitized intent classifier for natural language household inquiries.

### `POST /api/v1/workflow/hologram/chat`
Prana 3D Hologram Live Assistant multimodal guidance endpoint backed by Vertex AI Gemini Live Native Audio (`24kHz` PCM WAV with `gTTS` MP3 fallback) and Agentic RAG scientific grounding.

**Request Body:**
```json
{
  "query": "When can grandfather safely go for a walk today?",
  "city": "New Delhi",
  "elder_mode": true,
  "language": "en",
  "voice_persona": "kore"
}
```
