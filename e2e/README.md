# IDIF end-to-end tests

The maintained E2E suite is **Playwright against the exported web app**. It
runs the real React Native/Expo Router code in Chromium (Pixel 7 viewport) and
covers onboarding, registration, wallet creation, publishing, profile editing,
dai tasks, people profiles, notifications and applications.

```
e2e/
  e2etest.sh                 # build + serve + run Playwright (mock/live)
  infra.sh                   # start/stop postgres/minio, L1-SOCIAL (../blockchain), dai
  serve-web.mjs              # static SPA server (index.html fallback)
  playwright.config.ts
  playwright/
    global-setup.ts          # registers an account + wallet once
    helpers.ts
    tests/                   # specs
  fixtures/proof.txt
  Dockerfile                 # web build + nginx
  docker-compose.yml         # app + Playwright container
  Dockerfile.android         # APK builder image
  docker-build-apk.sh        # build APK in Docker
  android-export-adb.sh      # verify the account export on a device
```

## Quick start (mock backend, no services)

```sh
npm install
npx playwright install chromium
npm run e2e
```

The runner exports a static web build into `e2e/web-build`, serves it with SPA
fallback, creates a test account/wallet in `e2e/.auth/user.json`, then runs the
suite.

Useful flags:

```sh
npm run e2e -- --headed          # watch the browser
npm run e2e -- --skip-build      # reuse e2e/web-build
npm run e2e -- 02-publish        # filter by title
```

## Live backend (l1-social + l1-order + dai + idif-backend)

```sh
npm run e2e:live
```

This runs `e2e/infra.sh up`, which starts:

- postgres + MinIO (`../dai/deploy/compose-base.yml`)
- **L1-SOCIAL** (`:10091`) built from `../blockchain/l1-social-server`; the
  local genesis funds a staked validator plus a separate relay key, and the
  validator is activated before the tests run
- `../dai/scripts/dev.sh` — auth `:8101`, gateway `:8102`, indexer `:8103`,
  feed `:8104`, **dai** `:8106`
- `idif-backend` — **IDIF :8110** (records, projections, KYC) with the
  L1-SOCIAL relay enabled (`IDIF_CHAIN_ANCHOR=1`)

The relay anchors accepted records asynchronously (private payloads as
commitments, anonymous pledges skipped) and tracks L1 finality. The
`21-chain-anchor` spec polls `GET /chain/status` until `pending`, `submitted`
and `errors` are zero and `confirmed` is non-zero.

Test data is isolated in dedicated databases: `social_e2e` for the chain and
`idif_e2e` for the IDIF backend (the manual-confirmation backend on another
port uses `idif_e2e_<port>`). `infra.sh` never drops `payment`, `dai` or a developer's `idif` data. Reset
targets are allowlisted to `social_e2e`/`idif_e2e` names, and the runner stops
only the backend process it owns rather than killing the port. It resets the
disposable chain and E2E IDIF database by default (`L1_SOCIAL_RESET=1`,
`IDIF_RESET=1`) so genesis and L1 finality are deterministic; set either to `0`
to keep it. Rebuild the chain jar with
`L1_SOCIAL_REBUILD=1` when `../blockchain` sources change.

The runner builds the web app with `EXPO_PUBLIC_BACKEND_MODE=live` and the
local `EXPO_PUBLIC_*` URLs, so publishing, profiles, tasks, applications and
KYC exercise the real stack.

> **No dai restore required.** IDIF-specific record types and routes live in
> `idif-backend/` (own `idif` Postgres schema). `dai` main without the removed
> IDIF code is supported; `/ip` on dai returning 404 is expected.

### dai-only minimum

If you only need the **dai** feature set (tasks, profiles, people,
notifications, feed reads), skip the chain and the Bluesky ingester:

```sh
npm run e2e:dai
```

That starts just postgres + MinIO + the TypeScript services
(auth/gateway/indexer/feed/dai) plus `idif-backend` with `BSKYFEED=0`. It is
much faster and does not need Docker for L1-SOCIAL. Applications, profiles,
tasks and KYC run;
publishing (and anything that anchors through the chain) is skipped.

