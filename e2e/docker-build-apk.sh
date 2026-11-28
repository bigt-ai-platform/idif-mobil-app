#!/usr/bin/env bash
# Build a debug/release APK in a Docker builder (wallet-style).
#
#   ./e2e/docker-build-apk.sh            # debug APK
#   BUILD_TYPE=release ./e2e/docker-build-apk.sh
#   ABI_SPLIT=arm64-v8a ./e2e/docker-build-apk.sh
#
# Output: e2e/out/idif-<debug|release>[-abi].apk
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
IMAGE="${IDIF_ANDROID_IMAGE:-idif-android-builder}"
BUILD_TYPE="${BUILD_TYPE:-debug}"
OUT_DIR="${OUT_DIR:-$ROOT/e2e/out}"
ABI_SPLIT="${ABI_SPLIT:-}"
mkdir -p "$OUT_DIR"

command -v docker >/dev/null || { echo "docker is required" >&2; exit 1; }

echo "==> Building Android builder image (first run is slow)..."
docker build -t "$IMAGE" -f "$ROOT/e2e/Dockerfile.android" "$ROOT"

echo "==> Running expo prebuild + gradle in container..."
docker run --rm \
  -v "$ROOT:/workspace" \
  -v "$OUT_DIR:/out" \
  -e HOME=/tmp \
  -e BUILD_TYPE="$BUILD_TYPE" \
  -e ABI_SPLIT="$ABI_SPLIT" \
  -w /workspace \
  "$IMAGE" \
  bash -lc '
    set -euo pipefail
    if [ ! -d node_modules ]; then npm ci; fi
    npx expo prebuild --platform android --no-install

    TASK="assembleDebug"
    if [ "$BUILD_TYPE" = "release" ]; then TASK="assembleRelease"; fi
    EXTRA=()
    if [ -n "$ABI_SPLIT" ]; then EXTRA+=("-PreactNativeArchitectures=$ABI_SPLIT"); fi
    ./android/gradlew -p android "$TASK" "${EXTRA[@]}"

    APK=$(ls android/app/build/outputs/apk/"$BUILD_TYPE"/*.apk | head -1)
    OUT="idif-${BUILD_TYPE}.apk"
    if [ -n "$ABI_SPLIT" ]; then
      OUT="idif-${BUILD_TYPE}-$(echo "$ABI_SPLIT" | tr "," "+").apk"
    fi
    cp "$APK" "/out/$OUT"
    sha256sum "/out/$OUT"
  '

echo "==> APK written under $OUT_DIR"
