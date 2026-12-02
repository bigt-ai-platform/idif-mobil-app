#!/usr/bin/env bash
# IDIF end-to-end runner (wallet-style).
#
# Default: build the static web app in mock mode, serve it with SPA fallback,
# and run the Playwright suite in Chromium (Pixel 7 viewport).
#
#   ./e2e/e2etest.sh                 # mock backend, build + run
#   ./e2e/e2etest.sh --live          # start ../dai and run against L1-SOCIAL/dai
#   ./e2e/e2etest.sh --dai           # dai-only minimum (no L1-SOCIAL/ingester)
#   ./e2e/e2etest.sh --skip-build    # reuse e2e/web-build
#   ./e2e/e2etest.sh --headed        # visible browser
#   ./e2e/e2etest.sh 02-publish      # pass a Playwright grep/title filter
#
# Live mode exports the same EXPO_PUBLIC_* URLs the APK uses, so the web build
# exercises the real auth/indexer/feed/dai path.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
E2E_DIR="$ROOT/e2e"
WEB_DIR="${E2E_WEB_DIR:-$E2E_DIR/web-build}"
PORT="${WEB_PORT:-19006}"
MODE="mock"
STACK="full"
SKIP_BUILD=0
PLAYWRIGHT_ARGS=()

GREEN='\033[0;32m'; RED='\033[0;31m'; YELLOW='\033[1;33m'; NC='\033[0m'
log()  { echo -e "${GREEN}[OK]${NC} $1"; }
fail() { echo -e "${RED}[FAIL]${NC} $1"; exit 1; }
info() { echo -e "${YELLOW}[INFO]${NC} $1"; }

for arg in "$@"; do
  case "$arg" in
    --live)       MODE="live"; STACK="full" ;;
    --dai|--minimal) MODE="live"; STACK="dai" ;;
    --mock)       MODE="mock" ;;
    --skip-build) SKIP_BUILD=1 ;;
    --headed)     export HEADED=1 ;;
    -h|--help)    sed -n '2,/^set -euo/p' "$0" | sed '$d'; exit 0 ;;
    *)            PLAYWRIGHT_ARGS+=("$arg") ;;
  esac
done

if [ "$MODE" = "live" ]; then
  if [ "$STACK" = "dai" ]; then
    info "Starting dai-only minimum backend (../dai, no L1-SOCIAL)..."
    (cd "$ROOT" && ./e2e/infra.sh up --minimal)
  else
    info "Starting full live backend (../dai)..."
    (cd "$ROOT" && ./e2e/infra.sh up)
  fi
  export EXPO_PUBLIC_BACKEND_MODE=live
  export E2E_MODE=live
  export E2E_STACK="$STACK"
  export EXPO_PUBLIC_AUTH_URL="${EXPO_PUBLIC_AUTH_URL:-http://127.0.0.1:8101}"
  export EXPO_PUBLIC_GATEWAY_URL="${EXPO_PUBLIC_GATEWAY_URL:-http://127.0.0.1:8102}"
  export EXPO_PUBLIC_INDEXER_URL="${EXPO_PUBLIC_INDEXER_URL:-http://127.0.0.1:8103}"
  export EXPO_PUBLIC_FEED_URL="${EXPO_PUBLIC_FEED_URL:-http://127.0.0.1:8104}"
  export EXPO_PUBLIC_KYC_URL="${EXPO_PUBLIC_KYC_URL:-http://127.0.0.1:8110}"
  export EXPO_PUBLIC_DAI_URL="${EXPO_PUBLIC_DAI_URL:-http://127.0.0.1:8106}"
  export EXPO_PUBLIC_IDIF_URL="${EXPO_PUBLIC_IDIF_URL:-http://127.0.0.1:8110}"
  export EXPO_PUBLIC_APP_ENV=preview
  export EXPO_PUBLIC_E2E=1
  export EXPO_PUBLIC_PLAN_PURCHASE_MODE=external-us
  # Playwright talks to the relay/chain node directly in the infra specs.
  export BIGT_AI_L1_URL="${BIGT_AI_L1_URL:-http://127.0.0.1:10091}"
  export IDIF_CONFIRM_TOKEN="${IDIF_CONFIRM_TOKEN:-local-dev-idif-confirm}"

  # The application spec needs a project owned by a different DID. Seed one
  # through the same auth/indexer path the app uses, then pass its title to
  # Playwright. Set E2E_SEED_PROJECT=0 to reuse an existing fixture.
  if [ "${E2E_SEED_PROJECT:-1}" != "0" ]; then
    info "Seeding a live project for the application spec..."
    mkdir -p "$E2E_DIR/.auth"
    SEED_JSON="$(node --experimental-strip-types \
      "$E2E_DIR/playwright/seed-live-project.mts" 2>/tmp/opencode/idif-e2e-seed.log)" \
      || fail "could not seed live project (see /tmp/opencode/idif-e2e-seed.log)"
    printf '%s\n' "$SEED_JSON" > "$E2E_DIR/.auth/live-owner.json"
    export E2E_LIVE_PROJECT_TITLE="$(node -e 'process.stdout.write(JSON.parse(process.argv[1]).title)' "$SEED_JSON")"
    export E2E_LIVE_PROJECT_ID="$(node -e 'process.stdout.write(JSON.parse(process.argv[1]).projectId)' "$SEED_JSON")"
    export E2E_LIVE_PROJECT_TXID="$(node -e 'process.stdout.write(JSON.parse(process.argv[1]).txid)' "$SEED_JSON")"
    export E2E_LIVE_OWNER_DID="$(node -e 'process.stdout.write(JSON.parse(process.argv[1]).did)' "$SEED_JSON")"
    export E2E_LIVE_OWNER_TOKEN="$(node -e 'process.stdout.write(JSON.parse(process.argv[1]).token)' "$SEED_JSON")"
    export E2E_LIVE_CAMPAIGN_ID="$(node -e 'process.stdout.write(JSON.parse(process.argv[1]).campaignId)' "$SEED_JSON")"
    export E2E_LIVE_CAMPAIGN_TITLE="$(node -e 'process.stdout.write(JSON.parse(process.argv[1]).campaignTitle)' "$SEED_JSON")"
    export E2E_LIVE_PLAN_ID="$(node -e 'process.stdout.write(JSON.parse(process.argv[1]).planId)' "$SEED_JSON")"
    export E2E_LIVE_PAYMENT_REQUEST_ID="$(node -e 'process.stdout.write(JSON.parse(process.argv[1]).paymentRequestId)' "$SEED_JSON")"
  fi
