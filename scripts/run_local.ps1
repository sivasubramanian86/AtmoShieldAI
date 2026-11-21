<#
.SYNOPSIS
  AtmoShieldAI - Full-Stack Local Launcher (PowerShell Wrapper)
#>
$rootDir = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
python "$rootDir\scripts\dev_server.py"
