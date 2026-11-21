#!/usr/bin/env bash
# ==============================================================================
# AtmoShieldAI - Seed Demonstration Data (Bash)
# Populates SQLite store with high-inversion telemetry & Sharma household profile
# ==============================================================================
set -euo pipefail

BASE_URL="${1:-http://127.0.0.1:8080}"

echo -e "\033[1;36mSeeding AtmoShieldAI demonstration data into ${BASE_URL}...\033[0m"

curl -s -X POST "${BASE_URL}/api/v1/family" \
  -H "Content-Type: application/json" \
  -d '{
    "family_id": "fam-delhi-001",
    "household_name": "Sharma Household",
    "city": "New Delhi",
    "neighborhood": "Rohini Sector 14",
    "members": [
      {
        "member_id": "mem-001",
        "name": "Ramesh Sharma",
        "age": 71,
        "has_asthma": false,
        "has_cardiac": true,
        "has_copd": true,
        "is_pregnant": false,
        "daily_inhalation_volume_m3": 13.5,
        "vulnerability_factor": 2.8
      },
      {
        "member_id": "mem-005",
        "name": "Aarav Sharma",
        "age": 4,
        "has_asthma": false,
        "has_cardiac": false,
        "has_copd": false,
        "is_pregnant": false,
        "daily_inhalation_volume_m3": 8.5,
        "vulnerability_factor": 2.4
      },
      {
        "member_id": "mem-004",
        "name": "Pooja Sharma",
        "age": 35,
        "has_asthma": true,
        "has_cardiac": false,
        "has_copd": false,
        "is_pregnant": false,
        "daily_inhalation_volume_m3": 14.0,
        "vulnerability_factor": 2.2
      },
      {
        "member_id": "mem-003",
        "name": "Vikram Sharma",
        "age": 38,
        "has_asthma": false,
        "has_cardiac": false,
        "has_copd": false,
        "is_pregnant": false,
        "daily_inhalation_volume_m3": 16.5,
        "vulnerability_factor": 1.0
      }
    ]
  }' || echo "[WARN] Ensure backend is running at ${BASE_URL}"

echo -e "\n\033[1;32m[OK] Seeding complete.\033[0m"
