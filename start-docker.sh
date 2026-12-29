#!/bin/sh
# Build separately from the default Docker Desktop cache, without changing its builder.
set -eu
cd "$(dirname "$0")"
docker compose config --quiet
if ! docker buildx inspect invox-local >/dev/null 2>&1; then
  docker buildx create --name invox-local --driver docker-container
fi
docker compose build --builder invox-local
docker compose up --no-build --detach --wait --wait-timeout 120
echo "InvoX mock preview: http://127.0.0.1:3211"
