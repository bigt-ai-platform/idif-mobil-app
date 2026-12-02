# IDIF backend integration

`EXPO_PUBLIC_BACKEND_MODE=live` switches the app from the seeded mock ledger to
the real IDIF backend (`idif-backend/`) plus the shared social services in
[`../dai`](../dai). In mock mode (the default) nothing changes: demo personas,
seed ledger, and simulated latency still work.

## Start the backend

The E2E runner starts everything (postgres, MinIO, L1-SOCIAL, dai services and
`idif-backend`):

```sh
./e2e/infra.sh up
```

L1-SOCIAL is **built from `../blockchain/l1-social-server`** (the same
Dockerfile the chain deploy uses), not the stale registry `:latest` image.
`infra.sh` creates a fresh SOCIAL genesis with the validator and relay keys in
`BIGT_AI_GENESIS_L1_BOOTSTRAP_PUB`, stakes the validator, and uses dedicated
`social_e2e` / `idif_e2e` databases. It resets only the E2E IDIF database
(`IDIF_RESET=1`) so chain anchoring starts from an empty queue; it never drops
`payment`, `dai` or a developer's IDIF data. Set `IDIF_RESET=0` to keep the E2E
IDIF data between runs.

Or manually:

```sh
./e2e/infra.sh up                                   # postgres + minio + L1-SOCIAL + dai + idif
# or, without the E2E wrapper:
cd ../dai && ./scripts/dev.sh                       # auth :8101 · gateway :8102 · indexer :8103 · feed :8104 · dai :8106

cd ../idif-mobile-app/idif-backend
npm install
IDIF_CHAIN_ANCHOR=1 BIGT_AI_L1_URL=http://127.0.0.1:10091 \
  IDIF_ANCHOR_KEY_HEX=<funded relay key> npm start  # idif :8110
```

### Chain anchoring

`IDIF_CHAIN_ANCHOR=1` submits accepted `social.*` records as Bigt-ai
`SocialRecord` transactions through a funded service key. Anchoring is
**asynchronous**: the API commits the record first, a worker submits it
sequentially, and failures are stored per row and retried. The app never loses
a write because L1-SOCIAL is slow or offline.

| Variable | Purpose |
| --- | --- |
| `IDIF_CHAIN_ANCHOR=1` | enable the relay |
| `BIGT_AI_L1_URL` | L1-SOCIAL API (default `http://localhost:10091`) |
| `IDIF_CHAIN_PARAMS` | `test` locally, `main` for the Mainnet SOCIAL deploy |
| `IDIF_ANCHOR_KEY_HEX` (or `ANCHOR_KEY_HEX`) | funded PQ private key that pays the fee |
| `IDIF_CONFIRM_TOKEN` | authorizes trusted `GET /chain/status` monitoring |

The relay is privacy-aware: public records are anchored in full, private
projects/licenses/worklogs/payouts/pledges/invoices/subscriptions/plans/KYC
attestations become `social.anchor` commitment envelopes, and anonymous
pledges are skipped. Submission is not finality: a second pass polls
`getTransactionStatus` and only sets `chain_confirmed_at` on `CONFIRMED`.

Only confirmed (authorized/projected) records are published. With auto-confirm
off, `IDIF_CONFIRM_SERVICE=1` re-validates the stored author signature and
projects the record; invalid rows stay `awaitingConfirmation` with an error.
`GET /chain/status` returns `pending`, `awaitingConfirmation`, `submitted`,
`confirmed`, `skipped`, `errors` and the last error. Run one relay process per
funding key: concurrent relays can select the same UTXO.

> **No dai restore required.** IDIF-specific record types, projections and
> routes live in `idif-backend/` (its own `idif` Postgres schema). `dai` main
> without the removed IDIF code is supported; `/ip` on dai returning 404 is
> expected.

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
EXPO_PUBLIC_IDIF_URL=http://192.168.1.20:8110
EXPO_PUBLIC_KYC_URL=http://192.168.1.20:8110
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

