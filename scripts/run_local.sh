#!/usr/bin/env bash
# AtmoShieldAI - Full-Stack Local Launcher (Bash Wrapper)
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
python3 "${ROOT_DIR}/scripts/dev_server.py" || python "${ROOT_DIR}/scripts/dev_server.py"
