#!/usr/bin/env bash
# deploy/region.sh — deploy the IDIF web + backend to one region VM.
#
# Mirrors ../wallet/deploy/region.sh for the static web service plus
# idif-backend: images -> compose up -> health -> Caddy vhost. No compile
# happens on the VM.
#
#   ./deploy/region.sh deploy europa
#   ./deploy/region.sh deploy asia
#   ./deploy/region.sh caddy europa       # rewrite/reload the Caddy vhost only
#   ./deploy/region.sh status europa
#   ./deploy/region.sh health europa
#   ./deploy/region.sh logs europa
#   ./deploy/region.sh destroy europa
#
# The images are pulled from APP_IMAGE/API_IMAGE, or transferred from
# deploy/.image/*.tar when those are empty. The release manifest pins the image
# IDs so a stale tar or a tag that resolves to different bytes is refused.
set -euo pipefail

RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; NC='\033[0m'

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
# shellcheck source=region.conf
source "$SCRIPT_DIR/region.conf"

SSH_OPTS="-o StrictHostKeyChecking=no -o ConnectTimeout=10 -o BatchMode=yes -o IdentitiesOnly=yes"
RELEASE_MANIFEST="${RELEASE_MANIFEST:-$SCRIPT_DIR/.image/release-manifest.json}"

usage() {
  sed -n '2,18p' "$0" | sed 's/^# \{0,1\}//'
}

valid_region() { local r; for r in "${REGIONS[@]}"; do [ "$r" = "$1" ] && return 0; done; return 1; }
require_region() { valid_region "$1" || { echo -e "${RED}invalid region '$1'. Valid: ${REGIONS[*]}${NC}" >&2; exit 1; }; }
vm_ip()    { echo "${REGION_VM[$1]}"; }
vm_user()  { echo "${REGION_SSH_USER[$1]}"; }
vm_key()   { echo "${REGION_SSH_KEY[$1]}"; }
vm_jump()  { echo "${REGION_SSH_JUMP[$1]:-}"; }
domain()   { echo "${REGION_DOMAIN[$1]}"; }
ssh_jump_opts() { local j; j="$(vm_jump "$1")"; [ -n "$j" ] && printf ' -J %s' "$j"; return 0; }

manifest_image_id() {
  local key="$1"
  [ -f "$RELEASE_MANIFEST" ] || return 0
  node -e 'const j=require(process.argv[1]); process.stdout.write(j?.images?.[process.argv[2]]?.id || "")' \
    "$RELEASE_MANIFEST" "$key" 2>/dev/null || true
}

default_repo() {
  local u; u="$(vm_user "$1")"
  [ "$u" = "root" ] && echo "/srv/idif" || echo "/home/$u/idif"
}

ssh_run() { local r="$1"; shift; ssh ${SSH_OPTS}$(ssh_jump_opts "$r") -i "$(vm_key "$r")" "$(vm_user "$r")@$(vm_ip "$r")" "$@"; }
sudo_cmd() { local r="$1"; [ "$(vm_user "$r")" = "root" ] && echo "" || echo "sudo"; }

preflight() {
  local r="$1" key dom; key="$(vm_key "$r")"; dom="$(domain "$r")"
  [ -f "$key" ] || { echo -e "${RED}SSH key not found: $key${NC}" >&2; exit 1; }
  [ "$(vm_ip "$r")" != "CHANGE_ME" ] || { echo -e "${RED}region.conf VM is still CHANGE_ME for '$r'${NC}" >&2; exit 1; }
  case "$dom" in *CHANGE_ME*) echo -e "${RED}region.conf domain is still CHANGE_ME for '$r'${NC}" >&2; exit 1;; esac
  echo -n "  SSH $(vm_user "$r")@$(vm_ip "$r") ... "
  ssh_run "$r" "echo OK" 2>/dev/null | grep -q OK \
    && echo -e "${GREEN}OK${NC}" \
    || { echo -e "${RED}FAILED${NC}" >&2; exit 1; }

  local busy
  busy=$(ssh_run "$r" "WEB_PORT=$WEB_PORT API_PORT=$API_PORT bash -s" <<'EOF' 2>/dev/null
for pair in "$WEB_PORT:idif-.*-web" "$API_PORT:idif-.*-api"; do
  PORT="${pair%%:*}"
  NAME_RE="${pair#*:}"
  if ss -tln 2>/dev/null | grep -qE ":$PORT\s" && \
     ! docker ps --format '{{.Names}}' 2>/dev/null | grep -qE "^${NAME_RE}$"; then
    echo "BUSY:$PORT"
  fi
done
EOF
)
  [ -z "$busy" ] || { echo -e "${RED}  port(s) held by a foreign process/container: ${busy//BUSY:/}${NC}" >&2; exit 1; }
}

