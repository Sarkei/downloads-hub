#!/usr/bin/env bash
#
# Deploy Downloads: Image aus dem Repo bauen, Compose in der Produktion neu starten, prüfen.
#
# Gebaut wird aus SOURCE_DIR (dieses Repo), gestartet wird in COMPOSE_DIR mit der echten
# .env. Wer im Compose-Verzeichnis baut, baut dessen alte Code-Kopie — der Grund, warum
# Downloads bis 12.12.2026 wochenlang einen alten Stand ausgeliefert hat.
#
# Rollback: der vorherige Live-Stand liegt als Image-Tag rollback-<datum>-<sha>.
#   docker image tag downloads-hub:rollback-… downloads-hub:latest && docker compose up -d --no-build downloads-hub

set -euo pipefail

COMPOSE_DIR="${COMPOSE_DIR:-/volume1/docker/compose_files/downloads_hub}"
SOURCE_DIR="${SOURCE_DIR:-$(cd "$(dirname "$0")/.." && pwd)}"
IMAGE="${IMAGE:-downloads-hub:latest}"
HEALTH_URL="${HEALTH_URL:-https://downloads.nas-timgreen.com/healthz}"
VERSION_URL="${VERSION_URL:-${HEALTH_URL%/healthz}/api/version}"
USER_AGENT="${USER_AGENT:-Mozilla/5.0}"

# Im Agent-Container ist /volume1 nicht sichtbar, dort liegt es unter /host.
[ -d "$COMPOSE_DIR" ] || COMPOSE_DIR="/host/compose_files/downloads_hub"
[ -d "$SOURCE_DIR" ] || SOURCE_DIR="$(cd "$(dirname "$0")/.." && pwd)"
[ -d "$COMPOSE_DIR" ] || { echo "[deploy] Compose-Verzeichnis fehlt" >&2; exit 1; }
[ -f "$COMPOSE_DIR/.env" ] || { echo "[deploy] Stack-.env fehlt" >&2; exit 1; }

for cmd in git python3 curl docker; do
  command -v "$cmd" >/dev/null 2>&1 || {
    echo "[deploy] Erforderliches Werkzeug fehlt: $cmd" >&2
    exit 1
  }
done
python3 -c 'from PIL import Image' >/dev/null 2>&1 || {
  echo "[deploy] Pillow fehlt; Symbolprüfung nicht überspringbar" >&2
  exit 1
}

cd "$SOURCE_DIR"
SHA="$(git rev-parse --short HEAD)"
VERSION="$(python3 -c 'import json;print(json.load(open("package.json"))["version"])')"
TAG="$(date +%Y%m%d)-$SHA"

VORHER_JSON="$(curl -fsS -A "$USER_AGENT" "$VERSION_URL")"
VORHER_SHA="$(python3 -c 'import json,sys;print(json.loads(sys.argv[1])["sha"])' "$VORHER_JSON")"
VORHER_VERSION="$(python3 -c 'import json,sys;print(json.loads(sys.argv[1])["version"])' "$VORHER_JSON")"
if docker image inspect "$IMAGE" >/dev/null 2>&1; then
  ROLLBACK_TAG="rollback-$(date +%Y%m%d)-$VORHER_SHA"
  docker image tag "$IMAGE" "downloads-hub:$ROLLBACK_TAG"
  echo "[deploy] vorheriger Live-Stand $VORHER_VERSION ($VORHER_SHA) gesichert als $ROLLBACK_TAG"
fi

# Symbole vor dem Bau vergleichen. Fehlendes Python oder Pillow ist oben bereits
# ein harter Abbruch; ein veraltetes Symbol darf niemals still durchgehen.
python3 scripts/symbole-bauen.py --check

# env_file überschreibt Image-ENV. Explizite Versions-Pins müssen zum Build passen.
PIN_VERSION="$(sed -n 's/^APP_VERSION=//p' "$COMPOSE_DIR/.env" | tail -n 1)"
PIN_SHA="$(sed -n 's/^GIT_SHA=//p' "$COMPOSE_DIR/.env" | tail -n 1)"
if [ -n "$PIN_VERSION" ] && [ "$PIN_VERSION" != "$VERSION" ]; then
  echo "[deploy] Stack-.env pinnt APP_VERSION=$PIN_VERSION statt $VERSION" >&2
  exit 1
fi
if [ -n "$PIN_SHA" ] && [ "$PIN_SHA" != "$SHA" ]; then
  echo "[deploy] Stack-.env pinnt GIT_SHA=$PIN_SHA statt $SHA" >&2
  exit 1
fi

docker build \
  --build-arg "GIT_SHA=$SHA" \
  --build-arg "APP_VERSION=$VERSION" \
  -t "$IMAGE" \
  -t "downloads-hub:$TAG" \
  .

cd "$COMPOSE_DIR"
docker compose up -d --no-build --no-deps downloads-hub

LETZTES_JSON=""
for i in $(seq 1 60); do
  if LETZTES_JSON="$(curl -fsS -A "$USER_AGENT" "$VERSION_URL" 2>/dev/null)"; then
    if python3 -c 'import json,sys; d=json.loads(sys.argv[1]); raise SystemExit(0 if d.get("version") == sys.argv[2] and d.get("sha") == sys.argv[3] else 1)' "$LETZTES_JSON" "$VERSION" "$SHA"; then
      echo "[deploy] live nach $((i * 2))s: $VERSION ($SHA)"
      echo "$LETZTES_JSON"
      exit 0
    fi
  fi
  sleep 2
done

echo "[deploy] FEHLGESCHLAGEN: $VERSION_URL bestätigt nicht $VERSION ($SHA)" >&2
echo "[deploy] letzte Antwort: $LETZTES_JSON" >&2
docker inspect -f '{{.State.Status}} {{.State.Health.Status}}' media_downloads_hub >&2 || true
exit 1
