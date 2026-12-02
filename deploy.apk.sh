#!/usr/bin/env bash
# deploy.apk.sh — build, sign and publish the IDIF Android APK (modeled on
# ../wallet/deploy.apk.sh). The app reads the OTA manifest written here.
#
#   ./deploy.apk.sh                          # signed production release APK (local build)
#   ./deploy.apk.sh --env=preview            # preview channel
#   ./deploy.apk.sh --aab                    # signed App Bundle (Play upload)
#   ./deploy.apk.sh --no-upload              # build + verify + manifest, no S3
#   ./deploy.apk.sh --skip-build             # package/upload the artifact in out/
#   ./deploy.apk.sh --arch=arm64-v8a         # one ABI (default arm64-v8a,armeabi-v7a)
#   ./deploy.apk.sh --region=asia            # S3 creds from deploy/env/.env.asia
#   ./deploy.apk.sh --no-latest              # skip the -latest APK alias
#   ./deploy.apk.sh --no-prune               # keep older channel artifacts
#
# Env:
#   APP_ENV          channel baked into the OTA manifest (default production)
#   BUILD_TYPE       release|aab (default release)
#   APP_VERSION      release version (default: highest vX.Y.Z tag, else package.json)
#   APP_VERSION_CODE monotonic Android versionCode (default: semver -> 1e6/1e3/1)
#   MANDATORY        true marks the OTA update mandatory (default false)
#   NOTES            release notes embedded in the OTA manifest
#   ARCHS            device ABIs (default arm64-v8a,armeabi-v7a; "all" keeps x86)
#   S3_ENDPOINT / S3_ACCESS_KEY / S3_SECRET_KEY / S3_BUCKET / S3_PREFIX
#   PUBLIC_BASE_URL  public URL prefix used in the manifest
#   OUT_DIR          local artifact dir (default ./out)
#
# Signing comes from keystore.properties (gitignored), which points at
# ~/keys/app/idif-release.keystore. signing.sha256 pins the one allowed
# certificate; every build is verified before it can be published.
set -euo pipefail
exec </dev/null

ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"

APP_ENV="${APP_ENV:-production}"
BUILD_TYPE="${BUILD_TYPE:-release}"
ARCHS="${ARCHS:-arm64-v8a,armeabi-v7a}"
REGION="${REGION:-europa}"
OUT_DIR="${OUT_DIR:-$ROOT/out}"
S3_BUCKET="${S3_BUCKET:-apps}"
S3_PREFIX="${S3_PREFIX:-idif/apk}"
case "$REGION" in
  asia|hk2|sg) S3_ENDPOINT="${S3_ENDPOINT:-https://s3-asia.bigt.ai}" ;;
  usa|us)      S3_ENDPOINT="${S3_ENDPOINT:-https://s3-us.bigt.ai}" ;;
  *)           S3_ENDPOINT="${S3_ENDPOINT:-https://s3.bigt.ai}" ;;
esac
PUBLIC_BASE_URL="${PUBLIC_BASE_URL:-${S3_ENDPOINT%/}/$S3_BUCKET}"
MC_IMAGE="${MC_IMAGE:-ghcr.io/bigt-ai-platform/mc:latest}"
SKIP_BUILD=0
LATEST=1
PRUNE=1
UPLOAD=1
DRY_RUN=0

for a in "$@"; do
  case "$a" in
    --release) BUILD_TYPE=release ;;
    --aab) BUILD_TYPE=aab ;;
    --debug) BUILD_TYPE=debug ;;
    --env=*) APP_ENV="${a#--env=}" ;;
    --arch=*) ARCHS="${a#--arch=}" ;;
    --region=*) REGION="${a#--region=}" ;;
    --skip-build) SKIP_BUILD=1 ;;
    --no-latest) LATEST=0 ;;
    --no-prune) PRUNE=0 ;;
    --no-upload|--local) UPLOAD=0 ;;
    --dry-run) UPLOAD=0; DRY_RUN=1 ;;
    --help|-h) sed -n '2,/^set -euo pipefail/p' "$0" | sed '$d'; exit 0 ;;
    *) echo "unknown arg: $a" >&2; exit 1 ;;
  esac
done

