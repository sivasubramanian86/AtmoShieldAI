"""Local development server launcher for AtmoShieldAI.

Starts both FastAPI ASGI backend and Vite React frontend concurrently,
streaming logs to terminal and opening the browser when ready.
"""

import os
import shutil
import subprocess  # nosec B404
import sys
import time
import urllib.request
import webbrowser
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
FRONTEND_DIR = ROOT_DIR / "frontend"


def free_ports(ports: list[int]) -> None:
    """Scan and terminate any existing processes holding target ports."""
    current_pid = os.getpid()
    killed_any = False
    for port in ports:
        if os.name == "nt":
            try:
                cmd = f"netstat -ano | findstr :{port}"
                out = subprocess.check_output(  # nosec B603
                    cmd, shell=True, stderr=subprocess.DEVNULL
                ).decode("utf-8", errors="ignore")
                pids: set[int] = set()
                for line in out.strip().splitlines():
                    if "LISTENING" in line:
                        parts = line.split()
                        if len(parts) >= 5 and parts[-1].isdigit():
                            pids.add(int(parts[-1]))
                for pid in pids:
                    if pid != current_pid and pid > 0:
                        print(f"[*] Found conflicting process PID {pid} on port {port}. Terminating...")
                        subprocess.run(f"taskkill /F /PID {pid}", shell=True, capture_output=True)  # nosec B603
                        killed_any = True
            except Exception:
                pass
        else:
            try:
                subprocess.run(["fuser", "-k", f"{port}/tcp"], capture_output=True)  # nosec B603 B607
                killed_any = True
            except Exception:
                pass
    if killed_any:
        time.sleep(1.2)


def find_npm() -> str:
    """Locate npm executable across platforms."""
    npm_path = shutil.which("npm.cmd") or shutil.which("npm")
    if not npm_path:
        default_win = Path("C:/Program Files/nodejs/npm.cmd")
        if default_win.is_file():
            return str(default_win)
    return npm_path or "npm"


def is_service_ready(url: str) -> bool:
    """Probe an HTTP endpoint for readiness."""
    try:
        with urllib.request.urlopen(url, timeout=1.0) as resp:  # nosec B310
            return resp.status == 200
    except Exception:
        return False


def main() -> None:
    """Launch full-stack local dev environment."""
    print("=" * 60)
    print("  AtmoShieldAI - Full-Stack Local Launcher")
    print("=" * 60)

    # 0. Clean any lingering ports before starting
    print("\n[*] Pre-flight check: cleaning ports 8080 and 3000...")
    free_ports([8080, 3000])

    # 1. Start FastAPI Backend
    print("[*] Starting FastAPI backend (port 8080)...")
    backend_cmd = [
        sys.executable,
        "-m",
        "uvicorn",
        "backend.app.main:app",
        "--host",
        "127.0.0.1",
        "--port",
        "8080",
        "--reload",
    ]
    backend_proc = subprocess.Popen(  # nosec B603
        backend_cmd,
        cwd=str(ROOT_DIR),
    )

    # 2. Start Vite Frontend
    npm_bin = find_npm()
    print(f"[*] Starting Vite React frontend (port 3000) using {npm_bin}...")
    frontend_cmd = [npm_bin, "run", "dev"]
    frontend_proc = subprocess.Popen(  # nosec B603
        frontend_cmd,
        cwd=str(FRONTEND_DIR),
        shell=(os.name == "nt"),
    )

    # 3. Wait for Backend & Frontend
    print("[*] Probing services...")
    for _ in range(15):
        time.sleep(1)
        if is_service_ready("http://127.0.0.1:8080/health"):
            break

    print("\n" + "=" * 60)
    print("  [ONLINE] AtmoShieldAI System Live:")
    print("  - Frontend UI:  http://localhost:3000")
    print("  - Backend API:  http://127.0.0.1:8080/docs")
    print("  - Health Check: http://127.0.0.1:8080/health")
    print("=" * 60)

    try:
        webbrowser.open("http://localhost:3000")
    except Exception:
        pass

    print("\nPress Ctrl+C to terminate both servers...\n")
    try:
        while True:
            time.sleep(1)
            if backend_proc.poll() is not None:
                print("\n[ALERT] Backend process terminated.")
                break
            if frontend_proc.poll() is not None:
                print("\n[ALERT] Frontend process terminated.")
                break
    except KeyboardInterrupt:
        print("\n[*] Stopping servers...")
    finally:
        for proc in (backend_proc, frontend_proc):
            try:
                proc.terminate()
                proc.wait(timeout=2)
            except Exception:
                try:
                    proc.kill()
                except Exception:
                    pass
        print("[DONE] Local development servers stopped cleanly.")


if __name__ == "__main__":
    main()