else
  export EXPO_PUBLIC_BACKEND_MODE=mock
  export E2E_MODE=mock
  export E2E_STACK=mock
fi

if [ "$SKIP_BUILD" = "0" ]; then
  info "Building web bundle (mode=$MODE)..."
  rm -rf "$WEB_DIR"
  (cd "$ROOT" && npx expo export --platform web --output-dir "$WEB_DIR" --clear) \
    || fail "web export failed"
  log "Web bundle: $WEB_DIR"
else
  [ -d "$WEB_DIR" ] || fail "--skip-build but $WEB_DIR does not exist"
fi

# Playwright's tests need a served web build. Start one unless the caller
# points APP_URL at an already-running instance (docker compose does).
export E2E_WEB_DIR="$WEB_DIR"
export WEB_PORT="$PORT"
SERVER_PID=""
cleanup() {
  if [ -n "$SERVER_PID" ]; then kill "$SERVER_PID" 2>/dev/null || true; fi
  rm -f "$E2E_DIR/.auth/user.json" "$E2E_DIR/.auth/live-owner.json"
  if [ "$MODE" = "live" ] && [ "${E2E_KEEP_INFRA:-0}" != "1" ]; then
    echo "[e2e] cleaning up live infrastructure (set E2E_KEEP_INFRA=1 to keep it)..."
    (cd "$ROOT" && ./e2e/infra.sh clean) || true
  fi
}
trap cleanup EXIT

if [ -z "${APP_URL:-}" ]; then
  info "Serving $WEB_DIR on http://127.0.0.1:$PORT ..."
  node "$E2E_DIR/serve-web.mjs" >/tmp/opencode/idif-e2e-web.log 2>&1 &
  SERVER_PID=$!
  export APP_URL="http://127.0.0.1:$PORT"
  for _ in $(seq 1 30); do
    curl -sf "$APP_URL" >/dev/null 2>&1 && break
    sleep 1
  done
  curl -sf "$APP_URL" >/dev/null 2>&1 || fail "web server did not start (see /tmp/opencode/idif-e2e-web.log)"
fi
export E2E_STORAGE_STATE="${E2E_STORAGE_STATE:-$E2E_DIR/.auth/user.json}"
mkdir -p "$(dirname "$E2E_STORAGE_STATE")"

info "Running Playwright (APP_URL=$APP_URL, mode=$MODE${STACK:+, stack=$STACK})..."
cd "$ROOT"
npx playwright test --config e2e/playwright.config.ts "${PLAYWRIGHT_ARGS[@]}"

log "E2E passed. Report: e2e/playwright-report/index.html"
