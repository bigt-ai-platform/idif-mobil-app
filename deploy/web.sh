#!/usr/bin/env bash
# deploy/web.sh — build and deploy the IDIF web app + backend to one region.
#
#   ./deploy/web.sh                     # build+push idif-web/idif-api, deploy europa
#   ./deploy/web.sh --region=asia       # build+deploy asia
#   ./deploy/web.sh --no-push           # build+save tars, deploy from tars
#   ./deploy/web.sh --skip-build        # reuse web-build/
#   ./deploy/web.sh --build-only        # export + images only
#   ./deploy/web.sh --deploy-only       # deploy existing images/tars only
#   ./deploy/web.sh --dry-run           # print the plan, no build/deploy
#
# All other flags are forwarded to deploy/tag.sh (see --help there).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

REGION="${REGION:-europa}"
BUILD=1
DEPLOY=1
DRY=0
TAG_ARGS=()

for a in "$@"; do
  case "$a" in
    --region=*) REGION="${a#--region=}" ;;
    --build-only) DEPLOY=0 ;;
    --deploy-only) BUILD=0 ;;
    --dry-run) DRY=1; TAG_ARGS+=("$a") ;;
    -h|--help) sed -n '2,12p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) TAG_ARGS+=("$a") ;;
  esac
done

if [ "$BUILD" = 1 ]; then
  ./deploy/tag.sh --region="$REGION" ${TAG_ARGS[@]+"${TAG_ARGS[@]}"}
fi

if [ "$DEPLOY" = 1 ] && [ "$DRY" = 0 ]; then
  # --no-push means the images only exist in deploy/.image, not a registry.
  case " ${TAG_ARGS[*]-} " in
    *" --no-push "*) export APP_IMAGE="" API_IMAGE="" ;;
  esac
  ./deploy/region.sh deploy "$REGION"
fi
