"""Collect optional deployment settings locally, without making provider calls."""
import os
import re
import tempfile
from getpass import getpass
from pathlib import Path
from urllib.parse import urlsplit

from dotenv import dotenv_values, set_key

VOICE = ("SARVAM_ORG_ID", "SARVAM_WORKSPACE_ID", "SARVAM_APP_ID")
COWORK = ("COWORK_URL", "COWORK_TOKEN")


def collect(name):
    value = getpass(f"{name} (hidden, Return keeps existing value) ").strip()
    if not value:
        return None
    if not value.isprintable() or any(c.isspace() for c in value) or "${" in value:
        raise SystemExit(f"Invalid {name}. No changes saved.")
    if name in VOICE and not re.fullmatch(r"[A-Za-z0-9_-]+", value):
        raise SystemExit("Enter the ID alone. No changes saved.")
    if name == "COWORK_URL":
        url = urlsplit(value)
        if (url.scheme != "https" or not url.hostname or url.username is not None
                or not url.hostname.endswith(".sarvam.ai") or url.path in ("", "/")
                or url.fragment or url.port not in (None, 443)):
            raise SystemExit("Expected a Sarvam HTTPS trigger URL. No changes saved.")
    return value


def main():
    path = Path(__file__).with_name(".env")
    if path.is_symlink():
        raise SystemExit("Unexpected settings file.")
    config = dotenv_values(path)
    if config.get("SARVAM_MODE") == "live":
        raise SystemExit("Switch to mock mode before staging new agent settings.")
    print("Local setup only. No API key needed. No calls or deployments.")
    changes = {}
    for product, fields in [("Voice Agents", VOICE), ("Cowork", COWORK)]:
        missing = [key for key in fields if not config.get(key)]
        print(product, "Missing " + ", ".join(missing) if missing else "Settings present, access unverified")
        if input("Configure this product? [y/N] ").strip().lower() == "y":
            for field in fields:
                value = collect(field)
                if value:
                    changes[field] = value
            if not all((config | changes).get(key) for key in fields):
                raise SystemExit("Incomplete settings. No changes saved.")
    if not changes:
        return
    with tempfile.TemporaryDirectory(dir=path.parent) as folder:
        stage = Path(folder) / ".env"
        stage.write_bytes(path.read_bytes() if path.exists() else b"")
        for name, value in {**changes, "SARVAM_MODE": "mock"}.items():
            set_key(str(stage), name, value)
        stage.chmod(0o600)
        os.replace(stage, path)
    print("Saved locally in mock mode. Provider access remains untested.")


if __name__ == "__main__":
    main()
