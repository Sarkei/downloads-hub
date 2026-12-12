#!/usr/bin/env bash
#
# Deploy Downloads: Image aus dem Repo bauen, Compose in der Produktion neu starten, prüfen.
#
# Gebaut wird aus SOURCE_DIR (dieses Repo), gestartet wird in COMPOSE_DIR mit der echten
# .env. Wer im Compose-Verzeichnis baut, baut dessen alte Code-Kopie — der Grund, warum
# Downloads bis 12.12.2026 wochenlang einen alten Stand ausgeliefert hat.
#
# Rollback: der vorherige Stand liegt als Image-Tag rollback-<datum>-<sha>.
#   docker image tag downloads-hub:rollback-… downloads-hub:latest && docker compose up -d --no-build downloads-hub

set -euo pipefail

COMPOSE_DIR="${COMPOSE_DIR:-/volume1/docker/compose_files/downloads_hub}"
SOURCE_DIR="${SOURCE_DIR:-/volume1/docker/compose_files/downloads_hub}"
IMAGE="${IMAGE:-downloads-hub:latest}"
HEALTH_URL="${HEALTH_URL:-https://downloads.nas-timgreen.com/healthz}"

# Im Agent-Container ist /volume1 nicht sichtbar, dort liegt es unter /host.
[ -d "$COMPOSE_DIR" ] || COMPOSE_DIR="/host/compose_files/downloads_hub"
[ -d "$SOURCE_DIR" ] || SOURCE_DIR="$(cd "$(dirname "$0")/.." && pwd)"

cd "$SOURCE_DIR"
SHA="$(git rev-parse --short HEAD 2>/dev/null || echo nogit)"
VERSION="$(python3 -c 'import json;print(json.load(open("package.json"))["version"])' 2>/dev/null || echo 0.0.0)"
TAG="$(date +%Y%m%d)-$SHA"

if docker image inspect "$IMAGE" >/dev/null 2>&1; then
  docker image tag "$IMAGE" "downloads-hub:rollback-$TAG"
  echo "[deploy] vorheriger Stand gesichert als rollback-$TAG"
fi

# Symbole vor dem Bau vergleichen: ein App-Symbol, das im Nachbarprojekt neu
# gezeichnet wurde, soll hier nicht monatelang alt stehen bleiben.
if command -v python3 >/dev/null 2>&1; then
  python3 scripts/symbole-bauen.py --check
else
  echo "[icon] python3 fehlt — Symbolprüfung übersprungen" >&2
fi

docker build \
  --build-arg "GIT_SHA=$SHA" \
  --build-arg "APP_VERSION=$VERSION" \
  -t "$IMAGE" \
  -t "downloads-hub:$TAG" \
  .

cd "$COMPOSE_DIR"
docker compose up -d --no-build --no-deps downloads-hub

for i in $(seq 1 60); do
  if curl -fsS "$HEALTH_URL" >/dev/null 2>&1; then
    echo "[deploy] live nach $((i * 2))s — $VERSION ($SHA)"
    curl -fsS "$HEALTH_URL"; echo
    exit 0
  fi
  sleep 2
done

echo "[deploy] FEHLGESCHLAGEN: $HEALTH_URL antwortet nicht" >&2
docker inspect -f '{{.State.Status}} {{.State.Health.Status}}' downloads-hub >&2 || true
exit 1
