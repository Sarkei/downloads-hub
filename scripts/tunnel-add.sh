#!/usr/bin/env bash
# Haengt die Downloads-Seite an den Cloudflare-Tunnel: Ingress, DNS, optional Access.
# Idempotent: vorhandene Eintraege werden erkannt und nicht doppelt angelegt.
# Aufruf: scripts/tunnel-add.sh [host] [service]
#   scripts/tunnel-add.sh downloads.nas-timgreen.com downloads-hub:3000 --public
# Ohne --public wird eine Access-Policy fuer ACCESS_EMAILS angelegt.
# DRY_RUN=1 zeigt nur, was passieren wuerde.
set -euo pipefail

HOST=${1:-downloads.nas-timgreen.com}
SERVICE=${2:-downloads-hub:3000}
MODE=${3:-}
: "${CF_API_TOKEN:?CF_API_TOKEN fehlt}"
ZONE_NAME=${CF_ZONE_NAME:-nas-timgreen.com}
API=https://api.cloudflare.com/client/v4
DRY_RUN=${DRY_RUN:-0}

call() { # call METHOD PATH [DATA]
  local method=$1 path=$2 data=${3:-}
  if [[ "$DRY_RUN" == "1" && "$method" != "GET" ]]; then
    echo "[dry-run] $method $path ${data:+$data}" >&2; return 0
  fi
  if [[ -n "$data" ]]; then
    curl -fsS -X "$method" "$API$path" \
      -H "Authorization: Bearer $CF_API_TOKEN" -H "Content-Type: application/json" \
      --data "$data"
  else
    curl -fsS -X "$method" "$API$path" -H "Authorization: Bearer $CF_API_TOKEN"
  fi
}

ZONE_ID=$(call GET "/zones?name=$ZONE_NAME" | jq -r '.result[0].id // empty')
[[ -n "$ZONE_ID" ]] || { echo "Zone $ZONE_NAME nicht gefunden" >&2; exit 1; }
ACCOUNT_ID=$(call GET "/zones/$ZONE_ID" | jq -r '.result.account.id')

# Tunnel bestimmen: der, dessen Ingress bereits Hostnamen dieser Zone bedient.
if [[ -z "${CF_TUNNEL_ID:-}" ]]; then
  TUNNELS=$(call GET "/accounts/$ACCOUNT_ID/cfd_tunnel?is_deleted=false")
  ANZAHL=$(echo "$TUNNELS" | jq '.result | length')
  if [[ "$ANZAHL" == "1" ]]; then
    CF_TUNNEL_ID=$(echo "$TUNNELS" | jq -r '.result[0].id')
  else
    for KANDIDAT in $(echo "$TUNNELS" | jq -r '.result[].id'); do
      if call GET "/accounts/$ACCOUNT_ID/cfd_tunnel/$KANDIDAT/configurations" |
         jq -e --arg z "$ZONE_NAME" '[.result.config.ingress[].hostname // ""] | any(endswith($z))' >/dev/null; then
        CF_TUNNEL_ID=$KANDIDAT
        break
      fi
    done
  fi
fi
[[ -n "${CF_TUNNEL_ID:-}" ]] || { echo "Tunnel nicht eindeutig, CF_TUNNEL_ID setzen" >&2; exit 1; }

echo "== Zone $ZONE_ID, Account $ACCOUNT_ID, Tunnel $CF_TUNNEL_ID"

# 1) Ingress vor den 404-Fallback haengen
CONFIG=$(call GET "/accounts/$ACCOUNT_ID/cfd_tunnel/$CF_TUNNEL_ID/configurations")
if echo "$CONFIG" | jq -e --arg h "$HOST" '.result.config.ingress[] | select(.hostname == $h)' >/dev/null; then
  echo "== Ingress fuer $HOST existiert bereits"
else
  NEU=$(echo "$CONFIG" | jq --arg h "$HOST" --arg s "http://$SERVICE" '
    .result.config
    | (.ingress | map(select(.hostname != null))) as $named
    | .ingress = ($named + [{hostname: $h, service: $s}] + [{service: "http_status:404"}])')
  call PUT "/accounts/$ACCOUNT_ID/cfd_tunnel/$CF_TUNNEL_ID/configurations" "{\"config\":$NEU}" >/dev/null
  echo "== Ingress $HOST -> http://$SERVICE gesetzt"
fi

# 2) DNS-CNAME auf den Tunnel
if call GET "/zones/$ZONE_ID/dns_records?name=$HOST" | jq -e '.result | length > 0' >/dev/null; then
  echo "== DNS fuer $HOST existiert bereits"
else
  call POST "/zones/$ZONE_ID/dns_records" "$(jq -n --arg n "$HOST" --arg c "$CF_TUNNEL_ID.cfargotunnel.com" \
    '{type:"CNAME", name:$n, content:$c, proxied:true, ttl:1}')" >/dev/null
  echo "== DNS-CNAME $HOST -> Tunnel gesetzt"
fi

# 3) Access davor (ausser --public)
if [[ "$MODE" == "--public" ]]; then
  echo "== oeffentlich, kein Access"
  exit 0
fi

: "${ACCESS_EMAILS:?ACCESS_EMAILS fehlt (Komma-getrennt) oder --public angeben}"
if call GET "/accounts/$ACCOUNT_ID/access/apps" |
   jq -e --arg d "$HOST" '.result[] | select(.domain == $d)' >/dev/null; then
  echo "== Access-App fuer $HOST existiert bereits"
  exit 0
fi

APP=$(call POST "/accounts/$ACCOUNT_ID/access/apps" "$(jq -n --arg n "$HOST" --arg d "$HOST" \
  '{name:$n, domain:$d, type:"self_hosted", session_duration:"24h"}')")
APP_ID=$(echo "$APP" | jq -r '.result.id')
INCLUDE=$(echo "$ACCESS_EMAILS" | tr ',' '\n' | jq -R . | jq -s 'map({email:{email:.}})')
call POST "/accounts/$ACCOUNT_ID/access/apps/$APP_ID/policies" "$(jq -n --argjson inc "$INCLUDE" \
  '{name:"Erlaubte Adressen", decision:"allow", include:$inc}')" >/dev/null
echo "== Access-App $APP_ID mit Policy fuer $ACCESS_EMAILS angelegt"