Every screen derives from `useIdifState()` (pure projections of
`SignedRecord`s). Live mode mirrors the backend's rebuildable Postgres
projections into that cache (`services/backend/sync.ts`), so lists, dashboards,
proof pages, funding tabs, wallet activity, entitlements and search keep working
without duplicating screens.

- **IDIF reads** (`/ip`, `/projects`, `/campaigns`, `/plans`, `/pledges`,
  `/subscriptions`, `/payment-requests`, `/kyc`) come from `idif-backend`.
- **Social reads** (`/profiles`, `/users/search`, `/feeds/*`, `/notifications`,
  `/board`) stay on dai's feed-api / agent.

Synced sources: `/ip`, `/ip/:id` (licenses/assignment), `/projects` +
`/projects/:id` (worklogs/payouts/applications), `/campaigns` + detail
(milestones/updates/pledges), `/pledges?did=`, `/plans`, `/subscriptions?did=`,
`/payment-requests?did=`, `/kyc?did=`.

## Writes: signed records

Writes are real `social.*` records signed with the device key. IDIF-domain
records are anchored through `idif-backend POST /events`; social records go to
dai's graph-indexer. The app never writes serving tables.

| App action | Record | Backend |
|---|---|---|
| Publish / protect idea | `social.ip-register` | idif |
| Create workspace | `social.group-create` + `social.project` | idif |
| Log hours / pay | `social.worklog`, `social.payout` | idif |
| License / transfer IP | `social.ip-license`, `social.ip-transfer` | idif |
| Create campaign / update / milestone / pledge | `social.campaign*`, `social.pledge` | idif |
| Invoice / plan / subscribe | `social.payment-request`, `social.subscription*` | idif |
| KYC attestation | `social.kyc-attestation` | idif |
| Profile / follow / block / post | `social.profile`, `social.follow`, … | dai |

`services/backend/records.ts` routes by record type; `services/chainService.ts`
routes the existing write flows through this layer. Uploads still go through
the content-gateway server-side proxy (`PUT /uploads/put?did&cid&mime&sizeBytes`).

## Endpoint map

| Role | Env | Dev default | Used for |
|---|---|---|---|
| auth | `EXPO_PUBLIC_AUTH_URL` | `:8101` | challenge/verify/session |
| gateway | `EXPO_PUBLIC_GATEWAY_URL` | `:8102` | blob upload/read |
| indexer | `EXPO_PUBLIC_INDEXER_URL` | `:8103` | social `/events` anchoring |
| feed | `EXPO_PUBLIC_FEED_URL` | `:8104` | social graph, feed, profiles, tasks |
| dai | `EXPO_PUBLIC_DAI_URL` | `:8106` | dai board/agent |
| idif | `EXPO_PUBLIC_IDIF_URL` | `:8110` | IDIF records + IP/projects/campaigns/billing/KYC |
| kyc | `EXPO_PUBLIC_KYC_URL` | `:8110` | KYC session/status/attestation |

## Run on a USB device (tested)

```sh
export ANDROID_HOME=$HOME/android-sdk
export PATH=$ANDROID_HOME/platform-tools:$PATH
export JAVA_HOME=$HOME/.gradle/jdks/eclipse_adoptium-21-amd64-linux.2   # must contain javac

npx expo prebuild -p android
cd android && ./gradlew assembleDebug && cd ..
adb install -r android/app/build/outputs/apk/debug/app-debug.apk

adb reverse tcp:8081 tcp:8081
for p in 8101 8102 8103 8104 8106 8110; do adb reverse tcp:$p tcp:$p; done

EXPO_PUBLIC_BACKEND_MODE=live \
EXPO_PUBLIC_AUTH_URL=http://127.0.0.1:8101 \
EXPO_PUBLIC_GATEWAY_URL=http://127.0.0.1:8102 \
EXPO_PUBLIC_INDEXER_URL=http://127.0.0.1:8103 \
EXPO_PUBLIC_FEED_URL=http://127.0.0.1:8104 \
EXPO_PUBLIC_IDIF_URL=http://127.0.0.1:8110 \
EXPO_PUBLIC_KYC_URL=http://127.0.0.1:8110 \
npx expo start --dev-client --localhost
```

