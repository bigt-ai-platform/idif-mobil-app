#!/usr/bin/env bash
# deploy/tag.sh — build and publish the IDIF web + API images.
#
#   ./deploy/tag.sh                       # production export + images + push
#   ./deploy/tag.sh --region=europa       # region deploy env for EXPO_PUBLIC_*
#   ./deploy/tag.sh --no-push             # build + save deploy/.image/*.tar
#   ./deploy/tag.sh --allow-dirty         # push from an uncommitted tree
#   ./deploy/tag.sh --skip-build          # package the existing web-build/
#   ./deploy/tag.sh --env=preview         # non-production OTA channel
#   ./deploy/tag.sh --no-check            # skip the release audit
#   ./deploy/tag.sh --dry-run             # print the plan
#   ./deploy/tag.sh --commit              # commit the tree, then tag/push
#   ./deploy/tag.sh --allow-stale         # release despite being behind origin/main
#   ./deploy/tag.sh --no-git-push         # create the tag locally, do not push it
#
# This mirrors ../dai/tag.sh: commit/tag v<VERSION> → host export + local image
# build → push :v<VERSION> + :latest to GHCR → push the git tag. Region VMs
# never compile.
#
# Production build inputs come from scripts/live-env.sh, exactly like
# deploy.sh: ../dai/deploy/env/.env.<region> supplies the NEXT_PUBLIC_* URLs,
# and explicit EXPO_PUBLIC_* values win. IDIF/KYC/CRASH_REPORT/L1 default to
# same-origin paths on the region web host (see deploy/region.conf).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SCRIPT_DIR="$ROOT/deploy"
cd "$ROOT"

REGION="${REGION:-europa}"
APP_ENV="${APP_ENV:-production}"
VERSION="${VERSION:-$(node -p "require('./package.json').version" 2>/dev/null || echo 0.0.0)}"
WEB_HOST="${WEB_HOST:-}"
SKIP_BUILD=0
PUSH=1
CHECK_RELEASE=1
DRY=0
COMMIT=0
GIT_PUSH=1
ALLOW_STALE="${ALLOW_STALE:-0}"
GIT_TAG_CREATE="${GIT_TAG_CREATE:-}"

for a in "$@"; do
  case "$a" in
    --region=*) REGION="${a#--region=}" ;;
    --env=*) APP_ENV="${a#--env=}" ;;
    --web-host=*) WEB_HOST="${a#--web-host=}" ;;
    --tag=*|--version=*) VERSION="${a#*=}" ;;
    --image=*) WEB_IMAGE="${a#--image=}" ;;
    --api-image=*) API_IMAGE="${a#--api-image=}" ;;
    --skip-build) SKIP_BUILD=1 ;;
    --no-push|--no-registry) PUSH=0 ;;
    --push) PUSH=1 ;;
    --allow-dirty) ALLOW_DIRTY_RELEASE=1 ;;
    --commit) COMMIT=1 ;;
    --allow-stale) ALLOW_STALE=1 ;;
    --no-git-push) GIT_PUSH=0 ;;
    --no-git-tag) GIT_TAG_CREATE=0 ;;
    --git-tag) GIT_TAG_CREATE=1 ;;
    --no-check) CHECK_RELEASE=0 ;;
    --dry-run) DRY=1 ;;
    -h|--help) sed -n '2,23p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "unknown arg: $a" >&2; exit 1 ;;
  esac
done

if [ -z "$GIT_TAG_CREATE" ]; then GIT_TAG_CREATE="$PUSH"; fi

# Region map supplies the public host and default image names.
# shellcheck source=region.conf
source "$SCRIPT_DIR/region.conf"
WEB_HOST="${WEB_HOST:-${REGION_DOMAIN[$REGION]:-idif.bigt.ai}}"
WEB_IMAGE="${WEB_IMAGE:-${APP_IMAGE:-ghcr.io/bigt-ai-platform/idif-web}}"
API_IMAGE="${API_IMAGE:-ghcr.io/bigt-ai-platform/idif-api}"