case "$BUILD_TYPE" in
  debug|release|aab) ;;
  *) echo "BUILD_TYPE must be debug|release|aab (got '$BUILD_TYPE')" >&2; exit 1 ;;
esac

# Play AABs must not request REQUEST_INSTALL_PACKAGES; S3 APKs self-update.
# Export before the release audit so the audit evaluates the real flavour.
if [ "$BUILD_TYPE" = "aab" ]; then
  export EXPO_PUBLIC_DISTRIBUTION=play
else
  export EXPO_PUBLIC_DISTRIBUTION=apk
fi

# ── version ────────────────────────────────────────────────────────────────
TAG="$(git tag --list 'v*' --sort=-v:refname 2>/dev/null | head -1 || true)"
TAG_VERSION="${TAG#v}"
VERSION="${APP_VERSION:-${TAG_VERSION:-$(node -p "require('./package.json').version")}}"
if [ -z "${APP_VERSION_CODE:-}" ]; then
  APP_VERSION_CODE="$(node -e '
    const [a,b,c]=String(process.argv[1]).split(".").map((n)=>parseInt(n,10)||0);
    console.log(a*1000000+b*1000+c || 1);
  ' "$VERSION")"
fi
[ "$APP_VERSION_CODE" -gt 0 ] 2>/dev/null || { echo "APP_VERSION_CODE must be a positive integer" >&2; exit 1; }

if [ "$BUILD_TYPE" = "release" ] || [ "$BUILD_TYPE" = "aab" ]; then
  if [ "${EXPO_PUBLIC_E2E:-0}" = "1" ]; then
    echo "refusing to publish a release with EXPO_PUBLIC_E2E=1 (test hooks enabled)." >&2
    exit 1
  fi
  if [ "${EXPO_PUBLIC_BACKEND_MODE:-}" != "live" ] && [ "${ALLOW_MOCK_RELEASE:-0}" != "1" ]; then
    echo "refusing to build a release in mock mode." >&2
    echo "    export EXPO_PUBLIC_BACKEND_MODE=live and the EXPO_PUBLIC_*_URL values," >&2
    echo "    or use ./deploy.sh --demo for the separate demo channel." >&2
    exit 1
  fi
  if [ "${ALLOW_MOCK_RELEASE:-0}" = "1" ] && [ "$APP_ENV" = "production" ]; then
    echo "refusing to publish a mock/demo build on the production channel." >&2
    echo "    use --env=demo (or ./deploy.sh --demo)." >&2
    exit 1
  fi
  if [ "${EXPO_PUBLIC_BACKEND_MODE:-}" = "live" ]; then
    [ -n "${EXPO_PUBLIC_KYC_URL:-}" ] || export EXPO_PUBLIC_KYC_URL="${EXPO_PUBLIC_IDIF_URL:-}"
    # The IDIF backend is the crash collector; default to its /crashes route.
    if [ -z "${EXPO_PUBLIC_CRASH_REPORT_URL:-}" ] && [ -n "${EXPO_PUBLIC_IDIF_URL:-}" ]; then
      export EXPO_PUBLIC_CRASH_REPORT_URL="${EXPO_PUBLIC_IDIF_URL%/}/crashes"
    fi
    if [ -z "${EXPO_PUBLIC_CONFIG_URL:-}" ] && [ -n "${EXPO_PUBLIC_APP_URL:-}" ]; then
      export EXPO_PUBLIC_CONFIG_URL="${EXPO_PUBLIC_APP_URL%/}/config.json"
    fi
    for var in EXPO_PUBLIC_AUTH_URL EXPO_PUBLIC_GATEWAY_URL EXPO_PUBLIC_INDEXER_URL EXPO_PUBLIC_FEED_URL EXPO_PUBLIC_IDIF_URL EXPO_PUBLIC_KYC_URL EXPO_PUBLIC_DAI_URL EXPO_PUBLIC_L1_ORDER_URL EXPO_PUBLIC_CRASH_REPORT_URL; do
      value="${!var:-}"
      if [ -z "$value" ]; then
        echo "refusing to publish: $var is unset (the APK would fall back to a loopback URL)." >&2
        exit 1
      fi
      case "$value" in
        https://*) ;;
        *) echo "refusing to publish: $var must be https:// (got $value)." >&2; exit 1 ;;
      esac
      case "$value" in
        *localhost*|*127.0.0.1*|*10.0.2.2*|*example.com*)
          echo "refusing to publish: $var points at a local/placeholder host ($value)." >&2
          exit 1
          ;;
      esac
    done
    EXPO_PUBLIC_BACKEND_MODE=live node --experimental-strip-types scripts/release-check.ts || {
      echo "release audit failed; fix the highlighted issues before publishing." >&2
      exit 1
    }
  fi
