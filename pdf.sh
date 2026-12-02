#!/usr/bin/env bash
# pdf.sh — build the phone-sized IDIF demo guide PDF.
#
#   ./pdf.sh                       # English + Chinese if sources exist
#   ./pdf.sh --lang=en             # one language
#   ./pdf.sh --lang=en,zh
#   ./pdf.sh --out-dir=out
#   ./pdf.sh --capture             # capture screenshots from an attached adb device first
#                                   # (requires e2e/maestro/demo-screenshots-<lang>.yaml
#                                   #  and an unlocked device; adb cannot bypass a PIN)
#
# Sources:
#   IDIF_DEMO.md                  English guide
#   IDIF_DEMO.zh.md               Chinese guide (optional; required for a Chinese PDF)
#   assets/demo/                  English screenshots referenced by the guide
#   assets/demo/zh/               Chinese screenshots (optional; if absent the English set is used)
#
# The renderer is ../dai/scripts/docs-pdf.mts (headless Chromium). Set
# CHROME_BIN if Chromium is not on PATH. The output is written to out/.
#
# Screenshot capture uses `adb` and Maestro when --capture is passed. The device
# must be unlocked; a secure lock screen cannot be bypassed over adb.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"

LANGS_CSV="${LANGS:-en,zh}"
OUT_DIR="$ROOT/out"
CAPTURE=0
FALLBACK_EN=0

for arg in "$@"; do
  case "$arg" in
    --lang=*) LANGS_CSV="${arg#--lang=}" ;;
    --out-dir=*) OUT_DIR="${arg#--out-dir=}" ;;
    --capture) CAPTURE=1 ;;
    --fallback-en) FALLBACK_EN=1 ;;
    -h|--help)
      sed -n '2,22p' "$0" | sed 's/^# \{0,1\}//'
      exit 0
      ;;
    -*)
      echo "unknown option: $arg" >&2
      exit 2
      ;;
    *)
      # Positional language list, e.g. `./pdf.sh en` or `./pdf.sh en,zh`.
      LANGS_CSV="$arg"
      ;;
  esac
done

DOCS_PDF="$ROOT/../dai/scripts/docs-pdf.mts"
[ -f "$DOCS_PDF" ] || { echo "missing renderer: $DOCS_PDF" >&2; exit 1; }
command -v npx >/dev/null 2>&1 || { echo "npx is required" >&2; exit 1; }
mkdir -p "$OUT_DIR"

find_adb() {
  if [ -n "${ADB:-}" ] && command -v "$ADB" >/dev/null 2>&1; then
    echo "$ADB"
    return
  fi
  for candidate in \
    "$(command -v adb 2>/dev/null || true)" \
    "$HOME/android-sdk/platform-tools/adb" \
    "$HOME/Android/Sdk/platform-tools/adb" \
    "/opt/android-sdk/platform-tools/adb"; do
    if [ -n "$candidate" ] && [ -x "$candidate" ]; then
      echo "$candidate"
      return
    fi
  done
}

capture_screens() {
  local lang="$1"
  local adb
  adb="$(find_adb || true)"
  if [ -z "$adb" ]; then
    echo "[capture:$lang] adb not found; skipping" >&2
    return 1
  fi
  if ! "$adb" get-state >/dev/null 2>&1; then
    echo "[capture:$lang] no adb device attached; skipping" >&2
    return 1
  fi
  local flow="$ROOT/e2e/maestro/demo-screenshots-$lang.yaml"
  if [ ! -f "$flow" ]; then
    echo "[capture:$lang] missing $flow; skipping" >&2
    return 1
  fi
  command -v maestro >/dev/null 2>&1 || {
    echo "[capture:$lang] maestro not found; skipping" >&2
    return 1
  }
  echo "[capture:$lang] running Maestro screenshot flow"
  maestro test "$flow"
}


for lang in ${LANGS_CSV//,/ }; do
  [ -n "$lang" ] || continue

  md="$ROOT/IDIF_DEMO.md"
  if [ "$lang" != "en" ]; then
    if [ -f "$ROOT/IDIF_DEMO.$lang.md" ]; then
      md="$ROOT/IDIF_DEMO.$lang.md"
    elif [ "$FALLBACK_EN" = 1 ]; then
      echo "[$lang] no IDIF_DEMO.$lang.md; using English text with lang=$lang" >&2
    else
      echo "[$lang] missing IDIF_DEMO.$lang.md — create the translation or pass --fallback-en" >&2
      continue
    fi
  fi

  if [ "$CAPTURE" = 1 ]; then
    capture_screens "$lang" || true
  fi

  # Use language-specific screenshots when present. The renderer resolves
  # relative image paths against the markdown file, so a temp copy in the repo
  # root + a path rewrite is enough.
  tmp_md="$md"
  if [ "$lang" != "en" ] && [ -d "$ROOT/assets/demo/$lang" ]; then
    tmp_md="$(mktemp "$ROOT/.idif-demo-$lang.XXXXXX.md")"
    sed "s|(assets/demo/|(assets/demo/$lang/|g" "$md" > "$tmp_md"
  fi

  if [ "$lang" = "en" ]; then
    out="$OUT_DIR/idif-demo-guide.pdf"
  else
    out="$OUT_DIR/idif-demo-guide.$lang.pdf"
  fi
  echo "[$lang] $md → $out"
  npx tsx "$DOCS_PDF" --md "$tmp_md" --out "$out" --lang "$lang" --mobile

  if [ "$tmp_md" != "$md" ]; then
    rm -f "$tmp_md"
  fi
done

echo "done → $OUT_DIR"
