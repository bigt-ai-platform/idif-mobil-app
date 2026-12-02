# Android release, signing and in-app upgrades

## Release scope

This train targets **both Android distribution channels**:

- **Google Play** — signed AAB, no self-updater and no
  `REQUEST_INSTALL_PACKAGES` (`EXPO_PUBLIC_DISTRIBUTION=play`, the default).
- **S3 APK** — signed APK with the in-app updater and OTA manifest
  (`EXPO_PUBLIC_DISTRIBUTION=apk`, written by `deploy.apk.sh`).

iOS stays configured through Continuous Native Generation, but iOS signing,
store submission and device testing are **out of scope for this release**.
Crash reporting uses the self-hosted `idif-backend` collector described below,
so no third-party crash vendor or DSN is required.

## Keys

One production signing key, kept **outside the repo**:

```
~/keys/app/idif-release.keystore     # RSA 2048, alias "idif", 10 000 days
~/keys/app/passwords.env             # IDIF_STORE_PASS / IDIF_KEY_PASS / IDIF_KEY_ALIAS
```

`keystore.properties` (gitignored) points at it:

```properties
storeFile=/home/<you>/keys/app/idif-release.keystore
storePassword=…
keyAlias=idif
keyPassword=…
```

`signing.sha256` **is committed** and pins the single allowed certificate:

```
c99068ad61b13d96fc0445b235004b0a4c2b8654a79f2cd6fc61072618345469
```

Never generate a second production key. A different certificate makes Android
reject the next upgrade with `INSTALL_FAILED_UPDATE_INCOMPATIBLE`, which needs a
data-wiping uninstall. Back the keystore up; `out/` is disposable.

```sh
node scripts/signing.mjs keystore              # keystore matches signing.sha256
node scripts/signing.mjs artifact out/app.apk  # built APK matches
```

The check runs inside `deploy.apk.sh` before any upload.

## Build and publish

```sh
export EXPO_PUBLIC_BACKEND_MODE=live
export EXPO_PUBLIC_AUTH_URL=https://auth.<host>
export EXPO_PUBLIC_GATEWAY_URL=https://gateway.<host>
export EXPO_PUBLIC_INDEXER_URL=https://indexer.<host>
export EXPO_PUBLIC_FEED_URL=https://feed.<host>
export EXPO_PUBLIC_IDIF_URL=https://idif.<host>
export EXPO_PUBLIC_KYC_URL=https://kyc.<host>
export EXPO_PUBLIC_DAI_URL=https://dai.<host>
export EXPO_PUBLIC_L1_ORDER_URL=https://l1.<host>/l1   # publicly trusted TLS host
export EXPO_PUBLIC_CRASH_REPORT_URL=https://idif.<host>/crashes  # idif-backend collector
export EXPO_PUBLIC_CONFIG_URL=https://idif.<host>/config.json   # minimum-version gate

./deploy.apk.sh --no-upload        # build + sign + verify + manifest in ./out
./deploy.apk.sh                    # + upload to s3://apps/idif/apk
./deploy.apk.sh --aab              # Play App Bundle (no self-updater)
```

> **L1 order chain:** the historical default `https://92.5.34.128` serves a
> Caddy local-CA certificate that Android does not trust. Production builds
> therefore require `EXPO_PUBLIC_L1_ORDER_URL` with a publicly trusted host;
> `scripts/release-check.ts` and `deploy.apk.sh` refuse to build without it.
> `defaultL1OrderUrl()` keeps the raw IP only for local development.

Options: `--env=preview|production`, `--aab`, `--arch=arm64-v8a`, `--skip-build`,
`--no-latest`, `--no-prune`, `--no-upload`, `--region=asia`.

- Version: highest `vX.Y.Z` git tag, else `package.json` (currently 1.0.9 /
  versionCode 1000009); override with
  `APP_VERSION` / `APP_VERSION_CODE`. `app.config.js` injects both into the
  Android manifest. The default code is semver → `major*1e6+minor*1e3+patch`.
