#!/usr/bin/env bash
# deploy.sh — publish the IDIF user guide PDF and the Android release.
#
#   ./deploy.sh                     # production: publish PDF + build/sign/upload the live APK
#   ./deploy.sh --pdf-only          # only upload out/idif-demo-guide.pdf
#   ./deploy.sh --apk-only          # only run ./deploy.apk.sh
#   ./deploy.sh --demo              # mock/demo build (ALLOW_MOCK_RELEASE=1)
#   ./deploy.sh --dry-run           # show what would be uploaded
#   ./deploy.sh --arch=arm64-v8a    # forwarded to deploy.apk.sh
#   ./deploy.sh --env=preview       # forward a non-production OTA channel
#
# The default channel is production. All live parameters are loaded from
# ../dai/deploy/env/.env.<region>
# (NEXT_PUBLIC_{AUTH,GATEWAY,INDEXER,FEED,IDIF,KYC,DAI,L1_ORDER,CRASH_REPORT}_URL
# → EXPO_PUBLIC_*); an explicit EXPO_PUBLIC_* environment value wins.
#
# PDF: out/idif-demo-guide.pdf -> s3://apps/idif/docs/guide/idif.pdf
# APK: delegates to ./deploy.apk.sh (same flags and environment).
# Web: ./deploy/web.sh (static Expo export → nginx image → region Caddy).
# Both: ./deployall.sh (web release + signed APK from the same tag).
#
# The guide PDF is generated from IDIF_DEMO.md with:
#   cd ../dai && npx tsx scripts/docs-pdf.mts \
#     --md ../idif-mobile-app/IDIF_DEMO.md --out /tmp/idif.pdf --lang en --mobile
#   cp /tmp/idif.pdf ../idif-mobile-app/out/idif-demo-guide.pdf
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"

APP_ENV="${APP_ENV:-production}"
REGION="${REGION:-europa}"
S3_BUCKET="${S3_BUCKET:-apps}"
S3_PREFIX="${S3_PREFIX:-idif}"
PUBLIC_BASE_URL="${PUBLIC_BASE_URL:-https://s3.bigt.ai}"
MC_IMAGE="${MC_IMAGE:-quay.io/minio/minio:latest}"
PDF="${PDF:-$ROOT/out/idif-demo-guide.pdf}"
PDF_OBJECT="${PDF_OBJECT:-docs/guide/idif.pdf}"

PUBLISH_PDF=1
PUBLISH_APK=1
DEPLOY_MODE="live"
DRY_RUN=0
PASSTHRU=()

for a in "$@"; do
  case "$a" in
    --pdf-only) PUBLISH_APK=0 ;;
    --apk-only) PUBLISH_PDF=0 ;;
    --demo) DEPLOY_MODE="demo" ;;
    --live) DEPLOY_MODE="live" ;;
    --env=*) APP_ENV="${a#--env=}"; PASSTHRU+=("$a") ;;
    --dry-run) DRY_RUN=1; PASSTHRU+=("$a") ;;
    *) PASSTHRU+=("$a") ;;
  esac
done

# ── live backend env (prod release) ─────────────────────────────────────────
# Build from the region's public dai endpoints instead of mock/loopback.
# `--demo` keeps the seeded mock ledger.
# shellcheck source=scripts/live-env.sh
source "$ROOT/scripts/live-env.sh"

# ── S3 credentials (same precedence as deploy.apk.sh) ───────────────────────
load_s3_creds() {
  local src=""
  if [ -n "${S3_ACCESS_KEY:-}" ] && [ -n "${S3_SECRET_KEY:-}" ]; then
    CRED_SOURCE="environment"; return 0
  fi
  for file in "deploy/env/.env.$REGION" "../dai/deploy/env/.env.$REGION"; do
    if [ -f "$file" ] && grep -q '^S3_ACCESS_KEY=' "$file"; then
      while IFS= read -r line; do
        case "$line" in S3_ACCESS_KEY=*|S3_SECRET_KEY=*) export "$line" ;; esac
      done < <(grep -E '^S3_(ACCESS_KEY|SECRET_KEY)=' "$file")
      CRED_SOURCE="$file"; return 0
    fi
  done
  local pm_region="$REGION"
  case "$REGION" in europa|eu) pm_region=eu ;; asia|hk2|sg) pm_region=asia ;; usa|us) pm_region=us ;; esac
  for file in "../pm/minio/.env.$pm_region" "../pm/minio/.env"; do
    if [ -f "$file" ] && grep -q '^MINIO_ROOT_USER=' "$file"; then
      local user pass
      user="$(sed -n 's/^MINIO_ROOT_USER=//p' "$file" | head -1)"
      pass="$(sed -n 's/^MINIO_ROOT_PASSWORD=//p' "$file" | head -1)"
      if [ -n "$user" ] && [ -n "$pass" ]; then
        export S3_ACCESS_KEY="$user" S3_SECRET_KEY="$pass"
        CRED_SOURCE="$file (minio root)"; return 0
      fi
    fi
  done
  CRED_SOURCE=""; return 1
}

