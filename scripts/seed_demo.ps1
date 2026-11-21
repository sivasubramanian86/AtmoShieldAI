<#
.SYNOPSIS
  AtmoShieldAI - Seed Demonstration Data (PowerShell)
.DESCRIPTION
  Populates SQLite database with high-inversion Delhi winter telemetry and the Sharma household profile.
#>

param(
    [string]$BaseUrl = "http://127.0.0.1:8080"
)

$ErrorActionPreference = "Stop"

Write-Host "Seeding AtmoShieldAI demonstration data into $BaseUrl..." -ForegroundColor Cyan

# 1. Register Sharma Household
$familyPayload = @{
    family_id = "fam-delhi-001"
    household_name = "Sharma Household"
    city = "New Delhi"
    neighborhood = "Rohini Sector 14"
    members = @(
        @{
            member_id = "mem-001"
            name = "Ramesh Sharma"
            age = 71
            has_asthma = $false
            has_cardiac = $true
            has_copd = $true
            is_pregnant = $false
            daily_inhalation_volume_m3 = 13.5
            vulnerability_factor = 2.8
        },
        @{
            member_id = "mem-005"
            name = "Aarav Sharma"
            age = 4
            has_asthma = $false
            has_cardiac = $false
            has_copd = $false
            is_pregnant = $false
            daily_inhalation_volume_m3 = 8.5
            vulnerability_factor = 2.4
        },
        @{
            member_id = "mem-004"
            name = "Pooja Sharma"
            age = 35
            has_asthma = $true
            has_cardiac = $false
            has_copd = $false
            is_pregnant = $false
            daily_inhalation_volume_m3 = 14.0
            vulnerability_factor = 2.2
        },
        @{
            member_id = "mem-003"
            name = "Vikram Sharma"
            age = 38
            has_asthma = $false
            has_cardiac = $false
            has_copd = $false
            is_pregnant = $false
            daily_inhalation_volume_m3 = 16.5
            vulnerability_factor = 1.0
        }
    )
} | ConvertTo-Json -Depth 5

try {
    $res = Invoke-RestMethod -Uri "$BaseUrl/api/v1/family" -Method Post -Body $familyPayload -ContentType "application/json"
    Write-Host "[OK] Registered family profile: $($res.family_id)" -ForegroundColor Green
} catch {
    Write-Host "[WARN] Backend offline or request failed: $_" -ForegroundColor Yellow
}