- Output: `out/idif-<env>-release-<version>[-<abi>].apk`, a `-latest` alias,
  and `idif-<env>-release-latest.json` (the OTA manifest).
- S3 credentials are resolved in this order (values are never printed):
  1. `S3_ACCESS_KEY` / `S3_SECRET_KEY` in the environment
  2. `deploy/env/.env.<region>` in this repo
  3. `../dai/deploy/env/.env.<region>` (shared app S3 user)
  4. `../pm/minio/.env.<region>` or `../pm/minio/.env` (MinIO root fallback)
  `--dry-run` shows which source was found without uploading.
  `--no-upload` keeps everything local.
- Publish gates (same as the wallet train):
  - keystore and built artifact must match `signing.sha256`;
  - the APK must declare `com.idif.app` (`scripts/appid.mjs`);
  - the live manifest's `versionCode` must be strictly lower than the new one;
  - after upload the object is re-downloaded and its sha256, signer and package
    are checked again before pruning.
- Release builds in mock mode are refused; set `ALLOW_MOCK_RELEASE=1` only for
  demo builds. Only the exact value `EXPO_PUBLIC_BACKEND_MODE=live` is accepted
  by `app.config.js`, `deploy.apk.sh` and `scripts/release-check.ts`;
  `backend`/`real` now count as mock. Run the audit with the same environment
  as the build:
  ```sh
  EXPO_PUBLIC_BACKEND_MODE=live npm run check:release
  ```
  The audit also requires `EXPO_PUBLIC_DAI_URL`,
  `EXPO_PUBLIC_L1_ORDER_URL` and `EXPO_PUBLIC_CRASH_REPORT_URL`, checks all 12
  language files, and verifies that the developer section and dev routes are
  gated.
  An EAS build with `EAS_BUILD_PROFILE=production` also fails in
  `app.config.js` when the mode is not live and drops the loopback
  `domain-config` from `network_security_config.xml`.
  `deploy.apk.sh` and the EAS post-install hook clear Metro's transform cache
  before bundling: the cache is keyed by source files, not `EXPO_PUBLIC_*`
  values, so a mock -> live build could otherwise embed the previous
  environment when `CI=1` disables Expo's automatic cache reset.
- CI (`.github/workflows/ci.yml`) runs typecheck, lint, unit tests, the
  hard-coded-string check and positive/negative release audits on every PR.
  EAS production builds run the same audit after install
  (`eas-build-post-install` in `package.json`), so a missing EAS secret fails
  the build instead of shipping a broken bundle.
- The release APK embeds the JS bundle — no Metro server is needed.
- Android app links for `/join`, `/c` and `/verify` require
  `https://<host>/.well-known/assetlinks.json` with `com.idif.app` and the
  certificate pinned in `signing.sha256`. The file is committed under
  `public/.well-known/assetlinks.json`; production builds run
  `node scripts/assetlinks.mjs` first, so setting
  `PLAY_APP_SIGNING_SHA256` (Play Console → App integrity → app signing key
  SHA-256, comma-separated for rotations) keeps Play App Signing installs
  verified. Without that value, only builds signed with the local release key
  verify. Production builds set `EXPO_PUBLIC_APP_URL` to the host that actually
  serves the file (the deploy scripts default to `idif.bigt.ai`). The app still
  accepts `idif.app` links, but that host must be deployed with the same file
  before verification can succeed.
- The EAS `production` profile pins the real dai service endpoints separately
  from the IDIF backend: `https://api.eu.bigt.ai/{auth,gateway,indexer,feed,dai}`
  plus `https://idif.bigt.ai/api` for IDIF/KYC and `/api/crashes`. Pointing the
  dai roles at the IDIF backend makes `/challenge`, `/verify` and `/uploads/put`
  return 404. `public/config.json` is exported with the web build and serves the
  minimum-version gate from `EXPO_PUBLIC_CONFIG_URL`; bump `latestVersion` when
  the release version changes.

## Full release (web + APK)

`./deployall.sh` is the one-command release train:

