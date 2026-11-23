# IDIF backend integration (dai services)

`EXPO_PUBLIC_BACKEND_MODE=live` switches the app from the seeded mock ledger to
the real IDIF backend in [`../dai`](../dai). In mock mode (the default) nothing
changes: demo personas, seed ledger, and simulated latency still work.

## Start the backend

```sh
cd ../dai
./infra.sh start          # postgres + minio
./scripts/dev.sh          # auth :8101 · gateway :8102 · indexer :8103 · feed :8104 · kyc :8107
```

Then, in this repo:

```sh
cp .env.example .env      # set EXPO_PUBLIC_BACKEND_MODE=live
npx expo start --clear
```

On an **Android emulator** the default URLs use `10.0.2.2` (the host loopback).
On a **physical device** set the URLs to the dev machine's LAN IP, e.g.

```sh
EXPO_PUBLIC_AUTH_URL=http://192.168.1.20:8101
EXPO_PUBLIC_GATEWAY_URL=http://192.168.1.20:8102
EXPO_PUBLIC_INDEXER_URL=http://192.168.1.20:8103
EXPO_PUBLIC_FEED_URL=http://192.168.1.20:8104
EXPO_PUBLIC_KYC_URL=http://192.168.1.20:8107
```

## Identity and auth

The backend has **no passwords**. A login proves control of a `did:key` by
signing a challenge, so the app generates an **Ed25519 key** on first use and
stores the 32-byte seed in SecureStore (Keystore / Keychain).

- `services/backend/did.ts` — did:key encoding, challenge signing, canonical
  record digest. Byte-compatible with `../dai/packages/did` and
  `../dai/packages/core/recordSig.ts` (verified against `verifyRecordSig`).
- `services/backend/identity.ts` — seed storage, profile, bearer session.
- `services/backend/http.ts` — `POST /challenge` → sign nonce → `POST /verify`,
  bearer token reuse, one re-login on 401.
- `services/authService.ts` — live sign-in/register/restore use this identity;
  the handle/password fields label the account only. Sign-out drops the session
  token but keeps the key.

> A funded key must be backed up. `requestPasswordReset` deliberately fails in
> live mode because there is no server-side password to reset.

## Reads: projection cache

Every screen already derives from `useIdifState()` (pure projections of
`SignedRecord`s). Live mode mirrors the backend's rebuildable Postgres
projections into that cache (`services/backend/sync.ts`), so lists, dashboards,
proof pages, funding tabs, wallet activity, entitlements and search keep working
without duplicating screens.

Synced sources: `/ip`, `/ip/:id` (licenses/assignment), `/projects` +
`/projects/:id` (worklogs/payouts/applications), `/campaigns` + detail
(milestones/updates/pledges), `/pledges?did=`, `/plans`, `/subscriptions?did=`,
`/payment-requests?did=`, `/kyc?did=`.

## Writes: signed records

Writes are real `social.*` records signed with the device key and anchored via
graph-indexer `POST /events` (`services/backend/records.ts`). The app never
writes serving tables.

| App action | Record |
|---|---|
| Publish / protect idea | `social.ip-register` |
| Create workspace | `social.group-create` + `social.project` |
| Log hours / pay | `social.worklog`, `social.payout` |
| License / transfer IP | `social.ip-license`, `social.ip-transfer` |
| Create campaign / update / milestone / pledge | `social.campaign*`, `social.pledge` |
| Invoice / plan / subscribe | `social.payment-request`, `social.subscription*` |
| Profile / role | `social.profile` |
| KYC attestation | `social.kyc-attestation` |

`services/chainService.ts` routes the existing write flows through this layer;
`services/campaignService.ts` uses the typed client directly. Uploads go through
the content-gateway server-side proxy (`PUT /uploads/put?did&cid&mime&sizeBytes`)
so devices that cannot reach MinIO still work.

## Endpoint map

