#!/bin/sh
set -eu
cd "$(dirname "$0")"
root=$PWD
python=${PYTHON:-"$root/backend/.venv/bin/python"}
if [ ! -x "$python" ]; then python="$root/../.venv-demo/bin/python"; fi
test -x "$python" || { echo "Install backend dependencies first (see README)."; exit 1; }
test -x frontend/node_modules/.bin/next || { echo "Run npm ci in frontend first."; exit 1; }
export LOCAL_PREVIEW=1 NEXT_TELEMETRY_DISABLED=1 NEXT_PUBLIC_DEMO=1 NEXT_PUBLIC_API_URL=/api DEMO_BACKEND=http://127.0.0.1:18374
work=$(mktemp -d)
trap 'if [ -n "${api:-}" ]; then kill "$api" 2>/dev/null || true; fi; if [ -n "${ui:-}" ]; then kill "$ui" 2>/dev/null || true; fi; "$python" -c "import shutil,sys; shutil.rmtree(sys.argv[1])" "$work"' EXIT
trap 'exit 0' INT TERM
cd frontend
cp -R src public package*.json *.ts *.mjs tsconfig.json "$work/"
ln -s "$PWD/node_modules" "$work/node_modules"
cd "$work"
NEXT_PUBLIC_DEMO=1 npm run build -- --webpack
(cd "$root/backend" && exec "$python" -m uvicorn demo:app --host 127.0.0.1 --port 18374 --no-access-log) &
api=$!
for attempt in $(seq 1 60); do
  kill -0 "$api"
  if curl --noproxy '*' -fsS http://127.0.0.1:18374/health 2>/dev/null | grep -q '"mode":"mock"'; then break; fi
  sleep 1
done
kill -0 "$api"
node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3210 &
ui=$!
sleep 2
kill -0 "$ui"
"$python" "$root/backend/check_demo.py" http://127.0.0.1:3210
echo 'Open http://127.0.0.1:3210 — Ctrl+C to stop.'
wait "$ui"