`plugins/withAndroidSecurity.js` keeps production HTTPS-only but whitelists
`localhost`, `127.0.0.1`, and `10.0.2.2` for cleartext, which adb reverse needs.

Validated on a physical Android 16 device: onboarding → device-key sign-in →
publish/protect → `social.ip-register` + group/project anchored → Postgres
projection → dashboard, projects list, and certificate reflect the backend.

## Security / finality notes

- IDIF `/events` accepts a signed record but reports it **pending** until the
  confirmation service (`IDIF_CONFIRM_SERVICE=1`) re-validates the stored author
  signature **and** (`IDIF_CONFIRM_REQUIRE_CHAIN=1`) the relay transaction has
  reached CONFIRMED on L1-SOCIAL. Only records the anchor policy deliberately
  keeps off-chain (anonymous pledges) skip the finality wait. A trusted relay
  can still call `POST /events/:txid/confirm` with `IDIF_CONFIRM_TOKEN`.
  `IDIF_AUTO_CONFIRM=1` is a local-dev shortcut only and production startup
  refuses it. A record whose signature/shape can never validate is marked
  `rejected`; transient failures back off so they cannot starve newer records.
- A settlement worker asks `IDIF_PAYMENT_VERIFIER_URL` to confirm the actual
  transfer before it settles a confirmed pledge or payout. Without a verifier
  nothing settles automatically; the trusted operator endpoints remain. The
  worker never treats the pledge/payout row's own `tx_ref`, amount or payee as
  proof that money moved.
- In-app content reports go to `POST /reports`; operators list them at
  `GET /reports` with `x-idif-confirm-token`.
- `POST /account/delete` removes the caller's serving projections (projects,
  IP, licenses, transfers, worklogs, applications, subscriptions, KYC, push
  tokens, owned campaigns/pledges/equity rows, membership roles and IP
  co-authorship), deletes the DID's authored `idif_records` rows, redacts the
  DID from other records, and persists a `DEL-…` reference in
  `account_deletions` keyed only by the DID hash.
- `GET/PUT /user-state/:key` stores the small preference blobs that must survive
  a reinstall (follows, blocks, notification read state, file-vault index).
  `GET /account/export` returns the server-side slice of the GDPR export.
- IP registration, licensing and transfer enforce the current owner.
- Paid subscriptions are activated only when the backend has a matching
  `payment_verifications` receipt (`POST /billing/verify`). Without a configured
  chain verifier the endpoint returns 501 rather than trusting the client.
- KYC attestations require an active, matching, unexpired provider session.
  `/kyc/complete` is disabled unless `KYC_DEV_COMPLETE=1`.
- Project visibility is enforced on list/detail reads using the authenticated
  session DID, not a caller-supplied query parameter. Anonymous pledge backers
  are masked unless the viewer is the owner or the backer.
- Payouts stay `recorded` until `POST /payouts/:id/settle` matches a trusted
  amount/currency/payee receipt; the payout author cannot self-settle.
- Payment receipts are single-use and scoped to DID + plan; subscription
  renewals add the priced period (30 or 365 days) to the later of the current
  expiry and confirmation. Old receipts lacking a price and period cannot
  activate a new entitlement.
- Certificates require a matching confirmed registration, including after a
  database upgrade. `authoredAt` is the signer's timestamp; `anchoredAt` is
  the server's confirmation time, not a claimed block timestamp.
- IP first-claims are insert-only; license/transfer/registration serialize on
  the asset row and authorize against the current owner.
- KYC attestations must match the approved issuer, expiry and server-computed
  attestation hash.
- Push registration is signed by the DID and rejects stale/forged requests.