# Strip a tag suffix from a registry image: app:v1 -> app.
# A registry port (localhost:5000/app) is part of the name, not a tag.
image_base() {
  local ref="$1"
  if [[ "${ref##*/}" == *:* ]]; then ref="${ref%:*}"; fi
  printf '%s' "${ref%/}"
}
WEB_BASE="$(image_base "$WEB_IMAGE")"
API_BASE="$(image_base "$API_IMAGE")"

VERSION="${VERSION#v}"
[ -n "$VERSION" ] || { echo "version must not be empty" >&2; exit 1; }
VERSION_TAG="v$VERSION"
GIT_TAG="$VERSION_TAG"

RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; NC='\033[0m'
pass() { echo -e "  ${GREEN}PASS${NC} $1"; }
warn() { echo -e "  ${YELLOW}WARN${NC} $1"; }
info() { echo -e "${YELLOW}[INFO]${NC} $1"; }
die()  { echo -e "${RED}[FAIL]${NC} $1" >&2; exit 1; }

[ -f package.json ] || die "run from the idif repo root"
command -v docker >/dev/null 2>&1 || die "docker not found"
git rev-parse --short HEAD >/dev/null || die "not a git repo"

# Same release-tag guard as ../dai/tag.sh: never build a tag that already exists
# locally or on origin.
if [ "$GIT_TAG_CREATE" = 1 ]; then
  if git rev-parse -q --verify "refs/tags/$GIT_TAG" >/dev/null; then
    die "tag $GIT_TAG already exists — bump the version"
  fi
  if git ls-remote --exit-code --tags origin "refs/tags/$GIT_TAG" >/dev/null 2>&1; then
    die "tag $GIT_TAG already exists on origin — bump the version"
  fi
fi

if [ -n "$(git status --porcelain)" ]; then
  if [ "$COMMIT" = 1 ]; then
    info "Committing the working tree for release $VERSION…"
    git add -A && git commit -q -m "release $VERSION" \
      || die "could not commit the working tree"
  elif [ "${ALLOW_DIRTY_RELEASE:-0}" != "1" ]; then
    die "dirty tree — commit it, pass --commit, or pass --allow-dirty"
  else
    warn "building from a dirty tree — the image and tag will not describe the same tree"
  fi
fi

git fetch --quiet origin main 2>/dev/null || true
if git rev-parse -q --verify refs/remotes/origin/main >/dev/null \
   && ! git merge-base --is-ancestor refs/remotes/origin/main HEAD; then
  behind="$(git rev-list --count HEAD..refs/remotes/origin/main 2>/dev/null || echo '?')"
  warn "HEAD is $behind commit(s) behind origin/main"
  [ "$ALLOW_STALE" = 1 ] || die "pull origin/main first, or pass --allow-stale"
fi

SOURCE_COMMIT="$(git rev-parse HEAD)"
SOURCE_DIRTY=0
[ -z "$(git status --porcelain)" ] || SOURCE_DIRTY=1