stage_deployment_inputs() {
  local stage="$1"
  mkdir -p "$stage/deploy"
  cp -f "$SCRIPT_DIR/compose.prod.yml" "$stage/deploy/compose.prod.yml"
}

sync_repo() {
  local r="$1" stage
  stage="$(mktemp -d "${TMPDIR:-/tmp}/idif-web-deploy.XXXXXX")"
  stage_deployment_inputs "$stage"
  echo -e "${GREEN}--- Syncing compose inputs → $(vm_ip "$r"):$REMOTE_REPO ---${NC}"
  ssh_run "$r" "mkdir -p $REMOTE_REPO"
  rsync -az --delete --no-owner --no-group \
    -e "ssh ${SSH_OPTS}$(ssh_jump_opts "$r") -i $(vm_key "$r")" \
    --exclude .image --exclude deploy/env --exclude .env \
    "$stage/" "$(vm_user "$r")@$(vm_ip "$r")":$REMOTE_REPO/
  local status=$?
  rm -rf "$stage"
  [ "$status" = 0 ] || return "$status"
}

ensure_one_image() {
  local r="$1" key="$2" ref="$3" tar_name="$4" local_name="$5"
  local expected tar
  expected="$(manifest_image_id "$key")"
  echo -e "${GREEN}--- $key image for $(vm_ip "$r") ($ref) ---${NC}"
  if [ -n "$ref" ]; then
    ssh_run "$r" "IMAGE_REF=$ref EXPECTED_ID=$expected bash -s" <<'EOF'
set -e
docker pull "$IMAGE_REF" >/dev/null
if [ -n "$EXPECTED_ID" ]; then
  actual="$(docker inspect --format '{{.Id}}' "$IMAGE_REF" 2>/dev/null || true)"
  [ "$actual" = "$EXPECTED_ID" ] || {
    echo "refusing: $IMAGE_REF is '${actual:-<missing>}', manifest expects $EXPECTED_ID" >&2
    exit 1
  }
fi
EOF
  else
    tar="$SCRIPT_DIR/.image/$tar_name"
    [ -f "$tar" ] || {
      echo -e "${RED}$key image ref is empty and $tar is missing — run ./deploy/tag.sh --no-push first${NC}" >&2
      exit 1
    }
    ssh_run "$r" "mkdir -p $REMOTE_REPO/.image"
    scp ${SSH_OPTS}$(ssh_jump_opts "$r") -i "$(vm_key "$r")" "$tar" \
      "$(vm_user "$r")@$(vm_ip "$r"):$REMOTE_REPO/.image/$tar_name"
    ssh_run "$r" "IMAGE_REF=$local_name EXPECTED_ID=$expected TAR=$REMOTE_REPO/.image/$tar_name bash -s" <<'EOF'
set -e
docker load -i "$TAR" >/dev/null
if [ -n "$EXPECTED_ID" ]; then
  actual="$(docker inspect --format '{{.Id}}' "$IMAGE_REF" 2>/dev/null || true)"
  [ "$actual" = "$EXPECTED_ID" ] || {
    echo "refusing: $IMAGE_REF is '${actual:-<missing>}', manifest expects $EXPECTED_ID" >&2
    exit 1
  }
fi
EOF
  fi
}

ensure_image() {
  local r="$1"
  ensure_one_image "$r" web "${APP_IMAGE:-}" idif-web.latest.tar idif-web:latest
  ensure_one_image "$r" api "${API_IMAGE:-}" idif-api.latest.tar idif-api:latest
}

