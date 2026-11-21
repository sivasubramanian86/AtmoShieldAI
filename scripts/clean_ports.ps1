<#
.SYNOPSIS
  AtmoShieldAI - Port Cleaner & Process Terminator (PowerShell)
.DESCRIPTION
  Checks for active processes on ports 8080 and 3000, terminates them forcefully,
  and confirms ports are free.
#>

param(
    [int[]]$Ports = @(8080, 3000)
)

$ErrorActionPreference = "Continue"

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "  AtmoShieldAI - Port Inspection & Cleanup Suite            " -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan

$killedAny = $false

foreach ($port in $Ports) {
    Write-Host "`n[*] Scanning port $port..." -ForegroundColor Yellow
    $netstatOut = netstat -ano | Select-String ":$port\s" | Select-String "LISTENING"
    
    if ($netstatOut) {
        $pids = @()
        foreach ($line in $netstatOut) {
            $tokens = ($line.ToString().Trim() -split '\s+')
            if ($tokens.Count -ge 5) {
                $pidVal = $tokens[-1]
                if ($pidVal -match '^\d+$' -and $pidVal -ne $PID) {
                    $pids += [int]$pidVal
                }
            }
        }
        $pids = $pids | Select-Object -Unique

        foreach ($procId in $pids) {
            try {
                $proc = Get-Process -Id $procId -ErrorAction SilentlyContinue
                $procName = if ($proc) { $proc.ProcessName } else { "Unknown" }
                Write-Host "    [FOUND] Port $port is held by PID $procId ($procName)" -ForegroundColor Red
                Stop-Process -Id $procId -Force -ErrorAction SilentlyContinue
                Write-Host "    [KILLED] Forcefully terminated PID $procId" -ForegroundColor Green
                $killedAny = $true
            } catch {
                Write-Host "    [WARN] Could not kill PID ${procId} - $($_)" -ForegroundColor DarkGray
            }
        }
    } else {
        Write-Host "    [OK] Port $port is already free." -ForegroundColor Green
    }
}

# Wait for TCP TIME_WAIT release
if ($killedAny) {
    Write-Host "`n[*] Waiting for socket teardown..." -ForegroundColor Yellow
    Start-Sleep -Seconds 1
}

# Verification
Write-Host "`n[*] Verification Check:" -ForegroundColor Cyan
foreach ($port in $Ports) {
    $check = netstat -ano | Select-String ":$port\s" | Select-String "LISTENING"
    if ($check) {
        Write-Host "    [ERROR] Port $port is still occupied!" -ForegroundColor Red
    } else {
        Write-Host "    [READY] Port $port is completely free." -ForegroundColor Green
    }
}

Write-Host "`n============================================================" -ForegroundColor Cyan
