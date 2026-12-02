#!/usr/bin/env bash
# Native E2E runner (Maestro).
#
# Requires:
#   - maestro on PATH (https://maestro.mobile.dev)
#   - an Android emulator/device with the IDIF APK installed
#
# Usage:
#   ./e2e/maestro.sh                         # smoke flow
#   ./e2e/maestro.sh e2e/maestro/smoke.yaml  # explicit flow
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
FLOW="${1:-$ROOT/e2e/maestro/smoke.yaml}"

GREEN='\033[0;32m'; RED='\033[0;31m'; NC='\033[0m'
ok()  { echo -e "${GREEN}[OK]${NC} $1"; }
fail(){ echo -e "${RED}[FAIL]${NC} $1"; exit 1; }

command -v maestro >/dev/null 2>&1 \
  || fail "maestro is not installed (https://maestro.mobile.dev)"
[ -f "$FLOW" ] || fail "flow not found: $FLOW"
adb devices | grep -qw device \
  || fail "no Android device/emulator attached (adb devices)"

# The PDF picker flow selects this from the system Downloads folder.
if [ -f "$ROOT/e2e/fixtures/proof.pdf" ]; then
  adb push "$ROOT/e2e/fixtures/proof.pdf" /sdcard/Download/idif-e2e-proof.pdf >/dev/null \
    && ok "Pushed PDF fixture to Downloads"
fi

ok "Running Maestro flow: $FLOW"
maestro test "$FLOW"
ok "Native flow passed"
