#!/usr/bin/env bash
# Account data export verification on an attached Android device.
#
#   ./e2e/android-export-adb.sh            # verify one export
#   ./e2e/android-export-adb.sh --setup    # register a device wallet first (Maestro)
#   RUNS=2 ./e2e/android-export-adb.sh     # verify repeated exports
#
# Preconditions:
#   - adb on PATH and exactly one device in the `device` state
#   - an installed mock/E2E build (EXPO_PUBLIC_BACKEND_MODE=mock,
#     EXPO_PUBLIC_E2E=1) so no real secrets or backend are needed
#
# Full JSON validation needs a debuggable APK (debug + Metro) because the cache
# file is read through `run-as`. A release APK gets the UI/share-sheet check and
# a [SKIP] for the file contents.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ADB="${ADB:-adb}"
PKG="${IDIF_PACKAGE:-com.idif.app}"
RUNS="${RUNS:-1}"
SETUP=0

if [ "${1:-}" = "--setup" ]; then
  SETUP=1
fi

GREEN='\033[0;32m'; YELLOW='\033[0;33m'; RED='\033[0;31m'; NC='\033[0m'
ok()   { echo -e "${GREEN}[OK]${NC} $1"; }
warn() { echo -e "${YELLOW}[WARN]${NC} $1"; }
skip() { echo -e "${YELLOW}[SKIP]${NC} $1"; }
fail() { echo -e "${RED}[FAIL]${NC} $1" >&2; exit 1; }

command -v "$ADB" >/dev/null 2>&1 || fail "adb not found (install platform-tools)"
command -v python3 >/dev/null 2>&1 || fail "python3 is required for JSON/UI validation"

DEVICE_COUNT="$("$ADB" devices | awk 'NR > 1 && $2 == "device" { count += 1 } END { print count + 0 }')"
[ "$DEVICE_COUNT" -eq 1 ] || fail "expected exactly one adb device in the 'device' state, found $DEVICE_COUNT"
export ANDROID_SERIAL="${ANDROID_SERIAL:-$("$ADB" devices | awk 'NR > 1 && $2 == "device" { print $1; exit }')}"
ok "device $ANDROID_SERIAL"

TMP="${IDIF_ADB_TMP:-/tmp/opencode/idif-android-export}"
rm -rf "$TMP"
mkdir -p "$TMP"

UI_HELPER="$TMP/ui.py"
VALIDATE_HELPER="$TMP/validate.py"

cat > "$UI_HELPER" <<'PY'
#!/usr/bin/env python3
"""Inspect a `uiautomator dump` XML file for the export screen."""
import re
import sys
import xml.etree.ElementTree as ET

path, mode = sys.argv[1], sys.argv[2]
nodes = list(ET.parse(path).getroot().iter("node"))


def find(testid: str):
    for node in nodes:
        resource_id = node.attrib.get("resource-id", "")
        if (
            resource_id == testid
            or resource_id.endswith("/" + testid)
            or resource_id.endswith(":" + testid)
            or node.attrib.get("content-desc", "") == testid
        ):
            return node
    return None


if mode == "assert":
    missing = [testid for testid in ("account-export-counts", "account-export-btn") if find(testid) is None]
    counts = re.compile(r"\d+\s+projects\s*·\s*\d+\s+ledger records")
    texts = [node.attrib.get("text", "") for node in nodes]
    texts += [node.attrib.get("content-desc", "") for node in nodes]
    if not any(counts.search(text) for text in texts):
        missing.append("counts-text")
    if missing:
        print("MISSING " + ",".join(missing))
        sys.exit(2)
elif mode == "center":
    node = find(sys.argv[3])
    if node is None:
        print("MISSING " + sys.argv[3])
        sys.exit(2)
    match = re.fullmatch(r"\[(\d+),(\d+)\]\[(\d+),(\d+)\]", node.attrib.get("bounds", ""))
    if not match:
        print("NO_BOUNDS")
        sys.exit(3)
    x1, y1, x2, y2 = (int(value) for value in match.groups())
    print(f"{(x1 + x2) // 2} {(y1 + y2) // 2}")
else:
    sys.exit("unknown mode: " + mode)
PY

cat > "$VALIDATE_HELPER" <<'PY'
#!/usr/bin/env python3
"""Validate a pulled account export JSON file."""
import json
import re
import sys

with open(sys.argv[1], encoding="utf-8") as handle:
    data = json.load(handle)

errors = []


def check(condition: bool, message: str) -> None:
    if not condition:
        errors.append(message)


check(data.get("schema") == "idif.account-export", "schema")
check(data.get("schemaVersion") == 1, "schemaVersion")
check(
    isinstance(data.get("exportedAt"), str) and data["exportedAt"].endswith("Z"),
    "exportedAt",
)
check(
    isinstance(data.get("did"), str) and data["did"].startswith("did:"),
    "did",
)

projects = data.get("projects")
records = data.get("ledgerRecords")
check(isinstance(projects, list), "projects")
check(isinstance(records, list), "ledgerRecords")
counts = data.get("counts") or {}
check(counts.get("projects") == len(projects or []), "counts.projects")
check(counts.get("records") == len(records or []), "counts.records")

SECRET_KEYS = {
    "seed", "seedhex", "privatekey", "secretkey", "mnemonic",
    "recoveryphrase", "pin", "pinhash", "password", "passwordhash",
    "walletpassword", "passphrase", "secret", "apikey", "keymaterial",
    "dek", "sessiontoken", "accesstoken", "refreshtoken", "purchasetoken",
    "authorization", "walletfile",
}
leaked = []