## Known limits / next steps

- **Settlement** is non-custodial. The support flow shows a memo and asks the
  backer for the wallet's real transaction id; the pledge is anchored only
  after the chain relay reports that transfer as confirmed. A live pledge stays
  `pending` until the indexer's reconciliation pass verifies the amount and
  recipient; the client cannot force it. `settlementService.verify` only asks
  the chain relay whether the tx is confirmed.
- **Proof digests** are computed from the selected file bytes (SHA-256), not
  from file names. Live publishing uploads the bytes through the gateway and
  anchors the digest; a multi-file proof anchors a root over the file digests.
  A completed registration is persisted in the draft, so retrying a failed
  workspace step does not create a second `social.ip-register`.
- **Equity token minting** runs on L1 order with the operator domain key.
- **Campaign creation is plan-gated in the UI.** A fresh live identity is
  `FREE`, and `PLAN_PURCHASE_MODE='none'` hides plan purchases, so the create
  screen shows the upgrade gate. Seed/subscribe a plan (or change that flag)
  before demoing campaign creation. Backend campaigns (discovery, detail,
  pledges) already read live.
- **Milestone plans** created with a campaign are not anchored until reached
  (the chain only knows `reached|approved|released|refunded`).
- The **wallet send** flow remains an external-wallet deep link; the backend
  verifies transfers but does not custody funds. Live **BIG balances** are read
  from the L1 order chain (`getBalances` with hash160) once the wallet file is
  unlocked. When ORDER is unavailable, token ownership is reported as unknown
  rather than substituted from another chain.
- The **personal feed** reads feed-api (`/feeds/public` and `/feeds/home`);
  published bodies are uploaded as blobs and anchored as `social.post-anchor`
  with the blob CID. Follows and blocks are anchored as `social.follow` /
  `social.block`. **Push notifications** are not registered yet.
- **Person profiles** have a real `/people/[did]` screen backed by
  `/profiles?did`, with the bundled directory as the demo fallback. User search
  uses `/users/search`; there is no full directory listing endpoint.
- **Profile editing** anchors `social.profile`; **project applications**,
  **dai board tasks**, **subscription verification**, **campaign story/terms
  blobs**, **licence/milestone evidence blobs**, and **payout verification**
  are wired.
- **File uploads** go through the content gateway and the vault keeps the
  metadata locally; there is no server-side file listing endpoint.
- **Payouts** are recorded from real project worklogs with
  `settlementVerified: false`; the indexer marks them settled only after it
  reconciles a transfer. The worklog screen now selects a real project and
  reads the payout amount from the form instead of hardcoding AquaLoop/390.
- **Live KYC is wired** through `idif-backend`'s KYC service: provider session →
  status → issuer-signed draft → client-signed `social.kyc-attestation`. Local
  dev uses the deterministic `stub` provider and `/kyc/complete`; production
  uses `KYC_PROVIDER_URL` (generic `POST /sessions` adapter) and the trusted
  `/kyc/callback` to complete a session.
- **Chain anchoring is wired:** public records are anchored in full, private
  payloads as commitments, anonymous pledges skipped, and finality tracked from
  L1-SOCIAL. Production still needs a funded relay key and monitoring of
  `/chain/status`.
- **Trusted payments:** `/billing/receipt` accepts verifier-checked plan
  receipts; `/pledges/:campaignId/settle` accepts verified pledge transfers.
  Automatic pledge/payout settlement additionally calls the configured
  `IDIF_PAYMENT_VERIFIER_URL`; stored record values alone never settle anything.
  Clients can no longer self-declare a pledge settled, and campaign `raised`
  counts only settled pledges (`pendingRaised` is separate).