You can also manage it directly:

```sh
./e2e/infra.sh up --minimal
./e2e/infra.sh status --minimal
```

Stop the backend with:

```sh
./e2e/infra.sh down
./e2e/infra.sh status
```

## Native Android flow (Maestro)

The web suite cannot exercise Android's system file picker. The native
regression flow uploads `e2e/fixtures/proof.pdf` through DocumentsUI, checks
that a Huawei-style document id (`msf:…`) is normalized instead of rejected,
and verifies that **New Project** clears the persisted draft.

```sh
./e2e/maestro.sh e2e/maestro/publish_pdf.yaml
```

`e2e/maestro.sh` pushes the fixture to `/sdcard/Download/idif-e2e-proof.pdf`
before running. The flow starts with `native_setup.yaml`, so the device must be
able to complete the registration form with Maestro's `inputText`.

## Specs

| Spec | Coverage |
|---|---|
| `01-dashboard` | launch, tabs, notifications |
| `02-publish` | file hash → upload → `social.ip-register` → success |
| `03-profile` | profile record, people search/profile |
| `04-tasks` | dai board task create |
| `05-applications` | apply to a project owned by another DID |
| `06-wallet` | wallet file state and balance |
| `07-live-backend` | auth/gateway/indexer/feed/dai + idif-backend and IDIF routes |
| `08-kyc` | provider session → attestation → chain anchor (idif-backend) |
| `09-worklog` | project selector + worklog anchor (mock; live needs a project) |
| `10-publish-retry` | failed anchor → retry → exactly one backend registration |
| `11-kyc-tiers` | accredited attestation + rejected provider session |
| `12-licensing-transfer` | grant license, transfer IP, verify projections |
| `13-campaigns-billing` | campaign/pledge/plan/invoice projections, support screen |
| `14-campaign-create` | demo plan → wizard → risk acknowledgement → campaign anchor |
| `15-payment-request` | create invoice → payer projection |
| `16-pledge` | support screen → payment handoff → pending pledge → trusted settlement |
| `17-billing-checkout` | plan summary → settlement handoff → active subscription |
| `18-push-register` | device token registration/upsert (backend API) |
| `19-pending-confirmation` | checkout and licensing stay pending until their transaction is confirmed |
| `20-messages` | signed project group chat |
| `21-chain-anchor` | accepted records drain, finalize and confirm on L1-SOCIAL with zero relay errors |
| `22-account-export` | data export downloads a user-scoped JSON file with counts and no secrets |

`07`, `08`, `10`, `11`, `12`, `13`, `14`, `15`, `16`, `17`, `18`, `21` are
live-only; `09` is mock-only; `19` requires the manual-confirmation
configuration below.

Current results:

```text
npm run e2e:live    → 24 passed, 3 skipped
manual confirmation →  2 passed
```

E2E-only hooks (active only when `EXPO_PUBLIC_E2E=1`): the billing screen can
anchor a demo Freelancer subscription, `E2E-*` transaction references pass
settlement verification, and the pledge risk sheet is bypassed. Live E2E also
sets `EXPO_PUBLIC_PLAN_PURCHASE_MODE=external-us` so the checkout route is
visible, while `e2e/infra.sh` enables `IDIF_AUTO_CONFIRM=1`,
`KYC_DEV_COMPLETE=1` and `BILLING_DEV_VERIFY=1` on the IDIF backend. Production
builds leave all of these unset; real wallet transfers remain outside the
automated suite.

Push registration is wired through `hooks/usePushRegistration.ts` and
`POST /push/register`; delivery uses `POST /push/send` and the Expo Push
Service. Obtaining a real token still requires a native build with FCM/APNs
credentials (web and Expo Go are no-ops).

## Manual confirmation

To exercise the checkout and licensing screens with **auto-confirm off**, run
the manual-confirmation spec against a separate local backend port:

```sh
IDIF_PORT=18110 EXPO_PUBLIC_IDIF_URL=http://127.0.0.1:18110 \
  IDIF_AUTO_CONFIRM=0 E2E_SEED_PROJECT=0 npm run e2e:live -- 19-pending-confirmation
```