if [ "$SKIP_BUILD" = 0 ]; then
  # Same-origin paths avoid browser CORS on the L1 chain and keep the API on
  # the public web host. Explicit env values still win.
  export EXPO_PUBLIC_IDIF_URL="${EXPO_PUBLIC_IDIF_URL:-https://$WEB_HOST/api}"
  export EXPO_PUBLIC_KYC_URL="${EXPO_PUBLIC_KYC_URL:-https://$WEB_HOST/api}"
  export EXPO_PUBLIC_APP_URL="${EXPO_PUBLIC_APP_URL:-https://$WEB_HOST}"
  export EXPO_PUBLIC_CONFIG_URL="${EXPO_PUBLIC_CONFIG_URL:-https://$WEB_HOST/config.json}"
  export EXPO_PUBLIC_CRASH_REPORT_URL="${EXPO_PUBLIC_CRASH_REPORT_URL:-https://$WEB_HOST/api/crashes}"
  export EXPO_PUBLIC_L1_ORDER_URL="${EXPO_PUBLIC_L1_ORDER_URL:-https://$WEB_HOST/l1}"

  # shellcheck source=../scripts/live-env.sh
  source "$ROOT/scripts/live-env.sh"
  load_live_env || die "production backend env is incomplete"

  export EXPO_PUBLIC_APP_ENV="$APP_ENV"
  export EXPO_PUBLIC_APP_VERSION="$VERSION"
  unset EXPO_PUBLIC_E2E
  export CI=1 EXPO_NO_TELEMETRY=1

  if [ "$CHECK_RELEASE" = 1 ]; then
    info "Release audit (production values)…"
    node --experimental-strip-types scripts/release-check.ts \
      || die "release audit failed"
    pass "release audit"
  fi
fi