fi

export APP_VERSION="$VERSION"
export APP_VERSION_CODE
export EXPO_PUBLIC_APP_ENV="$APP_ENV"
export EXPO_NO_TELEMETRY=1
CI=1

SUFFIX=""
[ -n "${ARCHS:-}" ] && SUFFIX="-$(echo "$ARCHS" | tr ',' '+' | tr -d ' ')"
NAME="idif-$APP_ENV-$BUILD_TYPE-$VERSION$SUFFIX.apk"
LATEST_NAME="idif-$APP_ENV-$BUILD_TYPE-latest.apk"
FAMILY="idif-$APP_ENV-$BUILD_TYPE"

# ── signing ────────────────────────────────────────────────────────────────
if [ "$BUILD_TYPE" != "debug" ]; then
  node scripts/signing.mjs keystore >/dev/null || {
    echo "signing: keystore.properties is not the release key (see signing.sha256)" >&2
    exit 1
  }
  read_prop() { sed -n "s/^$1=//p" keystore.properties 2>/dev/null | head -1; }
  STORE_FILE="${KEYSTORE_FILE:-$(read_prop storeFile)}"
  STORE_PASS="${KEYSTORE_PASSWORD:-$(read_prop storePassword)}"
  KEY_ALIAS="${KEY_ALIAS:-$(read_prop keyAlias)}"
  KEY_PASS="${KEY_PASSWORD:-$(read_prop keyPassword)}"
  [ -n "$STORE_FILE" ] && [ -f "$STORE_FILE" ] || { echo "signing: keystore not found (${STORE_FILE:-none})" >&2; exit 1; }
fi

# ── build ──────────────────────────────────────────────────────────────────
if [ "$SKIP_BUILD" = "0" ]; then
  if [ ! -d node_modules ]; then
    npm install --no-audit --no-fund
  fi
  # Metro's transform cache is keyed by source files, not EXPO_PUBLIC_* values.
  # CI=1 disables expo's automatic cache reset, so a mock -> live build can
  # otherwise embed the previous environment. Clear it before every release.
  rm -rf "${TMPDIR:-/tmp}/metro-cache"
  npx expo prebuild -p android --clean
  if [ -z "${ANDROID_HOME:-}" ] && [ -d "$HOME/android-sdk" ]; then
    export ANDROID_HOME="$HOME/android-sdk"
    export ANDROID_SDK_ROOT="$ANDROID_HOME"
  fi
  if [ -z "${JAVA_HOME:-}" ]; then
    for candidate in "$HOME/.gradle/jdks/eclipse_adoptium-21-amd64-linux.2" /usr/lib/jvm/java-21-openjdk-amd64; do
      [ -x "$candidate/bin/javac" ] && export JAVA_HOME="$candidate" && break
    done
  fi
  # apksigner's launcher resolves `java` from PATH, not JAVA_HOME.
  [ -n "${JAVA_HOME:-}" ] && export PATH="$JAVA_HOME/bin:$PATH"
  TASK="assembleRelease"
  [ "$BUILD_TYPE" = "aab" ] && TASK="bundleRelease"
  [ "$BUILD_TYPE" = "debug" ] && TASK="assembleDebug"
  GRADLE_ARGS=("-PreactNativeArchitectures=$ARCHS")
  if [ "$BUILD_TYPE" != "debug" ]; then
    GRADLE_ARGS+=(
      "-Pandroid.injected.signing.store.file=$STORE_FILE"
      "-Pandroid.injected.signing.store.password=$STORE_PASS"
      "-Pandroid.injected.signing.key.alias=$KEY_ALIAS"
      "-Pandroid.injected.signing.key.password=$KEY_PASS"
    )
  fi
  ./android/gradlew -p android "$TASK" --console=plain "${GRADLE_ARGS[@]}"
