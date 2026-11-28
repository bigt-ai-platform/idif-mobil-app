#!/usr/bin/env bash
# deploy.sh — publish the IDIF demo guide PDF and the Android release.
#
#   ./deploy.sh                     # publish PDF + build/sign/upload the live APK
#   ./deploy.sh --pdf-only          # only upload out/idif-demo-guide.pdf
#   ./deploy.sh --apk-only          # only run ./deploy.apk.sh
#   ./deploy.sh --demo              # mock/demo build (ALLOW_MOCK_RELEASE=1)
#   ./deploy.sh --dry-run           # show what would be uploaded
#   ./deploy.sh --arch=arm64-v8a    # forwarded to deploy.apk.sh
#
# Live URLs are loaded from ../dai/deploy/env/.env.<region>
# (NEXT_PUBLIC_{AUTH,GATEWAY,INDEXER,FEED,DAI}_URL → EXPO_PUBLIC_*).
#
# PDF: out/idif-demo-guide.pdf -> s3://apps/idif/docs/demo/idif.pdf
# APK: delegates to ./deploy.apk.sh (same flags and environment).
#
# The guide PDF is generated from IDIF_DEMO.md with:
#   cd ../dai && npx tsx scripts/docs-pdf.mts \
#     --md ../idif-mobile-app/IDIF_DEMO.md --out /tmp/idif.pdf --lang en --mobile
#   cp /tmp/idif.pdf ../idif-mobile-app/out/idif-demo-guide.pdf
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"

REGION="${REGION:-europa}"
S3_BUCKET="${S3_BUCKET:-apps}"
S3_PREFIX="${S3_PREFIX:-idif}"
PUBLIC_BASE_URL="${PUBLIC_BASE_URL:-https://s3.bigt.ai}"
MC_IMAGE="${MC_IMAGE:-quay.io/minio/minio:latest}"
PDF="${PDF:-$ROOT/out/idif-demo-guide.pdf}"
PDF_OBJECT="${PDF_OBJECT:-docs/demo/idif.pdf}"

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
    --dry-run) DRY_RUN=1; PASSTHRU+=("$a") ;;
    *) PASSTHRU+=("$a") ;;
  esac
done

# ── live backend env (prod release) ─────────────────────────────────────────
# Build from the region's public dai endpoints instead of mock/loopback. The
# deploy env carries NEXT_PUBLIC_* for the web build; the mobile build uses the
# same URLs under EXPO_PUBLIC_*. `--demo` keeps the seeded mock ledger.
load_live_env() {
  if [ -n "${EXPO_PUBLIC_BACKEND_MODE:-}" ] && [ "${EXPO_PUBLIC_BACKEND_MODE}" != "mock" ]; then
    return 0
  fi
  local file="../dai/deploy/env/.env.$REGION"
  [ -f "$file" ] || file="deploy/env/.env.$REGION"
  [ -f "$file" ] || { echo "live env: missing deploy env for $REGION" >&2; return 1; }

  local auth gateway indexer feed kyc dai idif
  auth="$(sed -n 's/^NEXT_PUBLIC_AUTH_URL=//p' "$file" | head -1)"
  gateway="$(sed -n 's/^NEXT_PUBLIC_GATEWAY_URL=//p' "$file" | head -1)"
  indexer="$(sed -n 's/^NEXT_PUBLIC_INDEXER_URL=//p' "$file" | head -1)"
  feed="$(sed -n 's/^NEXT_PUBLIC_FEED_URL=//p' "$file" | head -1)"
  dai="$(sed -n 's/^NEXT_PUBLIC_DAI_URL=//p' "$file" | head -1)"
  idif="$(sed -n 's/^NEXT_PUBLIC_IDIF_URL=//p' "$file" | head -1)"
  kyc="$(sed -n 's/^NEXT_PUBLIC_KYC_URL=//p' "$file" | head -1)"
  [ -n "$idif" ] || idif="${EXPO_PUBLIC_IDIF_URL:-}"
  [ -n "$kyc" ] || kyc="${EXPO_PUBLIC_KYC_URL:-$idif}"

  [ -n "$auth" ] && [ -n "$gateway" ] && [ -n "$indexer" ] && [ -n "$feed" ] && [ -n "$idif" ] || {
    echo "live env: $file is missing NEXT_PUBLIC_{AUTH,GATEWAY,INDEXER,FEED,IDIF}_URL" >&2
    echo "    EXPO_PUBLIC_IDIF_URL must point at the production IDIF backend (:8110)." >&2
    return 1
  }

  export EXPO_PUBLIC_BACKEND_MODE=live
  export EXPO_PUBLIC_AUTH_URL="$auth"
  export EXPO_PUBLIC_GATEWAY_URL="$gateway"
  export EXPO_PUBLIC_INDEXER_URL="$indexer"
  export EXPO_PUBLIC_FEED_URL="$feed"
  export EXPO_PUBLIC_IDIF_URL="$idif"
  export EXPO_PUBLIC_KYC_URL="$kyc"
  [ -n "$dai" ] && export EXPO_PUBLIC_DAI_URL="$dai"
  echo "live env: $file (idif: $idif)"
}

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
  elif ! load_live_env; then
    echo "apk: refusing to build without a live backend (use --demo for a mock build)" >&2
    exit 1
  fi
  "$ROOT/deploy.apk.sh" "${PASSTHRU[@]}"
}

if [ "$PUBLISH_PDF" = "1" ]; then
  publish_pdf
fi
if [ "$PUBLISH_APK" = "1" ]; then
  publish_apk
fi