if [ "$DRY" = 1 ]; then
  echo "region:   $REGION"
  echo "web host: $WEB_HOST"
  echo "version:  $VERSION"
  echo "channel:  $APP_ENV"
  echo "images:   $WEB_BASE:$VERSION_TAG, $API_BASE:$VERSION_TAG (and :latest)"
  echo "publish:  $([ "$PUSH" = 1 ] && echo registry-push || echo "save $SCRIPT_DIR/.image/*.tar")"
  echo "build:    $([ "$SKIP_BUILD" = 1 ] && echo "reuse $ROOT/web-build" || echo "expo export --platform web")"
  echo "tag:      $([ "$GIT_TAG_CREATE" = 1 ] && echo "$GIT_TAG$([ "$GIT_PUSH" = 1 ] && echo ' (push)' || echo ' (local only)')" || echo 'none')"
  exit 0
fi

if [ "$GIT_TAG_CREATE" = 1 ]; then
  info "Tagging $GIT_TAG at ${SOURCE_COMMIT:0:12}…"
  git tag -a "$GIT_TAG" -m "idif $VERSION" || die "could not create $GIT_TAG"
fi

if [ "$SKIP_BUILD" = 0 ]; then
  if [ ! -d node_modules ]; then
    info "node_modules missing — running npm ci"
    npm ci --no-audit --no-fund || die "npm ci failed"
  fi
  info "Exporting the IDIF web build (expo export)…"
  node scripts/assetlinks.mjs || die "could not generate assetlinks.json"
  rm -rf web-build
  npx expo export --platform web --output-dir web-build --clear \
    || die "expo export failed"
  [ -f web-build/index.html ] || die "export produced no web-build/index.html"
  pass "web export → web-build"
else
  [ -f web-build/index.html ] || die "--skip-build but web-build/index.html is missing"
  warn "reusing existing web-build/ — its EXPO_PUBLIC_* values are whatever was baked at build time"
fi

info "Building $WEB_BASE:$VERSION_TAG…"
docker build --build-arg BUILD_COMMIT="$SOURCE_COMMIT" \
  -f deploy/Dockerfile.web \
  -t idif-web:latest -t "idif-web:$VERSION_TAG" . \
  || die "web image build failed"
docker tag idif-web:latest "$WEB_BASE:latest"
docker tag idif-web:latest "$WEB_BASE:$VERSION_TAG"

info "Building $API_BASE:$VERSION_TAG…"
docker build --build-arg BUILD_COMMIT="$SOURCE_COMMIT" \
  -f deploy/Dockerfile.backend \
  -t idif-api:latest -t "idif-api:$VERSION_TAG" . \
  || die "api image build failed"
docker tag idif-api:latest "$API_BASE:latest"
docker tag idif-api:latest "$API_BASE:$VERSION_TAG"

mkdir -p "$SCRIPT_DIR/.image"
if [ "$PUSH" = 1 ]; then
  info "Pushing web + api images…"
  docker push "$WEB_BASE:$VERSION_TAG" || die "docker push $WEB_BASE:$VERSION_TAG failed"
  docker push "$WEB_BASE:latest" || die "docker push $WEB_BASE:latest failed"
  docker push "$API_BASE:$VERSION_TAG" || die "docker push $API_BASE:$VERSION_TAG failed"
  docker push "$API_BASE:latest" || die "docker push $API_BASE:latest failed"
  IMAGE_REF="$WEB_BASE:latest"
  API_REF="$API_BASE:latest"
  pass "pushed $IMAGE_REF and $API_REF"
else
  WEB_TAR="$SCRIPT_DIR/.image/idif-web.latest.tar"
  API_TAR="$SCRIPT_DIR/.image/idif-api.latest.tar"
  info "Saving $WEB_TAR and $API_TAR…"
  docker save idif-web:latest -o "$WEB_TAR" || die "web docker save failed"
  docker save idif-api:latest -o "$API_TAR" || die "api docker save failed"
  IMAGE_REF="idif-web:latest"
  API_REF="idif-api:latest"
  pass "saved $WEB_TAR and $API_TAR"
fi

WEB_ID="$(docker image inspect --format '{{.Id}}' idif-web:latest)"
API_ID="$(docker image inspect --format '{{.Id}}' idif-api:latest)"
node -e '
const fs = require("fs");
const [out, commit, version, dirty, web, webRef, api, apiRef, env] = process.argv.slice(1);
fs.writeFileSync(out, JSON.stringify({
  sourceCommit: commit,
  version,
  sourceDirty: dirty === "1",
  appEnv: env,
  builtAt: new Date().toISOString(),
  images: {
    web: { id: web, ref: webRef },
    api: { id: api, ref: apiRef },
  },
}, null, 2) + "\n");
' "$SCRIPT_DIR/.image/release-manifest.json" "$SOURCE_COMMIT" "$VERSION" "$SOURCE_DIRTY" "$WEB_ID" "$IMAGE_REF" "$API_ID" "$API_REF" "$APP_ENV" \
  || die "could not write release manifest"

pass "manifest: deploy/.image/release-manifest.json"

# Prove the local images carry the commit this build was cut from.
[ "$(docker run --rm --entrypoint cat idif-web:latest /BUILD_INFO 2>/dev/null | tr -d '[:space:]')" = "$SOURCE_COMMIT" ] \
  || die "web image BUILD_INFO does not match $SOURCE_COMMIT"
[ "$(docker run --rm --entrypoint cat idif-api:latest /app/BUILD_INFO 2>/dev/null | tr -d '[:space:]')" = "$SOURCE_COMMIT" ] \
  || die "api image BUILD_INFO does not match $SOURCE_COMMIT"
pass "image commit stamps match ${SOURCE_COMMIT:0:12}"

if [ "$PUSH" = 1 ] && [ "$GIT_TAG_CREATE" = 1 ] && [ "$GIT_PUSH" = 1 ]; then
  info "Pushing git tag $GIT_TAG…"
  git push origin "$GIT_TAG" || die "git push origin $GIT_TAG failed"
  pass "pushed $GIT_TAG"
elif [ "$GIT_TAG_CREATE" = 1 ]; then
  warn "git tag $GIT_TAG created locally; not pushed"
fi

if [ "${KEEP_LOCAL_VERSIONS:-0}" != "1" ]; then
  info "Pruning local version tags (keep :latest)…"
  "$SCRIPT_DIR/docker-keep-latest.sh" --keep latest idif-web idif-api \
    || warn "local image cleanup failed (non-fatal)"
fi

if [ "$PUSH" = 1 ]; then
  info "Next: ./deploy/region.sh deploy $REGION"
else
  info "Next: APP_IMAGE= API_IMAGE= ./deploy/region.sh deploy $REGION"
fi
