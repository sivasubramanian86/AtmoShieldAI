<#
.SYNOPSIS
  AtmoShieldAI - Kill Stale Ports & Restart Local Dev Servers (PowerShell)
#>

$rootDir = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path

# 1. Clean existing ports first
& "$PSScriptRoot\clean_ports.ps1"

# 2. Launch fresh full-stack dev environment
Write-Host "`n[*] Starting fresh servers..." -ForegroundColor Cyan
python "$rootDir\scripts\dev_server.py"