| Role | Env | Dev default | Used for |
|---|---|---|---|
| auth | `EXPO_PUBLIC_AUTH_URL` | `:8101` | challenge/verify/session |
| gateway | `EXPO_PUBLIC_GATEWAY_URL` | `:8102` | blob upload/read |
| indexer | `EXPO_PUBLIC_INDEXER_URL` | `:8103` | `/events` anchoring |
| feed | `EXPO_PUBLIC_FEED_URL` | `:8104` | all IDIF reads, chain relay |
| kyc | `EXPO_PUBLIC_KYC_URL` | `:8107` | KYC session/status/attestation |

## Run on a USB device (tested)

```sh
export ANDROID_HOME=$HOME/android-sdk
export PATH=$ANDROID_HOME/platform-tools:$PATH
export JAVA_HOME=$HOME/.gradle/jdks/eclipse_adoptium-21-amd64-linux.2   # must contain javac

npx expo prebuild -p android
cd android && ./gradlew assembleDebug && cd ..
adb install -r android/app/build/outputs/apk/debug/app-debug.apk

adb reverse tcp:8081 tcp:8081
for p in 8101 8102 8103 8104 8106 8107; do adb reverse tcp:$p tcp:$p; done

EXPO_PUBLIC_BACKEND_MODE=live \
EXPO_PUBLIC_AUTH_URL=http://127.0.0.1:8101 \
EXPO_PUBLIC_GATEWAY_URL=http://127.0.0.1:8102 \
EXPO_PUBLIC_INDEXER_URL=http://127.0.0.1:8103 \
EXPO_PUBLIC_FEED_URL=http://127.0.0.1:8104 \
EXPO_PUBLIC_KYC_URL=http://127.0.0.1:8107 \
npx expo start --dev-client --localhost
```

`plugins/withAndroidSecurity.js` keeps production HTTPS-only but whitelists
`localhost`, `127.0.0.1`, and `10.0.2.2` for cleartext, which adb reverse needs.

Validated on a physical Android 16 device: onboarding → device-key sign-in →
publish/protect → `social.ip-register` + group/project anchored → Postgres
projection → dashboard, projects list, and certificate reflect the backend.

## Known limits / next steps

- **Settlement** is non-custodial. A pledge stays `pending` until the indexer's
  reconciliation pass verifies the backer's real on-chain `txRef`; the client
  cannot force it. `settlementService.verify` only asks the chain relay whether
  the tx is confirmed.
- **Equity token minting** (`L0 signToken`) is still server/off-repo work.
- **Campaign creation is plan-gated in the UI.** A fresh live identity is
  `FREE`, and `PLAN_PURCHASE_MODE='none'` hides plan purchases, so the create
  screen shows the upgrade gate. Seed/subscribe a plan (or change that flag)
  before demoing campaign creation. Backend campaigns (discovery, detail,
  pledges) already read live.
- **Milestone plans** created with a campaign are not anchored until reached
  (the chain only knows `reached|approved|released|refunded`).
- The **wallet send** flow remains an external-wallet deep link; the backend
  verifies transfers but does not custody funds.
- Personal-feed post sync, file listing, and push notifications are not wired
  yet; those screens still use mock services.
- The in-app key is Ed25519. ML-DSA-87 PQ wallets (`did:key` PQ) remain the
  production wallet format in `../dai`; the auth/indexer accept both.

## Publishing the user guide

`IDIF_DEMO.md` is the source of the user guide; its screenshots live in
`assets/demo/`. The PDF is published in the app's own S3 prefix, in the
phone-sized layout used by the in-app link:

```sh
cd ../dai
npx tsx scripts/docs-pdf.mts --md ../idif-mobile-app/IDIF_DEMO.md \
  --out /tmp/idif.pdf --lang en --mobile
# upload with mc to the public bucket, keeping it cache-revalidating:
#   up/apps/idif/docs/demo/idif.pdf  (Cache-Control: no-cache)
```

`--mobile` renders a 100 × 177.8 mm page (9:16), stacks screenshots at full
width and uses the larger type scale; without the flag the same source renders
the print/desktop layout.