fi

if [ "$BUILD_TYPE" = "aab" ]; then
  SRC="$(ls android/app/build/outputs/bundle/release/*.aab 2>/dev/null | head -1)"
  NAME="${NAME%.apk}.aab"
  LATEST_NAME=""
else
  SRC="$(ls android/app/build/outputs/apk/"$BUILD_TYPE"/*.apk 2>/dev/null | head -1)"
fi
[ -n "$SRC" ] && [ -f "$SRC" ] || { echo "missing built artifact (run without --skip-build first)" >&2; exit 1; }

if [ "$BUILD_TYPE" != "debug" ]; then
  node scripts/signing.mjs artifact "$SRC"
  if [ "$BUILD_TYPE" = "release" ]; then
    node scripts/appid.mjs artifact "$SRC"
  fi
fi

mkdir -p "$OUT_DIR"
ARTIFACT="$OUT_DIR/$NAME"
cp -f "$SRC" "$ARTIFACT"
SHA="$(sha256sum "$ARTIFACT" | cut -d' ' -f1)"
MD5="$(md5sum "$ARTIFACT" | cut -d' ' -f1)"
SIZE="$(stat -c %s "$ARTIFACT" 2>/dev/null || stat -f %z "$ARTIFACT")"
echo "artifact: $ARTIFACT"
echo "sha256:   $SHA"
echo "md5:      $MD5"
echo "version:  $VERSION (code $APP_VERSION_CODE)"

if [ "$BUILD_TYPE" = "release" ] && [ "$LATEST" = "1" ]; then
  cp -f "$ARTIFACT" "$OUT_DIR/$LATEST_NAME"
fi

# ── OTA manifest ───────────────────────────────────────────────────────────
MANIFEST=""
if [ "$BUILD_TYPE" = "release" ]; then
  MANIFEST="$OUT_DIR/$FAMILY-latest.json"
  APP_URL="${PUBLIC_BASE_URL%/}/$S3_PREFIX/$NAME"
  MANDATORY="${MANDATORY:-false}"
  NOTES="${NOTES:-}"
  node -e '
    const fs=require("fs");
    const [file,version,code,url,sha,md5,size,mandatory,notes,packageName]=process.argv.slice(1);
    fs.writeFileSync(file, JSON.stringify({
      versionName: version,
      versionCode: Number(code),
      url,
      sha256: sha,
      md5,
      size: Number(size),
      mandatory: mandatory === "true",
      notes,
      package: packageName,
      publishedAt: new Date().toISOString(),
    }, null, 2) + "\n");
  ' "$MANIFEST" "$VERSION" "$APP_VERSION_CODE" "$APP_URL" "$SHA" "$MD5" "$SIZE" "$MANDATORY" "$NOTES" "com.idif.app"
  echo "manifest: $MANIFEST"
  echo "          $APP_URL"
fi

# ── upload ─────────────────────────────────────────────────────────────────
# Credential precedence (no value is ever printed):
#   1. S3_ACCESS_KEY / S3_SECRET_KEY in the environment
#   2. this repo's deploy/env/.env.<region>
#   3. ../dai/deploy/env/.env.<region>   (shared app S3 user)
#   4. ../pm/minio/.env.<region> or .env (MinIO root, active-active mesh)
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