```sh
./deployall.sh                 # next patch tag → web+API images/tag → signed APK
./deployall.sh --commit        # commit the working tree first
./deployall.sh --tag=1.0.9     # explicit version
./deployall.sh --web-only      # web release only
./deployall.sh --apk-only      # APK only
./deployall.sh --dry-run       # print the web plan; no build/upload
```

It creates the same `v<version>` tag used by both steps, pushes the web/API
images and git tag, deploys europa, then builds and uploads the Android APK with
`APP_VERSION` set to that tag. `EXPO_PUBLIC_IDIF_URL` and
`EXPO_PUBLIC_L1_ORDER_URL` default to `https://idif.bigt.ai/api` and
`https://idif.bigt.ai/l1` for the APK.

## Web deployment (wallet-style)

The app is a normal Expo Router/React Native Web app: the same screens, wallet
signing and API calls build to a static web bundle. The maintained Playwright
suite already runs that bundle in Chromium (`npm run e2e`), so no rewrite is
needed. `deploy/` mirrors the `../wallet` web release train: build on the host,
package an nginx image and an `idif-backend` image, then deploy both to a region
VM behind Caddy.

```sh
# Commit, tag v<version>, build locally, push images + git tag, deploy europa.
./deploy/web.sh --commit --tag=1.0.5

# The same images are pushed to:
#   ghcr.io/bigt-ai-platform/idif-web:v<version> + :latest
#   ghcr.io/bigt-ai-platform/idif-api:v<version> + :latest
# and the annotated git tag v<version> is pushed to origin.

# Build locally without a registry, then deploy the saved image tars.
./deploy/web.sh --no-push

# Push from an uncommitted tree (local/demo release).
./deploy/web.sh --allow-dirty

# Create the tag but keep it local.
./deploy/web.sh --no-git-push

# Split the steps if needed.
./deploy/tag.sh --region=europa --no-push
APP_IMAGE= API_IMAGE= ./deploy/region.sh deploy europa

./deploy/region.sh status europa
./deploy/region.sh health europa
./deploy/region.sh logs europa
```

Build inputs come from the same loader as the APK (`scripts/live-env.sh`):
`../dai/deploy/env/.env.<region>` fills the auth/gateway/indexer/feed/dai URLs
and explicit environment values win. The web build defaults the IDIF, KYC,
crash and L1 URLs to same-origin paths on the region host:

```text
https://idif.bigt.ai/api          -> idif-backend :8110
https://idif.bigt.ai/api/crashes  -> idif-backend crash collector
https://idif.bigt.ai/l1           -> existing L1 order server :8086
```

`deploy/tag.sh` runs `expo export --platform web` with
`EXPO_PUBLIC_APP_ENV=production` and the Android release audit, so production
builds still require the live backend URLs to be complete.

- `deploy/region.conf` holds the region VMs, SSH users/keys, hostnames and host
  ports (web `8085`, API `8110`, L1 proxy `8086`). Point DNS at the matching VM
  before deploying; the apex `idif.bigt.ai` is served by `APEX_REGION`
  (europa by default). `./deploy/dns.sh` creates the explicit Cloudflare A
  records for `idif.bigt.ai`, `www.idif.bigt.ai` and `eu.idif.bigt.ai` from the
  home `~/.cloudflared/token.sh` credentials; `--all-regions` also sets the
  asia/usa records.
- `deploy/compose.prod.yml` runs the nginx web container on
  `127.0.0.1:8085` and `idif-backend` on the host network at `:8110`. Caddy on
  the host terminates TLS and routes `/api/*`, `/l1/*` and the SPA. Nothing is
  compiled on the VM.
- `idif-backend` needs `/srv/idif/.env` on the VM; see
  `deploy/backend.env.example`. It must contain `POSTGRES_URL`, `AUTH_SECRET`,
  `IDIF_CONFIRM_TOKEN`, `IDIF_CONFIRM_SERVICE=1` and `CORS_ORIGIN`. On startup it
  creates the `idif` schema and applies each `idif-backend/migrations/*.sql` file
  once, recording it in `idif.idif_schema_migrations`. The app/API images do not
  include a database; use the region PostgreSQL (currently `dai-europa-pg`) or a
  dedicated `idif` database.
