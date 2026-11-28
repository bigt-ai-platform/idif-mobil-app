#!/usr/bin/env bash
# Android native E2E over adb: Maestro journeys plus a real network-loss check.
#
#   ./e2e/android-native.sh                 # all Maestro flows + offline/reconnect
#   ./e2e/android-native.sh --offline-only  # only the airplane-mode check
#
# Requires an authenticated mock/E2E build (see e2e/README.md), adb on PATH and
# a device with USB debugging. Airplane mode is always restored on exit.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
ADB="${ADB:-adb}"
MODE="${1:-suite}"

command -v "$ADB" >/dev/null 2>&1 || { echo "adb not found" >&2; exit 1; }
command -v maestro >/dev/null 2>&1 || { echo "maestro not found" >&2; exit 1; }
"$ADB" devices | grep -qw device || { echo "no Android device attached" >&2; exit 1; }

restore_network() {
  "$ADB" shell cmd connectivity airplane-mode disable >/dev/null 2>&1 || true
}
trap restore_network EXIT

if [ "$MODE" != "--offline-only" ]; then
  maestro test e2e/maestro
fi

echo "==> online setup"
maestro test e2e/maestro/native_setup.yaml

echo "==> airplane mode on"
"$ADB" shell cmd connectivity airplane-mode enable
maestro test e2e/maestro-adb/offline.yaml

echo "==> airplane mode off"
restore_network
sleep 3
maestro test e2e/maestro-adb/online.yaml
trap - EXIT

echo "[OK] Android native E2E completed"