- **Equity token minting is wired on L1 order:** the campaign is created first,
  then `/equity/issue` persists one issuance per campaign and asks the configured
  issuer to create its fixed-supply token. The owner signs the exact terms with
  the wallet PQ key under the dedicated `IDIF-EQUITY-OWNER-PROOF-v1` domain, and
  the backend derives the legal-document hash from the campaign's committed terms
  CID. Campaign terms are immutable after issuance. The issuer-signed
  transaction digest is persisted before submission, and the order-chain domain
  key validates that exact proposal, its issuer signature and recipient output
  before co-signing; configure `IDIF_ORDER_DOMAIN_KEY_HEX` to auto-approve, or
  run `POST /equity/:tokenId/approve` (with `x-idif-order-token`) /
  `AssetIssueTool sign`, then `POST /equity/:tokenId/reconcile` to record the
  confirmation read-only. Confirmations are verified from the original creation
  block, so later share transfers do not invalidate approval. Concurrent
  submissions are fenced by a per-request claim id.
  `POST /equity/:tokenId/distributions` records delivered units per backer, and
  the wallet reconciles pending allocations against those receipts rather than
  the current balance. Campaign funding stays closed until the confirmed
  creation block, profile and approval status agree. Enable with
  `EXPO_PUBLIC_EQUITY_CAMPAIGNS=1` and `IDIF_EQUITY_MINTING=1`.
- **Still unimplemented / external:** encrypted Space items / ACLs, encrypted
  DM/MLS chat, Play Billing, and the production contracts/credentials for a
  KYC vendor and payment verifier. The KYC provider adapter and the payment
  verifier callback are implemented; the release decision is whether to ship
  identity verification and paid plans enabled or keep them off until those
  vendors are signed.
- The in-app key is Ed25519. `idif-backend` verifies Ed25519 `did:key`
  signatures; ML-DSA-87 PQ wallets (`did:key` PQ) remain the production wallet
  format in `../dai` and are not accepted by the IDIF record validator yet.

## End-to-end tests

The Playwright suite drives the exported web app against mock data by default,
or the real local stack in live mode:

```sh
npm run e2e          # mock backend, no services required
npm run e2e:dai      # dai-only minimum: postgres+minio+services, no L1-SOCIAL
npm run e2e:live     # ./e2e/infra.sh up (L1-SOCIAL + dai services) then tests
```

The `e2e:dai` mode skips the chain and the Bluesky ingester, so it covers auth,
profiles, people, notifications, feed reads, dai tasks, applications, KYC and
campaigns without Docker running L1-SOCIAL. Publishing and licensing/transfer
are skipped because they anchor through the chain. The `21-chain-anchor` spec
in live mode waits for the queue to drain, finality to be confirmed and zero
errors.

Review regression checks:

```text
npm run e2e:live      → 24 passed, 3 skipped
manual confirmation   → 2 passed (checkout and licensing, auto-confirm off)
idif-backend test     → 43 passed with Postgres
```

E2E-only hooks let the suite exercise the campaign plan gate, settlement
verification, pledge risk acknowledgement and billing checkout without a real
wallet broadcast. The IDIF backend's dev flags (`IDIF_AUTO_CONFIRM=1`,
`KYC_DEV_COMPLETE=1`, `BILLING_DEV_VERIFY=1`) are enabled only by
`e2e/infra.sh`; production leaves them unset.

See `e2e/README.md` for the runner, Docker compose, and APK builder.

## Publishing the user guide

`IDIF_DEMO.md` is the source of the user guide; its screenshots live in
`assets/demo/`. The PDF is published in the app's own S3 prefix, in the
phone-sized layout used by the in-app link:

```sh
cd ../dai
npx tsx scripts/docs-pdf.mts --md ../idif-mobile-app/IDIF_DEMO.md \
  --out /tmp/idif.pdf --lang en --mobile
# upload with mc to the public bucket, keeping it cache-revalidating:
#   up/apps/idif/docs/guide/idif.pdf  (Cache-Control: no-cache)
```

`--mobile` renders a 100 × 177.8 mm page (9:16), stacks screenshots at full
width and uses the larger type scale; without the flag the same source renders
the print/desktop layout.
