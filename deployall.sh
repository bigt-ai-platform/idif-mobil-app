#!/usr/bin/env bash
# deployall.sh — full IDIF release: web (frontend + idif-backend) then the
# signed Android APK. Mirrors ../wallet/deployall.sh.
#
#   ./deployall.sh                         # next patch tag → web release → APK
#   ./deployall.sh --commit                # commit the tree first
#   ./deployall.sh --tag=1.0.7             # explicit version
#   ./deployall.sh --web-only              # web release only
#   ./deployall.sh --apk-only              # APK only
#   ./deployall.sh --dry-run               # print the web plan; no build/upload
#
# Web flags: --region=, --web-region=, --web-host=, --allow-stale,
#            --allow-dirty, --no-push, --no-git-push, --web-skip-build
# APK flags: --region=, --env=, --arch=, --aab, --skip-build,
#            --no-latest, --no-prune, --no-upload, --demo
#
# The web step creates and pushes the git tag + GHCR images; the APK step then
# builds the same version (highest tag) with EXPO_PUBLIC_IDIF_URL and
# EXPO_PUBLIC_L1_ORDER_URL defaulted to the idif.bigt.ai same-origin paths.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"

RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; NC='\033[0m'
die() { echo -e "${RED}$*${NC}" >&2; exit 1; }
run() { printf '\n\033[1;36m=== %s ===\033[0m\n' "$*"; "$@"; }

WEB=1
APK=1
DRY=0
VERSION=""
COMMIT=0
WEB_REGION="europa"
WEB_ARGS=()
APK_ARGS=()
NO_FETCH=0

for a in "$@"; do
  case "$a" in
    --web-only) APK=0 ;;
    --apk-only) WEB=0 ;;
    --dry-run) DRY=1; WEB_ARGS+=(--dry-run); APK=0 ;;
    --commit) COMMIT=1; WEB_ARGS+=(--commit) ;;
    --tag=*|--version=*) VERSION="${a#*=}" ;;
    --web-region=*) WEB_REGION="${a#--web-region=}"; WEB_ARGS+=("--region=$WEB_REGION") ;;
    --web-host=*) WEB_HOST="${a#--web-host=}" ;;
    --region=*) WEB_REGION="${a#--region=}"; WEB_ARGS+=("$a"); APK_ARGS+=("$a") ;;
    --env=*) WEB_ARGS+=("$a"); APK_ARGS+=("$a") ;;
    --allow-stale|--allow-dirty|--no-push|--no-git-push) WEB_ARGS+=("$a") ;;
    --web-skip-build) WEB_ARGS+=(--skip-build) ;;
    --aab|--release|--skip-build|--no-latest|--no-prune|--no-upload|--local|--debug) APK_ARGS+=("$a") ;;
    --demo) APK_ARGS+=(--demo) ;;
    --arch=*) APK_ARGS+=("$a") ;;
    --no-fetch) NO_FETCH=1 ;;
    --yes|-y) ;; # no prompt in this release train
    -h|--help) sed -n '2,19p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) die "unknown arg: $a (see --help)" ;;
  esac
done

[ -x deploy/web.sh ] || die "missing deploy/web.sh"
[ -x deploy.sh ] || die "missing deploy.sh"

if [ "$NO_FETCH" = 0 ]; then
  git fetch --tags --force origin \
    || die "git fetch --tags --force origin failed — refusing to release from stale tags"
fi

next_version() {
  local cur
  cur="$(git tag --list 'v[0-9]*.[0-9]*.[0-9]*' | sed 's/^v//' | sort -V | tail -1 || true)"
  [ -n "$cur" ] || cur="$(node -p "require('./package.json').version")"
  echo "$cur" | awk -F. '{printf "%d.%d.%d", $1, $2, $3 + 1}'
}

if [ "$WEB" = 1 ] && [ -z "$VERSION" ]; then
  VERSION="$(next_version)"
fi
if [ "$WEB" = 1 ]; then
  WEB_ARGS+=(--tag="$VERSION")
fi
if [ "$APK" = 1 ] && [ -n "$VERSION" ]; then
  export APP_VERSION="$VERSION"
fi

# Same-origin defaults, matching deploy/web.sh and the Caddy routes.
# shellcheck source=deploy/region.conf
source "$ROOT/deploy/region.conf"
WEB_HOST="${WEB_HOST:-${REGION_DOMAIN[$WEB_REGION]:-idif.bigt.ai}}"
export EXPO_PUBLIC_IDIF_URL="${EXPO_PUBLIC_IDIF_URL:-https://$WEB_HOST/api}"
export EXPO_PUBLIC_KYC_URL="${EXPO_PUBLIC_KYC_URL:-https://$WEB_HOST/api}"
export EXPO_PUBLIC_APP_URL="${EXPO_PUBLIC_APP_URL:-https://$WEB_HOST}"
export EXPO_PUBLIC_CONFIG_URL="${EXPO_PUBLIC_CONFIG_URL:-https://$WEB_HOST/config.json}"
export EXPO_PUBLIC_CRASH_REPORT_URL="${EXPO_PUBLIC_CRASH_REPORT_URL:-https://$WEB_HOST/api/crashes}"
export EXPO_PUBLIC_L1_ORDER_URL="${EXPO_PUBLIC_L1_ORDER_URL:-https://$WEB_HOST/l1}"

echo -e "${GREEN}=== IDIF release ${VERSION:+v$VERSION} ===${NC}"
echo "    web:  $([ "$WEB" = 1 ] && echo "deploy/web.sh (region $WEB_REGION)" || echo 'skip')"
echo "    apk:  $([ "$APK" = 1 ] && echo 'deploy.sh --apk-only' || echo 'skip')"
echo "    host: $WEB_HOST"

if [ "$WEB" = 1 ]; then
  run ./deploy/web.sh ${WEB_ARGS[@]+"${WEB_ARGS[@]}"}
fi

if [ "$APK" = 1 ]; then
  # deploy.sh loads the live env and S3 creds, then delegates to deploy.apk.sh.
  run ./deploy.sh --apk-only ${APK_ARGS[@]+"${APK_ARGS[@]}"}
fi

echo -e "\n${GREEN}deployall: done.${NC}"