if [ "$UPLOAD" = "1" ] || [ "$DRY_RUN" = "1" ]; then
  if ! load_s3_creds; then
    if [ "$DRY_RUN" = "1" ]; then
      echo "creds: none found (env, deploy/env, ../dai/deploy/env, ../pm/minio)"
      exit 0
    fi
    echo "upload: S3 credentials missing (env, deploy/env, ../dai/deploy/env, ../pm/minio)" >&2
    echo "        artifact kept in $OUT_DIR — use --no-upload to silence" >&2
    exit 0
  fi
  echo "creds: $CRED_SOURCE"
  if [ "$DRY_RUN" = "1" ]; then
    echo "dry-run: $OUT_DIR/$NAME would upload to ${PUBLIC_BASE_URL%/}/$S3_PREFIX/$NAME"
    exit 0
  fi
  if ! docker image inspect "$MC_IMAGE" >/dev/null 2>&1; then
    if command -v timeout >/dev/null 2>&1; then
      timeout --kill-after=10 120 docker pull "$MC_IMAGE" >/dev/null 2>&1 || true
    else
      docker pull "$MC_IMAGE" >/dev/null 2>&1 || true
    fi
    if ! docker image inspect "$MC_IMAGE" >/dev/null 2>&1; then
      MC_IMAGE="quay.io/minio/minio:latest"
      docker image inspect "$MC_IMAGE" >/dev/null 2>&1 || docker pull "$MC_IMAGE" >/dev/null 2>&1 || true
    fi
  fi
  mc_cp() {
    docker run --rm -e S3_ENDPOINT="$S3_ENDPOINT" -e S3_ACCESS_KEY="$S3_ACCESS_KEY" \
      -e S3_SECRET_KEY="$S3_SECRET_KEY" -v "$OUT_DIR:/out" -e MC_SRC="$1" -e MC_DST="$2" \
      --entrypoint /bin/sh "$MC_IMAGE" -c \
      'mc alias set up "$S3_ENDPOINT" "$S3_ACCESS_KEY" "$S3_SECRET_KEY" >/dev/null && mc cp "$MC_SRC" "$MC_DST"'
  }

  # What is live right now: versionCode must strictly increase, and the
  # published artifact should carry the same certificate (warn, do not block —
  # publishing a correctly signed build over a wrong one is the repair).
  LIVE_JSON=".live-$APP_ENV-release.json"
  LIVE_APK=".live-$APP_ENV-release.apk"
  if [ "$LATEST" = "1" ] && [ "$BUILD_TYPE" = "release" ] \
     && mc_cp "up/$S3_BUCKET/$S3_PREFIX/$FAMILY-latest.json" "/out/$LIVE_JSON" >/dev/null 2>&1; then
    LIVE_CODE="$(node -e 'const fs=require("fs");const j=JSON.parse(fs.readFileSync(process.argv[1],"utf8"));console.log(Number(j.versionCode)||0)' "$OUT_DIR/$LIVE_JSON" 2>/dev/null || echo 0)"
    LIVE_URL="$(node -e 'const fs=require("fs");const j=JSON.parse(fs.readFileSync(process.argv[1],"utf8"));console.log(typeof j.url==="string"?j.url:"")' "$OUT_DIR/$LIVE_JSON" 2>/dev/null || true)"
    if [ "${LIVE_CODE:-0}" -ge "$APP_VERSION_CODE" ]; then
      echo "refusing to publish: live manifest is versionCode $LIVE_CODE, this build is $APP_VERSION_CODE" >&2
      echo "    versionCode must strictly increase (bump APP_VERSION or APP_VERSION_CODE)." >&2
      rm -f "$OUT_DIR/$LIVE_JSON" "$OUT_DIR/$LIVE_APK"
      exit 1
    fi
    if [ -n "$LIVE_URL" ] && mc_cp "up/$S3_BUCKET/$S3_PREFIX/$(basename "$LIVE_URL")" "/out/$LIVE_APK" >/dev/null 2>&1; then
      if node scripts/signing.mjs artifact "$OUT_DIR/$LIVE_APK" >/dev/null 2>&1; then
        echo "live: published release carries the production key"
      else
        echo "WARNING: the published release is signed by a DIFFERENT certificate;" >&2
        echo "    devices running it need a manual reinstall, not an OTA upgrade." >&2
      fi
    fi
  fi
  rm -f "$OUT_DIR/$LIVE_JSON" "$OUT_DIR/$LIVE_APK"

  mc_cp "/out/$NAME" "up/$S3_BUCKET/$S3_PREFIX/$NAME" \
    || { echo "upload failed — check S3_* creds" >&2; exit 1; }
  if [ -n "$LATEST_NAME" ]; then
    mc_cp "/out/$LATEST_NAME" "up/$S3_BUCKET/$S3_PREFIX/$LATEST_NAME" \
      || { echo "latest-alias upload failed" >&2; exit 1; }
  fi
  if [ -n "$MANIFEST" ]; then
    mc_cp "/out/$FAMILY-latest.json" "up/$S3_BUCKET/$S3_PREFIX/$FAMILY-latest.json" \
      || { echo "manifest upload failed" >&2; exit 1; }
  fi
  echo "uploaded: ${PUBLIC_BASE_URL%/}/$S3_PREFIX/$NAME"

  # Re-download the object the manifest points at and verify bytes + key + id.
  VERIFY=".verify-$APP_ENV-$BUILD_TYPE.apk"
  mc_cp "up/$S3_BUCKET/$S3_PREFIX/$NAME" "/out/$VERIFY" \
    || { echo "could not re-download $NAME to verify it" >&2; exit 1; }
  GOT_SHA="$(sha256sum "$OUT_DIR/$VERIFY" | cut -d' ' -f1)"
  [ "$GOT_SHA" = "$SHA" ] || { echo "uploaded sha256 $GOT_SHA != built $SHA" >&2; exit 1; }
  if [ "$BUILD_TYPE" != "debug" ]; then
    node scripts/signing.mjs artifact "$OUT_DIR/$VERIFY" \
      || { echo "uploaded object is not signed with the production key" >&2; exit 1; }
    [ "$BUILD_TYPE" = "aab" ] || node scripts/appid.mjs artifact "$OUT_DIR/$VERIFY" \
      || { echo "uploaded object declares the wrong Android package" >&2; exit 1; }
  fi
  rm -f "$OUT_DIR/$VERIFY"
  echo "verified: $S3_PREFIX/$NAME ($GOT_SHA, production key)"

  if [ "$PRUNE" = "1" ]; then
    # Host-side listing/parse: the MinIO image has no sed/grep, so never run
    # text filters inside it. Keep the current APK, its -latest alias and the
    # manifest; remove older versioned objects of this channel.
    LISTING="$(docker run --rm -e S3_ENDPOINT="$S3_ENDPOINT" -e S3_ACCESS_KEY="$S3_ACCESS_KEY" \
      -e S3_SECRET_KEY="$S3_SECRET_KEY" --entrypoint /bin/sh "$MC_IMAGE" -c \
      'mc alias set up "$S3_ENDPOINT" "$S3_ACCESS_KEY" "$S3_SECRET_KEY" >/dev/null && mc ls --recursive --json "up/'"$S3_BUCKET"'/'"$S3_PREFIX"'"' 2>/dev/null || true)"
    STALE="$(printf '%s\n' "$LISTING" | FAMILY="$FAMILY" KEEP="$NAME" KEEP_JSON="$FAMILY-latest.json" node -e '
      const readline=require("readline");
      const {FAMILY,KEEP,KEEP_JSON}=process.env;
      const out=[];
      const rl=readline.createInterface({input:process.stdin});
      rl.on("line", (line)=>{
        if(!line.trim()) return;
        let key=""; try{ key=JSON.parse(line).key || ""; }catch{ return; }
        const base=key.split("/").pop() || "";
        if(!base.startsWith(FAMILY + "-")) return;
        if(!/\.(apk|aab|json)$/.test(base)) return;
        if(base===KEEP || base===KEEP_JSON || /-latest(\.apk)?$/.test(base)) return;
        out.push(base);
      });
      rl.on("close", ()=>{ if(out.length) process.stdout.write(out.join("\n")); });
    ')"
    if [ -z "$STALE" ]; then
      echo "prune: $S3_PREFIX holds only $NAME + latest"
    else
      echo "prune: removing older $FAMILY artifacts"
      printf '%s\n' "$STALE" | sed 's/^/    - /'
      docker run --rm -e S3_ENDPOINT="$S3_ENDPOINT" -e S3_ACCESS_KEY="$S3_ACCESS_KEY" \
        -e S3_SECRET_KEY="$S3_SECRET_KEY" -e S3_BUCKET="$S3_BUCKET" -e S3_PREFIX="$S3_PREFIX" \
        --entrypoint /bin/sh "$MC_IMAGE" -c \
        'mc alias set up "$S3_ENDPOINT" "$S3_ACCESS_KEY" "$S3_SECRET_KEY" >/dev/null || exit 0
         for k in "$@"; do mc rm --force "up/$S3_BUCKET/$S3_PREFIX/$k" >/dev/null 2>&1 || true; done' \
        sh $STALE || echo "prune: skipped" >&2
    fi
  fi
fi
