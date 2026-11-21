#!/usr/bin/env bash
# AtmoShieldAI - Kill Stale Ports & Restart Local Dev Servers (Bash)
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"

# 1. Clean ports
bash "${SCRIPT_DIR}/clean_ports.sh"

# 2. Start servers
echo -e "\n\033[1;36m[*] Starting fresh servers...\033[0m"
python3 "${ROOT_DIR}/scripts/dev_server.py" || python "${ROOT_DIR}/scripts/dev_server.py"