infra_up() {
  local r="$1"
  local web_image="${APP_IMAGE:-idif-web:latest}"
  local api_image="${API_IMAGE:-idif-api:latest}"
  echo -e "${GREEN}--- Containers up on $(vm_ip "$r") ---${NC}"
  ssh_run "$r" "REMOTE_REPO=$REMOTE_REPO REGION=$r WEB_PORT=$WEB_PORT APP_IMAGE=$web_image API_IMAGE=$api_image bash -s" <<'EOF'
set -e
cd "$REMOTE_REPO"
docker compose -f deploy/compose.prod.yml up -d
echo "containers up"
EOF
}

wait_health() {
  local r="$1"
  echo -e "${GREEN}--- Waiting for web :$WEB_PORT and api :$API_PORT ---${NC}"
  ssh_run "$r" "WEB_PORT=$WEB_PORT API_PORT=$API_PORT bash -s" <<'EOF'
for pair in "$WEB_PORT:/healthz:web" "$API_PORT:/healthz:api"; do
  port="${pair%%:*}"
  rest="${pair#*:}"
  path="${rest%%:*}"
  name="${rest##*:}"
  ok=0
  for i in $(seq 1 30); do
    if curl -sf -o /dev/null "http://127.0.0.1:$port$path" 2>/dev/null; then
      echo "$name ok"
      ok=1
      break
    fi
    sleep 2
  done
  [ "$ok" = 1 ] || { echo "$name NOT responding on :$port$path" >&2; exit 1; }
done
EOF
}

