#!/usr/bin/env bash
#
# Deploy der Downloads-Seite: Image bauen (mit Typprüfung und Tests im Bau),
# Compose neu starten, Healthcheck über das Container-Netz prüfen.
#
# Das Compose-Verzeichnis liegt getrennt vom Git-Checkout, deshalb sind beide
# Pfade überschreibbar:
#   SOURCE_DIR="/home/nasadmin/Google Drive/projekte/downloads_hub"
#   COMPOSE_DIR=/host/compose_files/downloads_hub
#
# Wichtig: niemals `docker compose up` im Repo-Ordner ausführen — gleicher
# Projektname, fremde Container gelten als Waisen und werden gelöscht.
#
# Rollback:
#   docker image tag downloads-hub:rollback-<tag> downloads-hub:latest
#   docker compose -f "$COMPOSE_DIR/docker-compose.yml" up -d --no-deps downloads-hub

set -euo pipefail

SOURCE_DIR="${SOURCE_DIR:-/home/nasadmin/Google Drive/projekte/downloads_hub}"
COMPOSE_DIR="${COMPOSE_DIR:-/host/compose_files/downloads_hub}"
IMAGE="${IMAGE:-downloads-hub:latest}"
NETZ="${NETZ:-cloudflare-tunnel-net}"

cd "$SOURCE_DIR"
SHA="$(git rev-parse --short HEAD 2>/dev/null || echo nogit)"
VERSION="$(python3 -c 'import json;print(json.load(open("package.json"))["version"])' 2>/dev/null || echo 0.0.0)"
TAG="$(date +%Y%m%d-%H%M)-$SHA"

if [ ! -d "$COMPOSE_DIR" ]; then
  echo "[deploy] Compose-Verzeichnis fehlt: $COMPOSE_DIR" >&2
  exit 1
fi

if docker image inspect "$IMAGE" >/dev/null 2>&1; then
  docker image tag "$IMAGE" "downloads-hub:rollback-$TAG"
  echo "[deploy] alter Stand gesichert als downloads-hub:rollback-$TAG"
fi

# Sperre gegen veraltete App-Symbole: die Bilder werden aus den Nachbarprojekten
# übernommen, nicht hier gezeichnet. Ändert eine App ihr Symbol, merkt das sonst
# niemand — die Seite zeigt weiter das alte. Deshalb vor dem Bau vergleichen.
if command -v python3 >/dev/null 2>&1; then
  python3 scripts/symbole-bauen.py --check || {
    echo "[deploy] abgebrochen: App-Symbole sind veraltet (siehe oben)" >&2
    exit 1
  }
else
  echo "[deploy] Warnung: python3 fehlt, Symbolprüfung übersprungen" >&2
fi

docker build \
  --build-arg "APP_VERSION=$VERSION" \
  --build-arg "GIT_SHA=$SHA" \
  -t "$IMAGE" \
  -t "downloads-hub:$TAG" \
  .

cd "$COMPOSE_DIR"
docker compose up -d --no-deps downloads-hub

if [ "$(docker inspect -f '{{.State.Running}}' downloads-hub 2>/dev/null || echo false)" != "true" ]; then
  echo "[deploy] Container läuft nicht — starte nach"
  docker start downloads-hub
fi

# 127.0.0.1 im Agent-Container ist nicht der NAS. Der Healthcheck läuft deshalb
# in einem Wegwerf-Container am selben Netz und spricht den Dienst per Name an.
for i in $(seq 1 60); do
  if docker run --rm --network "$NETZ" node:20-alpine \
      node -e "fetch('http://downloads-hub:3000/api/version').then(r=>r.json()).then(v=>{console.log(JSON.stringify(v));process.exit(v.version==='$VERSION'?0:1)}).catch(()=>process.exit(1))"; then
    echo "[deploy] healthy nach $((i * 2))s — Version $VERSION ($SHA)"
    exit 0
  fi
  sleep 2
done

echo "[deploy] Healthcheck nach 120s rot. Rollback-Kandidat: downloads-hub:rollback-$TAG" >&2
docker logs --tail 40 downloads-hub >&2 || true
exit 1