- Record confirmation is a separate step: `POST /events` accepts a signed
  record as `pending`, and the in-process confirmation service re-validates the
  stored author signature (and, with `IDIF_CONFIRM_REQUIRE_CHAIN=1`, waits for
  L1 finality) before writing it into the `projects` / `ip_assets` projections.
  `IDIF_AUTO_CONFIRM=1` is a dev-only shortcut rejected by
  `npm run check:prod`; production requires `IDIF_CONFIRM_SERVICE=1`. A record
  whose publish "succeeded" but never appears in the app is pending, not lost.
  Automatic pledge/payout settlement requires
  `IDIF_PAYMENT_VERIFIER_URL`; without it the operator endpoints are the only
  settlement path. Operators can still confirm a row explicitly with the
  confirmation token:

  ```sh
  curl -fsS -X POST -H "x-idif-confirm-token: $IDIF_CONFIRM_TOKEN" \
    "https://idif.bigt.ai/api/events/<txid>/confirm"
  ```
- `deploy/region.sh deploy` runs the backend production check inside the API
  image before `docker compose up`; a missing/weak secret or auto-confirm aborts
  the deploy.
- Content reports are sent to `POST /reports` (authenticated) and listed for
  operators at `GET /reports` with `x-idif-confirm-token`. Account deletion
  calls `POST /account/delete`, which removes the DID's serving projections and
  push tokens and returns a persisted `DEL-…` reference for support.
- `deploy/.image/release-manifest.json` pins both image IDs. `region.sh`
  refuses a stale tar or a tag that resolves to different bytes.
- Set `CORS_ORIGIN` to every web origin, e.g.
  `https://idif.bigt.ai,https://www.idif.bigt.ai`. The dai service URLs are
  absolute; the IDIF/L1 calls are same-origin behind the Caddy vhost.
- Native-only features degrade on web: biometrics/device auth, push
  notifications, APK self-update and secure-store protection are unavailable
  or fall back to browser storage. The wallet still works for read/sign flows,
  but the web build stores its local wallet key in AsyncStorage rather than the
  OS keystore, so treat it as a lower-security client.

## In-app upgrade

`lib/ota.ts` + `services/updaterService.ts` implement the wallet/dai contract:

1. Fetch `https://s3.bigt.ai/apps/idif/apk/idif-<channel>-release-latest.json`
   (override with `EXPO_PUBLIC_OTA_BASE`; channel comes from
   `EXPO_PUBLIC_APP_ENV`, baked by `deploy.apk.sh`).
2. Ignore manifests for another package; compare `versionCode` with
   `expo-application`'s installed build.
3. Download the APK to the cache, verify its MD5 from the manifest, then hand a
   `content://` URI to the Android package installer
   (`android.intent.action.VIEW` + `application/vnd.android.package-archive`).
4. Android verifies the APK signature itself — a build signed with the wrong key
   cannot be installed over the existing app.

UI: **Profile → Settings → App updates** shows the installed version and a
manual “Check for updates”. Release builds also check silently five seconds
after the first authenticated paint and prompt only when a newer version exists.

The updater is **only** part of the S3 APK channel. `deploy.apk.sh` sets
`EXPO_PUBLIC_DISTRIBUTION=apk`, which keeps
`android.permission.REQUEST_INSTALL_PACKAGES` and the update UI. Play builds
(`./deploy.apk.sh --aab`, `eas.json` production) set
`EXPO_PUBLIC_DISTRIBUTION=play`: the permission is removed/blocked in
`app.config.js`, the update UI is hidden and `downloadAndInstall` refuses to
run. This avoids Google Play's policy against apps that install APKs from
outside the store. Android 8+ still requires the user to allow “Install unknown
apps” for APK builds.

