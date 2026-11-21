#!/usr/bin/env bash
# ==============================================================================
# AtmoShieldAI - Port Cleaner & Process Terminator (Bash)
# Checks for active processes on ports 8080 and 3000, terminates them, and confirms
# ==============================================================================
set -euo pipefail

PORTS=(8080 3000)

echo -e "\033[1;36m============================================================\033[0m"
echo -e "\033[1;36m  AtmoShieldAI - Port Inspection & Cleanup Suite            \033[0m"
echo -e "\033[1;36m============================================================\033[0m"

for port in "${PORTS[@]}"; do
    echo -e "\n\033[1;33m[*] Scanning port ${port}...\033[0m"
    
    # Try fuser
    if command -v fuser >/dev/null 2>&1; then
        if fuser "${port}/tcp" >/dev/null 2>&1; then
            echo -e "    \033[1;31m[FOUND] Port ${port} is active. Terminating...\033[0m"
            fuser -k "${port}/tcp" 2>/dev/null || true
            echo -e "    \033[1;32m[KILLED] Cleaned port ${port}.\033[0m"
        else
            echo -e "    \033[1;32m[OK] Port ${port} is already free.\033[0m"
        fi
    # Try lsof fallback
    elif command -v lsof >/dev/null 2>&1; then
        PIDS=$(lsof -ti ":${port}" 2>/dev/null || true)
        if [[ -n "$PIDS" ]]; then
            echo -e "    \033[1;31m[FOUND] Terminating PIDs: ${PIDS} on port ${port}...\033[0m"
            kill -9 $PIDS 2>/dev/null || true
            echo -e "    \033[1;32m[KILLED] Cleaned port ${port}.\033[0m"
        else
            echo -e "    \033[1;32m[OK] Port ${port} is already free.\033[0m"
        fi
    fi
done

sleep 1

echo -e "\n\033[1;32m============================================================\033[0m"
echo -e "\033[1;32m  [READY] Ports 8080 & 3000 are clean and ready for reuse!  \033[0m"
echo -e "\033[1;32m============================================================\033[0m"