def walk(value):
    if isinstance(value, dict):
        for key, child in value.items():
            if re.sub(r"[_\-\s]", "", key).lower() in SECRET_KEYS:
                leaked.append(key)
            walk(child)
    elif isinstance(value, list):
        for child in value:
            walk(child)


walk(data)
check(not leaked, "secret keys: " + ", ".join(sorted(set(leaked))))

settings = data.get("settings")
check(isinstance(settings, dict), "settings")
check(isinstance((settings or {}).get("locale"), str), "settings.locale")
check("simulateFailure" not in (settings or {}), "settings.simulateFailure")
check(
    "settlementFailureReason" not in (settings or {}),
    "settings.settlementFailureReason",
)
check(bool(re.search(r"secrets", str(data.get("note", "")), re.IGNORECASE)), "note")

if errors:
    print("INVALID " + "; ".join(errors))
    sys.exit(2)

print(
    f"projects={len(projects)} records={len(records)} did={data['did']}"
)
PY

if [ "$SETUP" -eq 1 ]; then
  command -v maestro >/dev/null 2>&1 || fail "--setup needs maestro on PATH"
  echo "==> Native setup (Maestro)"
  ( cd "$ROOT" && maestro test e2e/maestro/native_setup.yaml )
fi

# Start each run from a clean crash buffer so stale entries cannot mask (or
# falsely fail) this run.
"$ADB" logcat -c -b crash >/dev/null 2>&1 || warn "could not clear the crash log buffer"

dump_ui() {
  attempt=1
  while [ "$attempt" -le 5 ]; do
    if "$ADB" shell uiautomator dump /sdcard/idif-window.xml >/dev/null 2>&1 \
      && "$ADB" exec-out cat /sdcard/idif-window.xml > "$TMP/window.xml" 2>/dev/null \
      && python3 "$UI_HELPER" "$TMP/window.xml" assert >/dev/null 2>&1; then
      return 0
    fi
    attempt=$((attempt + 1))
    sleep 2
  done
  python3 "$UI_HELPER" "$TMP/window.xml" assert || true
  return 1
}

focus_window() {
  "$ADB" shell dumpsys window 2>/dev/null | grep -m1 'mCurrentFocus' || true
}

share_sheet_visible() {
  local focus
  focus="$(focus_window)"
  case "$focus" in
    *[Cc]hooser*|*[Rr]esolver*|*[Ii]ntent[Rr]esolver*) return 0 ;;
    *) return 1 ;;
  esac
}

pull_export() {
  local file
  file="$(
    "$ADB" shell run-as "$PKG" ls -1t cache 2>/dev/null \
      | tr -d '\r' \
      | grep -m1 '^idif-export-.*\.json$' \
      || true
  )"

  if [ -z "$file" ]; then
    return 1
  fi

  "$ADB" exec-out run-as "$PKG" cat "cache/$file" > "$TMP/export.json" 2>/dev/null
  printf '%s' "$file"
}

RUN_INDEX=1
while [ "$RUN_INDEX" -le "$RUNS" ]; do
  echo "==> Export run $RUN_INDEX/$RUNS"

  if ! "$ADB" shell am start -W -a android.intent.action.VIEW \
    -d "idif:///account/export" "$PKG" >/dev/null 2>&1; then
    fail "could not open the export screen via the idif:// deep link"
  fi
  sleep 2

  dump_ui || fail "export screen is missing account-export-counts/account-export-btn (see $TMP/window.xml)"
  ok "export screen shows counts and the create button"

  TAP_POS="$(python3 "$UI_HELPER" "$TMP/window.xml" center account-export-btn)" \
    || fail "could not read account-export-btn bounds"
  read -r TAP_X TAP_Y <<< "$TAP_POS"
  "$ADB" shell input tap "$TAP_X" "$TAP_Y"
  sleep 3

  SHARE_VISIBLE=0
  for _ in 1 2 3 4 5; do
    if share_sheet_visible; then
      SHARE_VISIBLE=1
      break
    fi
    sleep 1
  done

  if [ "$SHARE_VISIBLE" -eq 1 ]; then
    ok "system share sheet opened ($(focus_window | tr -d '\r'))"
    "$ADB" shell input keyevent 4 >/dev/null 2>&1 || true
    sleep 1
  else
    warn "could not confirm the share sheet; current focus: $(focus_window | tr -d '\r')"
  fi

  if "$ADB" shell run-as "$PKG" true >/dev/null 2>&1; then
    EXPORT_FILE="$(pull_export || true)"
    if [ -z "$EXPORT_FILE" ]; then
      fail "no idif-export-*.json file in the app cache"
    fi
    [[ "$EXPORT_FILE" =~ ^idif-export-.+-[0-9]{8}-[0-9]{4}\.json$ ]] \
      || fail "unexpected export filename: $EXPORT_FILE"
    ok "cache file $EXPORT_FILE"

    if ! python3 "$VALIDATE_HELPER" "$TMP/export.json"; then
      fail "pulled export failed schema/secret validation"
    fi
    ok "pulled export is valid"
  else
    skip "release/non-debuggable build: file contents not readable via run-as"
  fi

  CRASHES="$("$ADB" logcat -d -b crash 2>/dev/null || true)"
  if grep -q "$PKG" <<< "$CRASHES"; then
    grep "$PKG" <<< "$CRASHES" >&2
    fail "crash log contains an entry for $PKG"
  fi
  ok "no crash entry for $PKG"

  RUN_INDEX=$((RUN_INDEX + 1))
done

echo
ok "Android account export verification completed"
echo "   device: $ANDROID_SERIAL"
echo "   runs:   $RUNS"
echo "   dump:   $TMP/window.xml"