## Docker (CI-style)

```sh
docker compose -f e2e/docker-compose.yml up --build
```

This builds the mock web app behind nginx and runs Playwright in the official
container. The HTML report lands in `e2e/playwright-report/`.

## Android APK in Docker

```sh
./e2e/docker-build-apk.sh
BUILD_TYPE=release ABI_SPLIT=arm64-v8a ./e2e/docker-build-apk.sh
```

Output: `e2e/out/idif-<debug|release>[-abi].apk`.

## Native E2E (Maestro, adb)

Native flows need a **mock/E2E build** so seeded projects, campaigns and the
E2E billing hook are available. Build and install it on an attached device:

```sh
ANDROID_HOME="$HOME/android-sdk" ANDROID_SDK_ROOT="$HOME/android-sdk" \
EXPO_PUBLIC_BACKEND_MODE=mock EXPO_PUBLIC_E2E=1 \
./android/gradlew -p android assembleRelease

adb install -r android/app/build/outputs/apk/release/app-release.apk
adb devices
```

Then run the whole suite, including a real airplane-mode/reconnect check
(each journey starts with `native_setup.yaml`, which registers a device wallet
key in English):

```sh
./e2e/android-native.sh
```

Or run only the Maestro journeys:

```sh
./e2e/maestro.sh e2e/maestro
./e2e/maestro.sh e2e/maestro/smoke.yaml
```

`EXPO_PUBLIC_E2E=1` also unlocks the wallet after registration and skips the
device credential gate (`services/deviceAuth.ts`) so signing and export
journeys do not need an OS biometric prompt. Do not ship that flag in
production builds; `app.config.js` and `scripts/release-check.ts` reject it.

### Android account export (adb)

The export screen has its own Maestro navigation flow and an adb verifier that
taps the real button, dismisses the OS share chooser and validates the written
JSON:

```sh
./e2e/maestro.sh e2e/maestro/export_account_data.yaml
./e2e/android-export-adb.sh --setup   # optional fresh native_setup first
RUNS=2 ./e2e/android-export-adb.sh    # prove repeated exports stay valid
```

`android-export-adb.sh` opens `idif:///account/export` directly, asserts the
`account-export-counts`/`account-export-btn` accessibility ids from a
`uiautomator dump`, taps the button, confirms the share chooser, then:

- **debug + Metro APK:** reads `cache/idif-export-*.json` through `run-as`,
  validates schema/version/counts/DID, rejects secret keys and dev settings,
  and reports `[OK]`.
- **release APK (not debuggable):** verifies the screen, the tap and the share
  sheet, then prints `[SKIP]` for the file contents.

Build a self-contained release APK with:

```sh
BUILD_TYPE=release ./e2e/docker-build-apk.sh
```

The debug output still needs a running Metro server. The Docker builder forwards
every exported `EXPO_PUBLIC_*` variable, so pass
`EXPO_PUBLIC_BACKEND_MODE=mock EXPO_PUBLIC_E2E=1` in the environment. APKs must
come from EAS or the Docker/Gradle path, never from a hand-edited `android/`
directory.

Native coverage note: `publish_idea`, `grant_license` and `apply_and_log_hours`
verify that their current screens and seeded records open. They are navigation
smokes, not full create/license/worklog mutations; use the web live suite or a
manual release check for those operations.

`e2e/maestro/smoke.yaml` is a fresh-install onboarding smoke. The existing
flows under `.maestro/` and `e2e/maestro/` predate some screen changes; update
selectors before relying on them. Maestro is not run in CI here because no
emulator is available.

## Notes

- The suite assumes a fresh account per run; `global-setup.ts` creates the
  account and wallet once and saves `storageState`.
- Wallet signing is unlocked per test through the real `/wallet-locked` UI.
- `e2e/maestro/` and `.maestro/` are older Maestro flows and are not run by
  this runner; their labels predate the current screens. The Playwright suite
  is the source of truth.
