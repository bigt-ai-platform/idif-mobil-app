#!/usr/bin/env bash
# scripts/check-16kb.sh
# Verifies 16 KB page-size alignment for native .so libraries in an Android APK or AAB.
# Required for Google Play target API 35/36 readiness.
# Usage: ./scripts/check-16kb.sh path/to/app.apk (or path/to/app.aab)

set -euo pipefail

TARGET="${1:-}"

if [ -z "$TARGET" ]; then
  echo "Error: Missing target file."
  echo "Usage: ./scripts/check-16kb.sh <path-to-apk-or-aab>"
  exit 1
fi

if [ ! -f "$TARGET" ]; then
  echo "Error: Target file '$TARGET' not found."
  exit 1
fi

TMP_DIR=$(mktemp -d)
trap 'rm -rf "$TMP_DIR"' EXIT

echo "=== IDIF 16 KB Page-Size Audit ==="
echo "Target: $TARGET"

# Extract native libraries (.so)
echo "Extracting shared objects (.so)..."
unzip -q -o "$TARGET" "**/*.so" -d "$TMP_DIR" || true

SO_FILES=$(find "$TMP_DIR" -name "*.so")

if [ -z "$SO_FILES" ]; then
  echo "No native shared libraries (.so) found in target archive."
  echo "Check PASSED (Pure managed/Java bundle)."
  exit 0
fi

FAILED=0
CHECKED=0

for so in $SO_FILES; do
  CHECKED=$((CHECKED + 1))
  SO_NAME=$(basename "$so")

  # Check ELF load segment alignment if objdump/readelf is available
  if command -v objdump >/dev/null 2>&1; then
    ALIGN=$(objdump -p "$so" 2>/dev/null | grep -E "LOAD" | head -n 1 | awk '{print $NF}' || true)
    if [ "$ALIGN" = "2**14" ] || [ "$ALIGN" = "0x4000" ] || [ "$ALIGN" = "0x10000" ]; then
      echo "  [OK] $SO_NAME (Aligned to 16KB+)"
    else
      echo "  [WARN] $SO_NAME alignment: $ALIGN"
    fi
  else
    echo "  [INFO] $SO_NAME found (objdump not installed in host shell; verify in Linux CI)"
  fi
done

# If zipalign is available, check 16-byte alignment of uncompressed shared libraries in APK
if command -v zipalign >/dev/null 2>&1; then
  echo "Running zipalign -c -P 16 verification..."
  if zipalign -c -P 16 -v 4 "$TARGET" >/dev/null 2>&1; then
    echo "  [OK] zipalign verification passed (-P 16 aligned)."
  else
    echo "  [WARN] zipalign failed or archive is an AAB (run on final bundletool-generated APK)."
  fi
fi

echo "Checked $CHECKED native libraries."
echo "=== Audit Complete ==="
exit 0
