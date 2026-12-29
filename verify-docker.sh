#!/bin/sh
# Verify the running Docker preview independently of the native server on 3210.
set -eu
cd "$(dirname "$0")"
docker compose config --quiet
test "$(docker compose port frontend 3000)" = "127.0.0.1:3211"
for service in backend frontend; do
  id=$(docker compose ps -q "$service")
  test "$(docker inspect -f '{{.State.Health.Status}}' "$id")" = healthy
  test "$(docker inspect -f '{{len .Mounts}}' "$id")" = 0
done
api=$(docker compose ps -q backend)
test "$(docker inspect -f '{{len .HostConfig.PortBindings}}' "$api")" = 0
network=$(docker inspect -f '{{range .NetworkSettings.Networks}}{{.NetworkID}}{{end}}' "$api")
test "$(docker network inspect --format '{{.Internal}}' "$network")" = true
docker compose exec -T backend python - <<'PY'
import json, os, pathlib, urllib.request
assert os.getuid() != 0
assert not pathlib.Path('/app/.env').exists()
assert not os.getenv('SARVAM_API_KEY')
with urllib.request.urlopen("http://127.0.0.1:8000/health", timeout=3) as r:
    assert json.load(r) == {"status":"healthy", "mode":"mock"}
print("Container health, internal network and mock mode OK")
PY
docker compose exec -T frontend node -e 'if (!process.getuid() || require("fs").existsSync("/app/.env") || process.env.SARVAM_API_KEY) process.exit(1)'
python=${PYTHON:-backend/.venv/bin/python}
if [ ! -x "$python" ]; then python=../.venv-demo/bin/python; fi
"$python" backend/check_demo.py http://127.0.0.1:3211