Dev builds never auto-prompt (`__DEV__`); force it with
`EXPO_PUBLIC_UPDATE_CHECK=1`.

## Crash reporting

The collector is the IDIF backend itself: `POST /crashes` in `idif-backend`
validates the mobile payload and stores it in `idif.crash_reports`; operators
read recent reports with `GET /crashes` and the shared
`X-IDIF-Confirm-Token`. No third-party crash vendor or DSN is required.

Crashes are written to AsyncStorage (last 20) and queued for the collector.
The reporter covers React render errors (`ErrorBoundary`), React Native's
global fatal handler and production Hermes unhandled promise rejections.
Reports include message, stack, component stack, app version/build, platform
and channel — no user identifiers.

`EXPO_PUBLIC_CRASH_REPORT_URL` is **required for production live builds**:
`scripts/release-check.ts` fails the audit when it is unset or not HTTPS, so
set it as an EAS secret (and in the local deploy environment) before a Play/AAB
or S3 APK release. The value is the deployed IDIF backend URL plus `/crashes`:
`deploy.sh` falls back to `${EXPO_PUBLIC_IDIF_URL}/crashes` when the deploy env
does not set `NEXT_PUBLIC_CRASH_REPORT_URL`. Mock/demo and local builds stay
silent. On a fatal error the report is persisted with a bounded wait before
React Native's terminating handler runs; it is delivered on the next launch.
Development builds leave React Native's own rejection tracker in place so
LogBox warnings keep working.

The collector contract lives in `idif-backend/src/crash.ts` and is covered by
`idif-backend/src/crash.test.ts`; the mobile payload is defined in
`services/crashReporter.ts`.

## Docs download

`../dai/apps/web/src/app/docs` renders an “IDIF app” download card pointing at
`https://s3.bigt.ai/apps/idif/apk/idif-production-release-latest.apk`
(`WEB_IDIF_APK_URL` overrides it). That URL is the no-suffix `-latest` alias
written by this script, so every channel deploy updates the docs link in place.
The page is served at `https://eu.bigt.ai/docs` after the dai web front is
deployed.

## User guide PDF

`IDIF_DEMO.md` is the source; regenerate the phone-sized PDF with the dai
renderer:

```sh
cd ../dai
npx tsx scripts/docs-pdf.mts --md ../idif-mobile-app/IDIF_DEMO.md \
  --out /tmp/idif.pdf --lang en --mobile
cp /tmp/idif.pdf ../idif-mobile-app/out/idif-demo-guide.pdf
```

`./deploy.sh` publishes that PDF to
`https://s3.bigt.ai/apps/idif/docs/guide/idif.pdf` (Cache-Control: no-cache) and
then runs `./deploy.apk.sh`. Useful flags:

```sh
./deploy.sh --pdf-only          # upload the guide only
./deploy.sh --apk-only          # APK only (delegates to deploy.apk.sh)
./deploy.sh --demo              # mock/demo APK (ALLOW_MOCK_RELEASE=1)
./deploy.sh --dry-run           # show both targets without uploading
```

By default the APK is a **live** release: the wrapper loads the public
`NEXT_PUBLIC_*` endpoints from `../dai/deploy/env/.env.<region>` and exports
them as `EXPO_PUBLIC_*`, then sets `EXPO_PUBLIC_BACKEND_MODE=live`. Use
`--demo` for the seeded mock ledger.

## Version policy

- Bump `package.json` version or tag `vX.Y.Z` before a release.
- `app.json` version and `versionCode` are the source of truth: EAS is
  configured with `appVersionSource: "local"` and no `autoIncrement`, so the
  audited `versionCode` is the one that ships. Keep the tag, `app.json` and
  `package.json` in lockstep (`v1.0.9` / `1.0.9` / `1000009`).
- `versionCode` must strictly increase; `APP_VERSION_CODE` can override it for
  the S3 APK build.
- Keep one generation per channel in `idif/apk` (the script prunes older
  versioned files after a verified upload; `--no-prune` keeps them).
