"""Start the local voice-enabled preview with the backend key mounted as a secret."""
from pathlib import Path
import os
import subprocess
from dotenv import dotenv_values

root = Path(__file__).resolve().parent
key = dotenv_values(root / "backend/.env").get("SARVAM_API_KEY")
if not key:
    raise SystemExit("Set SARVAM_API_KEY in backend/.env first.")
compose = ["docker", "compose", "-f", "docker-compose.yml", "-f", "compose.voice.yml"]
subprocess.run(["docker","compose","build","--builder","invox-local"], cwd=root, check=True)
subprocess.run(compose + ["up","--no-build","-d","--wait"], cwd=root,
               env={**os.environ, "INVOX_SAARAS_KEY":key}, check=True)