config_caddy() {
  local r="$1" dom sudo apex
  dom="$(domain "$r")"
  sudo="$(sudo_cmd "$r")"
  apex="${APEX_DOMAIN:-idif.bigt.ai}"
  echo -e "${GREEN}--- Caddy vhosts for $dom on $(vm_ip "$r") ---${NC}"

  ssh_run "$r" "${sudo} mkdir -p /etc/caddy/Caddyfile.d /var/log/caddy"
  # The Caddy service runs as caddy:caddy and must be able to open its log
  # writers before the config can be loaded. Pre-create them with the right
  # owner; otherwise reload fails with "permission denied".
  ssh_run "$r" "${sudo} install -o caddy -g caddy -m 600 /dev/null /var/log/caddy/idif-${r}-access.log"
  ssh_run "$r" "${sudo} install -o caddy -g caddy -m 600 /dev/null /var/log/caddy/idif-${r}-apex-access.log"
  ssh ${SSH_OPTS}$(ssh_jump_opts "$r") -i "$(vm_key "$r")" "$(vm_user "$r")@$(vm_ip "$r")" \
    "${sudo} tee /etc/caddy/Caddyfile.d/idif-${r}.caddy > /dev/null" <<CADDYEOF
# idif $r — static web + idif-backend (nginx :${WEB_PORT}, api :${API_PORT})
${dom}, www.${dom} {
    encode gzip
    handle_path /api/* {
        reverse_proxy 127.0.0.1:${API_PORT}
    }
    handle /api {
        reverse_proxy 127.0.0.1:${API_PORT}
    }
    handle_path /l1/* {
        reverse_proxy 127.0.0.1:${L1_PORT}
    }
    handle /l1 {
        reverse_proxy 127.0.0.1:${L1_PORT}
    }
    handle {
        reverse_proxy 127.0.0.1:${WEB_PORT}
    }
    header {
        Strict-Transport-Security "max-age=31536000; includeSubDomains; preload"
        X-Content-Type-Options "nosniff"
        X-Frame-Options "DENY"
        Referrer-Policy "strict-origin-when-cross-origin"
    }
    log {
        output file /var/log/caddy/idif-${r}-access.log
    }
}

http://${dom}, http://www.${dom} {
    redir https://${dom}{uri} permanent
}
CADDYEOF

  if [ "$r" = "${APEX_REGION:-}" ] && [ "$dom" != "$apex" ]; then
    ssh ${SSH_OPTS}$(ssh_jump_opts "$r") -i "$(vm_key "$r")" "$(vm_user "$r")@$(vm_ip "$r")" \
      "${sudo} tee -a /etc/caddy/Caddyfile.d/idif-${r}.caddy > /dev/null" <<APEXEOF

# idif apex (${APEX_REGION}) — ${apex} / www.${apex}
${apex}, www.${apex} {
    encode gzip
    handle_path /api/* {
        reverse_proxy 127.0.0.1:${API_PORT}
    }
    handle /api {
        reverse_proxy 127.0.0.1:${API_PORT}
    }
    handle_path /l1/* {
        reverse_proxy 127.0.0.1:${L1_PORT}
    }
    handle /l1 {
        reverse_proxy 127.0.0.1:${L1_PORT}
    }
    handle {
        reverse_proxy 127.0.0.1:${WEB_PORT}
    }
    header {
        Strict-Transport-Security "max-age=31536000; includeSubDomains; preload"
        X-Content-Type-Options "nosniff"
        X-Frame-Options "DENY"
        Referrer-Policy "strict-origin-when-cross-origin"
    }
    log {
        output file /var/log/caddy/idif-${r}-apex-access.log
    }
}

http://${apex}, http://www.${apex} {
    redir https://${apex}{uri} permanent
}
APEXEOF
  fi

  if ! ssh_run "$r" "${sudo} caddy validate --config /etc/caddy/Caddyfile >/dev/null 2>&1"; then
    echo -e "${RED}Caddy config on $r is INVALID — not reloading (old config kept)${NC}" >&2
    ssh_run "$r" "${sudo} caddy validate --config /etc/caddy/Caddyfile 2>&1 | tail -5" >&2 || true
    exit 1
  fi
  ssh_run "$r" "${sudo} timeout 30 systemctl reload caddy 2>/dev/null || ${sudo} timeout 30 caddy reload --config /etc/caddy/Caddyfile --force 2>/dev/null || true"
  echo -e "${GREEN}    Caddy configured for $dom${NC}"
  if [ "$r" = "${APEX_REGION:-}" ] && [ "$dom" != "$apex" ]; then
    echo -e "${GREEN}    Caddy apex configured for $apex${NC}"
  fi
}

deploy_region() {
  local r="$1"
  require_region "$r"
  REMOTE_REPO="${REMOTE_REPO:-$(default_repo "$r")}"
  echo -e "\n${GREEN}=== Deploy IDIF web + api → $r ===${NC}"
  preflight "$r" || { echo -e "${RED}preflight failed${NC}" >&2; exit 1; }
  ensure_image "$r" || { echo -e "${RED}image failed — deploy aborted${NC}" >&2; exit 1; }
  sync_repo "$r" || { echo -e "${RED}sync failed — deploy aborted${NC}" >&2; exit 1; }
  ssh_run "$r" "test -f $REMOTE_REPO/.env" \
    || { echo -e "${RED}$REMOTE_REPO/.env is missing on $(vm_ip "$r") — create it with POSTGRES_URL/AUTH_SECRET/IDIF_CONFIRM_TOKEN before deploying${NC}" >&2; exit 1; }
  echo -e "${GREEN}--- Production config check on $(vm_ip "$r") ---${NC}"
  ssh_run "$r" "REMOTE_REPO=$REMOTE_REPO IMAGE=${API_IMAGE:-idif-api:latest} bash -s" <<'EOF' \
    || { echo -e "${RED}idif-backend production check failed — deploy aborted${NC}" >&2; exit 1; }
set -e
docker run --rm --env-file "$REMOTE_REPO/.env" "$IMAGE" \
  node --experimental-strip-types src/check-prod.ts
EOF
  infra_up "$r" || { echo -e "${RED}infra_up failed — deploy aborted${NC}" >&2; exit 1; }
  wait_health "$r" || { echo -e "${RED}web/api did not come up${NC}" >&2; exit 1; }
  config_caddy "$r" || { echo -e "${RED}config_caddy failed${NC}" >&2; exit 1; }
  echo -e "${GREEN}=== $r complete — https://$(domain "$r") ===${NC}"
}

status_region() {
  local r="$1"; require_region "$r"
  echo -e "\n${GREEN}=== Status: $r ($(vm_ip "$r")) ===${NC}"
  ssh_run "$r" "REGION=$r bash -s" <<'EOF'
echo "--- idif containers ---"
docker ps --filter "name=idif-$REGION-" --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
echo "--- images ---"
docker images --format "{{.Repository}}:{{.Tag}}" | grep -E 'idif-(web|api)|^REPOSITORY' | head -8 || true
EOF
  echo "  web :$WEB_PORT → $(ssh_run "$r" "curl -s -o /dev/null -w '%{http_code}' --max-time 5 http://127.0.0.1:$WEB_PORT/healthz 2>/dev/null || echo 000")"
  echo "  api :$API_PORT → $(ssh_run "$r" "curl -s -o /dev/null -w '%{http_code}' --max-time 5 http://127.0.0.1:$API_PORT/healthz 2>/dev/null || echo 000")"
}

health_region() {
  local r="$1" dom; dom="$(domain "$r")"; require_region "$r"
  echo -e "\n${GREEN}=== Health: $r ===${NC}"
  echo "  web local :$WEB_PORT → $(ssh_run "$r" "curl -s -o /dev/null -w '%{http_code}' --max-time 5 http://127.0.0.1:$WEB_PORT/healthz 2>/dev/null || echo 000")"
  echo "  api local :$API_PORT → $(ssh_run "$r" "curl -s -o /dev/null -w '%{http_code}' --max-time 5 http://127.0.0.1:$API_PORT/healthz 2>/dev/null || echo 000")"
  echo "  https://$dom → $(curl -s -o /dev/null -w '%{http_code}' --max-time 10 "https://$dom/" 2>/dev/null || echo 000)"
  echo "  https://$dom/api/healthz → $(curl -s -o /dev/null -w '%{http_code}' --max-time 10 "https://$dom/api/healthz" 2>/dev/null || echo 000)"
}

logs_region() {
  local r="$1"; require_region "$r"
  REMOTE_REPO="${REMOTE_REPO:-$(default_repo "$r")}"
  ssh_run "$r" "REMOTE_REPO=$REMOTE_REPO bash -s" <<'EOF'
cd "$REMOTE_REPO"
docker compose -f deploy/compose.prod.yml logs --tail=120 --no-color
EOF
}

destroy_region() {
  local r="$1" sudo; require_region "$r"; sudo="$(sudo_cmd "$r")"
  REMOTE_REPO="${REMOTE_REPO:-$(default_repo "$r")}"
  echo -e "\n${YELLOW}=== Destroy IDIF web on $r ===${NC}"
  ssh_run "$r" "REMOTE_REPO=$REMOTE_REPO bash -s" <<'EOF' || true
cd "$REMOTE_REPO" 2>/dev/null || exit 0
docker compose -f deploy/compose.prod.yml down 2>/dev/null || true
EOF
  ssh_run "$r" "${sudo} rm -f /etc/caddy/Caddyfile.d/idif-${r}.caddy"
  ssh_run "$r" "${sudo} timeout 30 systemctl reload caddy 2>/dev/null || ${sudo} timeout 30 caddy reload --config /etc/caddy/Caddyfile --force 2>/dev/null || true"
  echo -e "${GREEN}    stopped and vhost removed${NC}"
}

main() {
  local cmd="${1:-}"
  case "$cmd" in
    deploy)  [ -n "${2:-}" ] && deploy_region "$2" || usage ;;
    caddy)   [ -n "${2:-}" ] && { require_region "$2"; config_caddy "$2"; } || usage ;;
    status)  [ -n "${2:-}" ] && status_region "$2" || usage ;;
    health)  [ -n "${2:-}" ] && health_region "$2" || usage ;;
    logs)    [ -n "${2:-}" ] && logs_region "$2" || usage ;;
    destroy) [ -n "${2:-}" ] && destroy_region "$2" || usage ;;
    -h|--help|"") usage ;;
    *) echo -e "${RED}unknown command: $cmd${NC}" >&2; usage; exit 1 ;;
  esac
}

main "$@"