publish_pdf() {
  [ -f "$PDF" ] || {
    echo "missing PDF: $PDF" >&2
    echo "generate it first (see the header of this script)." >&2
    exit 1
  }

  if ! load_s3_creds; then
    echo "pdf: S3 credentials missing (env, deploy/env, ../dai/deploy/env, ../pm/minio)" >&2
    exit 1
  fi
  echo "pdf: creds: $CRED_SOURCE"

  if [ "$DRY_RUN" = "1" ]; then
    echo "dry-run: $PDF would upload to ${PUBLIC_BASE_URL%/}/$S3_BUCKET/$S3_PREFIX/$PDF_OBJECT"
    return 0
  fi

  if ! docker image inspect "$MC_IMAGE" >/dev/null 2>&1; then
    docker pull "$MC_IMAGE" >/dev/null 2>&1 || true
  fi
  docker image inspect "$MC_IMAGE" >/dev/null 2>&1 || {
    echo "pdf: docker image $MC_IMAGE is not available" >&2
    exit 1
  }

  docker run --rm \
    -e S3_ENDPOINT="${S3_ENDPOINT:-$PUBLIC_BASE_URL}" \
    -e S3_ACCESS_KEY="$S3_ACCESS_KEY" \
    -e S3_SECRET_KEY="$S3_SECRET_KEY" \
    -v "$(dirname "$PDF"):/out:ro" \
    -e PDF_NAME="$(basename "$PDF")" \
    -e S3_BUCKET="$S3_BUCKET" \
    -e S3_PREFIX="$S3_PREFIX" \
    -e PDF_OBJECT="$PDF_OBJECT" \
    --entrypoint /bin/sh "$MC_IMAGE" -c '
      mc alias set up "$S3_ENDPOINT" "$S3_ACCESS_KEY" "$S3_SECRET_KEY" >/dev/null &&
      mc cp --attr "Cache-Control=no-cache;Content-Type=application/pdf" \
        "/out/$PDF_NAME" "up/$S3_BUCKET/$S3_PREFIX/$PDF_OBJECT" >/dev/null
    ' || { echo "pdf: upload failed" >&2; exit 1; }

  URL="${PUBLIC_BASE_URL%/}/$S3_BUCKET/$S3_PREFIX/$PDF_OBJECT"
  echo "pdf: uploaded $URL"
  curl -fsSI "$URL" | head -1 >/dev/null 2>&1 \
    && echo "pdf: verified" \
    || { echo "pdf: uploaded but the public URL did not answer" >&2; exit 1; }
}

publish_apk() {
  if [ "$DEPLOY_MODE" = "demo" ]; then
    echo "apk: demo/mock build — exporting ALLOW_MOCK_RELEASE=1 on the demo channel"
    export ALLOW_MOCK_RELEASE=1
    export APP_ENV=demo
  else
    # Same-origin production defaults used by deploy/web.sh and deployall.sh.
    export EXPO_PUBLIC_IDIF_URL="${EXPO_PUBLIC_IDIF_URL:-https://idif.bigt.ai/api}"
    export EXPO_PUBLIC_KYC_URL="${EXPO_PUBLIC_KYC_URL:-https://idif.bigt.ai/api}"
    export EXPO_PUBLIC_APP_URL="${EXPO_PUBLIC_APP_URL:-https://idif.bigt.ai}"
    export EXPO_PUBLIC_CONFIG_URL="${EXPO_PUBLIC_CONFIG_URL:-https://idif.bigt.ai/config.json}"
    export EXPO_PUBLIC_CRASH_REPORT_URL="${EXPO_PUBLIC_CRASH_REPORT_URL:-https://idif.bigt.ai/api/crashes}"
    export EXPO_PUBLIC_L1_ORDER_URL="${EXPO_PUBLIC_L1_ORDER_URL:-https://idif.bigt.ai/l1}"
    if ! load_live_env; then
      echo "apk: refusing to build without a live backend (use --demo for a mock build)" >&2
      exit 1
    fi
  fi
  export APP_ENV
  echo "apk: channel $APP_ENV"
  "$ROOT/deploy.apk.sh" "${PASSTHRU[@]}"
}

if [ "$PUBLISH_PDF" = "1" ]; then
  publish_pdf
fi
if [ "$PUBLISH_APK" = "1" ]; then
  publish_apk
fi
