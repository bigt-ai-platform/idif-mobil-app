#!/usr/bin/env bash
# deploy/dns.sh — set explicit Cloudflare A records for the IDIF web hosts.
#
# Uses the home Cloudflare credentials in ~/.cloudflared/token.sh (the same
# token ../pm's setup-cloudflare-dns.sh uses). The zone has a wildcard
# *.bigt.ai A record; these explicit records override it and document the
# intended target.
#
#   ./deploy/dns.sh                    # idif.bigt.ai, www., eu.
#   ./deploy/dns.sh --all-regions      # also asia./us. from region.conf
#   ./deploy/dns.sh --dry-run
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SCRIPT_DIR="$ROOT/deploy"
# shellcheck source=region.conf
source "$SCRIPT_DIR/region.conf"

TOKEN_FILE="${TOKEN_FILE:-$HOME/.cloudflared/token.sh}"
[ -f "$TOKEN_FILE" ] || { echo "missing Cloudflare token file: $TOKEN_FILE" >&2; exit 1; }
# shellcheck source=/dev/null
source "$TOKEN_FILE"
TOKEN="${CLOUDFLARE_API_TOKEN:-${CF_API_TOKEN:-}}"
[ -n "$TOKEN" ] || { echo "no CLOUDFLARE_API_TOKEN/CF_API_TOKEN in $TOKEN_FILE" >&2; exit 1; }

ZONE_ID="${CF_ZONE_ID:-}"
if [ -z "$ZONE_ID" ]; then
  ZONE_ID="$(curl -sS "https://api.cloudflare.com/client/v4/zones?name=bigt.ai" \
    -H "Authorization: Bearer $TOKEN" \
    | python3 -c 'import json,sys; d=json.load(sys.stdin); print(d["result"][0]["id"] if d.get("result") else "")')"
fi
[ -n "$ZONE_ID" ] || { echo "could not resolve Cloudflare zone bigt.ai" >&2; exit 1; }

ALL_REGIONS=0
DRY=0
for a in "$@"; do
  case "$a" in
    --all-regions) ALL_REGIONS=1 ;;
    --dry-run) DRY=1 ;;
    -h|--help) sed -n '2,13p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "unknown arg: $a" >&2; exit 1 ;;
  esac
done

api() {
  local method="$1" path="$2" data="${3:-}"
  if [ -n "$data" ]; then
    curl -sS -X "$method" "https://api.cloudflare.com/client/v4$path" \
      -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
      -d "$data"
  else
    curl -sS -X "$method" "https://api.cloudflare.com/client/v4$path" \
      -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json"
  fi
}

upsert_a() {
  local name="$1" ip="$2"
  echo "== $name -> $ip"
  if [ "$DRY" = 1 ]; then
    echo "   [dry-run] would upsert A record"
    return 0
  fi
  local existing id response
  existing="$(api GET "/zones/$ZONE_ID/dns_records?type=A&name=$name")"
  id="$(printf '%s' "$existing" | python3 -c 'import json,sys; d=json.load(sys.stdin); print(d["result"][0]["id"] if d.get("result") else "")')"
  if [ -n "$id" ]; then
    response="$(api PUT "/zones/$ZONE_ID/dns_records/$id" \
      "{\"type\":\"A\",\"name\":\"$name\",\"content\":\"$ip\",\"ttl\":1,\"proxied\":false}")"
  else
    response="$(api POST "/zones/$ZONE_ID/dns_records" \
      "{\"type\":\"A\",\"name\":\"$name\",\"content\":\"$ip\",\"ttl\":1,\"proxied\":false}")"
  fi
  printf '%s' "$response" | python3 -c '
import json, sys
d = json.load(sys.stdin)
if not d.get("success"):
    print("   failed:", d.get("errors"))
    raise SystemExit(1)
r = d["result"]
print("   %s %s -> %s proxied=%s" % (r["type"], r["name"], r["content"], r.get("proxied")))
'
}

# Europa is the live region. Keep the region config's eu.* alias explicit too.
upsert_a "idif.bigt.ai" "${REGION_VM[europa]}"
upsert_a "www.idif.bigt.ai" "${REGION_VM[europa]}"
upsert_a "eu.idif.bigt.ai" "${REGION_VM[europa]}"

if [ "$ALL_REGIONS" = 1 ]; then
  for r in "${REGIONS[@]}"; do
    [ "$(REGION_DOMAIN[$r])" = "idif.bigt.ai" ] && continue
    upsert_a "${REGION_DOMAIN[$r]}" "${REGION_VM[$r]}"
  done
fi

if [ "$DRY" = 0 ]; then
  echo
  echo "== DNS check"
  for h in idif.bigt.ai www.idif.bigt.ai eu.idif.bigt.ai; do
    printf '%-22s %s\n' "$h" "$(dig +short A "$h" | head -1)"
  done
  [ "$ALL_REGIONS" = 0 ] || for r in "${REGIONS[@]}"; do
    h="${REGION_DOMAIN[$r]}"
    printf '%-22s %s\n' "$h" "$(dig +short A "$h" | head -1)"
  done
fi
