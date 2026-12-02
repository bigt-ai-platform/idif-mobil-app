# idif-backend

IDIF-owned backend service. It owns the IDIF record schema, signed-record
ingestion, IP/project/campaign/billing/KYC projections and the IDIF read API.

This is the result of extracting the IDIF domain out of `../dai` (which removed
those record types in commit `ad0adf1`). The service has **no runtime import
from `@dai/*`** and stores everything in its own Postgres `idif` schema.

## Run

```sh
cd idif-backend
npm install
npm run migrate
npm start            # http://127.0.0.1:8110
```

Environment:

| Variable | Default |
|---|---|
| `PORT` | `8110` |
| `POSTGRES_URL` | `postgres://dai:dai@localhost:7432/dai` |
| `AUTH_SECRET` | required for authenticated reads (same value as dai auth) |
| `CORS_ORIGIN` | `http://localhost:19006,http://127.0.0.1:19006,...` |
| `KYC_ISSUER` | `did:web:kyc.idif.local` |
| `KYC_PROVIDER_URL` | unset (external KYC provider base URL) |
| `KYC_PROVIDER_SESSION_PATH` | `/sessions` |
| `KYC_PROVIDER_API_KEY` | unset (sent as `Authorization: Bearer …`) |
| `KYC_CALLBACK_URL` / `PUBLIC_BASE_URL` | callback for provider sessions |
| `KYC_DEV_COMPLETE` | unset (the `/kyc/complete` stub is disabled) |
| `IDIF_KYC_DISABLED` | unset (set `1` to ship with identity verification unavailable) |
| `IDIF_AUTO_CONFIRM` | unset (dev-only shortcut; production refuses it) |
| `IDIF_CONFIRM_SERVICE` | `1` in production (re-validates and projects accepted records) |
| `IDIF_CONFIRM_REQUIRE_CHAIN` | unset (production must set `1`: wait for L1 finality) |
| `IDIF_PAYMENT_VERIFIER_URL` | unset (trusted pledge/payout transfer verifier; required by `check:prod` unless `IDIF_SETTLEMENT_DISABLED=1`) |
| `IDIF_PAYMENT_VERIFIER_TOKEN` | unset (sent as `Authorization: Bearer …`) |
| `IDIF_SETTLEMENT_DISABLED` | unset (set `1` to ship without automatic settlement; operator endpoints only) |
| `IDIF_CONFIRM_TOKEN` | unset (trusted confirmation endpoint disabled) |
| `BILLING_DEV_VERIFY` | unset (plan payments require a real verifier) |
| `IDIF_CHAIN_ANCHOR` | unset (set `1` to submit records to L1-SOCIAL) |
| `BIGT_AI_L1_URL` | `http://localhost:10091` |
| `BIGT_AI_L1_STATUS_URLS` | unset (comma-separated; defaults to `BIGT_AI_L1_URL`; confirms if any node reports `CONFIRMED`) |
| `IDIF_CHAIN_PARAMS` | `test` (set `main` for the Mainnet SOCIAL deploy) |
| `IDIF_ANCHOR_KEY_HEX` | unset (funded PQ key that pays chain fees) |
| `IDIF_EQUITY_MINTING` | unset (`1` enables equity token issuance on L1 order) |
| `IDIF_ORDER_URL` | `http://localhost:10092` |
| `IDIF_EQUITY_ISSUER_KEY_HEX` | unset (funded PQ issuer key on L1 order) |
| `IDIF_ORDER_NETWORK` | `test` (`main` for production order) |
| `IDIF_ORDER_GENESIS_HASH` | unset (fetched from the order node when absent) |
| `IDIF_ORDER_DOMAIN_KEY_HEX` | unset (operator domain key for the co-signature) |
| `IDIF_ORDER_APPROVAL_TOKEN` | unset (separate operator approval credential) |

`e2e/infra.sh` enables the dev flags (`KYC_DEV_COMPLETE=1`,
`IDIF_AUTO_CONFIRM=1`, `BILLING_DEV_VERIFY=1`, `IDIF_CHAIN_ANCHOR=1`) for the
local suite only and funds the relay key from the `../blockchain` SOCIAL
genesis.

With `IDIF_CHAIN_ANCHOR=1` the relay is **asynchronous**: `POST /events`
commits the record first, then a background worker submits it and records
`chain_txid`, `chain_confirmed_at`, `chain_error` and attempt counts. An
offline L1 never drops an accepted record. Run one relay process per funding
key; the worker also retries rows left unanchored after a restart.

The relay does **not** publish every record in full:

- Public types (`ip-register`, `ip-transfer`, `campaign`,
  `campaign-update`, `campaign-milestone`, `group-create`, and public
  projects) are anchored as-is.
- Private projects, licenses, worklogs, payouts, pledges, invoices,
  subscriptions, plans and KYC attestations are anchored as a `social.anchor`
  commitment
  envelope: author DID, target, timestamp, `recordType`, the canonical
  `recordDigestHex` and the original signature. The payload stays off-chain.
- Anonymous pledges are **not published** (`chain_skipped=true`) because the
  envelope would leak the backer DID.

Only records with `chain_status='confirmed'` are published. With
`IDIF_AUTO_CONFIRM` off, `IDIF_CONFIRM_SERVICE=1` re-validates the stored author
signature and projects the record; production also sets
`IDIF_CONFIRM_REQUIRE_CHAIN=1` so the relay transaction must reach
`chain_confirmed_at` first (anonymous pledges, which are deliberately
off-chain, are the only exception). Invalid rows stay `awaitingConfirmation`
with an error until an operator investigates.

Submission is not finality: a separate pass polls L1-SOCIAL
`getTransactionStatus` and only sets `chain_confirmed_at` on `CONFIRMED`.
`/chain/status` returns `pending` (confirmed, waiting to anchor),
`awaitingConfirmation`, `submitted`, `confirmed`, `skipped`, `errors` and
`lastError`.

`chain_status` (the app-record state used by certificates) is the trusted
backend confirmation; `chain_confirmed_at` is the separate L1 audit finality.
They are intentionally tracked apart: the app can confirm a record while the
chain catches up, but `/chain/status` makes the L1 lag visible.

The E2E runner (`../e2e/infra.sh up`) starts it automatically.

## API

- `POST /events` — validate a signed `social.*` IDIF record and project it.
  Returns `status: "pending"` until the confirmation service or an operator
  confirms it.
- `POST /events/:txid/confirm` — trusted chain relay confirmation; requires
  `X-IDIF-Confirm-Token` matching `IDIF_CONFIRM_TOKEN`.
- `POST /reports` (authenticated) and `GET /reports` (operator token) — content
  reports from the app.
- `POST /account/delete` — remove the caller's projections and push tokens and
  return a persisted `DEL-…` reference.
- `GET /ip`, `/ip/:id`, `/ip/:id/certificate`
- `GET /events/:txid` — authenticated author's submission status
- `GET /projects`, `/projects/:id`, `/project-applications` (visibility-aware)
- `GET /invites` — pending `social.group-invite` records addressed to the
  authenticated DID. Accepting/declining is a signed `social.group-invite`
  response; the backend updates `projects.roles` only from the invitee's
  response and reuses the role from the pending invitation.
- `GET /campaigns`, `/campaigns/:id`, `/pledges` (anonymous backers masked)
- `GET /plans`, `/subscriptions`, `/payment-requests`
- `POST /billing/verify` — authenticated receipt check. With
  `BILLING_DEV_VERIFY=1` it records and checks the receipt; in production a
  trusted verifier must have posted it through `/billing/receipt`, otherwise
  the route returns `409 receipt_required`.
- `POST /equity/issue` — authenticated campaign owner with active, unexpired
  KYC and a wallet-signed issuance request asks the configured L1-order issuer
  to create the campaign's fixed-supply equity token. The owner proof signs the
  exact terms under the dedicated `IDIF-EQUITY-OWNER-PROOF-v1` domain, and the
  backend derives the legal-document hash from the campaign's committed terms
  CID. One issuance row is kept per campaign and the terms are immutable after
  that, so retries resume the same token id. The issuer-signed transaction
  digest is persisted before submission and the order-chain domain key
  revalidates that exact proposal, including the recipient output and issuer
  signature, before co-signing. Confirmed tokens are verified from the original
  creation block, so later share transfers do not invalidate the approval.
  Concurrent submissions are fenced by a per-request claim id; when
  `IDIF_ORDER_DOMAIN_KEY_HEX` is configured the issuer auto-approves,
  otherwise `POST /equity/:tokenId/approve` (with `x-idif-order-token`) or
  `AssetIssueTool sign` completes it. `POST /equity/:tokenId/reconcile`
  records an externally co-signed confirmation without signing anything, and
  `POST /equity/:tokenId/distributions` records an operator-verified share
  delivery for one backer. Campaign funding stays closed until the confirmed
  creation block, profile and approval status all agree.
- `POST /crashes` — public, bounded crash-report ingestion for the mobile
  reporter (`services/crashReporter.ts`). Requires no user identifiers.
- `GET /crashes?limit=50` — operator view of recent reports; requires
  `X-IDIF-Confirm-Token` matching `IDIF_CONFIRM_TOKEN`. This is the production
  crash collector, so no third-party crash vendor or DSN is needed.
- `POST /billing/receipt` — trusted verifier callback that binds a verified
  plan payment to a DID, plan, amount and period (confirmation token required).
- `POST /pledges/:campaignId/settle` — trusted verifier callback that matches a
  transfer to the campaign owner and marks the pledge settled. A client's
  `social.pledge` record can only request the payment (`status: "pending"`).
  Automatic settlement additionally requires `IDIF_PAYMENT_VERIFIER_URL` to
  confirm the real transfer. Campaign `raised` counts only settled pledges;
  pending commitments are reported as `pendingRaised`.
- `GET /ip/:id/certificate` includes the event `txid` plus the actual L1
  `anchorTxid`/`chainConfirmedAt`; `anchoredAt` uses L1 confirmation time when
  available.
- `GET /payouts/:id/verify`, `/idif/match`
- `GET /kyc`, `POST /kyc/session`, `GET /kyc/status`, `GET /kyc/attestation`,
  `GET /kyc/complete` (only when `KYC_DEV_COMPLETE=1`).
- `POST /kyc/callback` — trusted provider callback that completes a session;
  requires an explicit `decision: active|rejected` and, for active, a future
  `expiresAt`. Missing/unknown decisions are rejected.
- With `KYC_DEV_COMPLETE` unset and no `KYC_PROVIDER_URL`, session creation
  returns 503. `IDIF_KYC_DISABLED=1` is the explicit production opt-out that
  lets `check:prod` pass while KYC stays unavailable. With a provider URL, `/kyc/session` calls
  `POST {KYC_PROVIDER_URL}{KYC_PROVIDER_SESSION_PATH}` with
  `{did, tier, callbackUrl}` and expects `{reference|id, url}` in return.
- `POST /push/register` — signed device push token registration
- `POST /push/send` — trusted notification fan-out to a DID's Expo push tokens
- `GET /chain/status` — trusted relay queue: pending, anchored, errors, last
  error; requires `X-IDIF-Confirm-Token`
- `GET /healthz`

## Record types

`social.ip-register`, `ip-license`, `ip-transfer`, `project`, `worklog`,
`payout`, `project-application`, `campaign`, `campaign-update`,
`campaign-milestone`, `pledge`, `payment-request`, `subscription-plan`,
`subscription`, `kyc-attestation`, `group-create` for project groups and
`group-invite` for pending/accepted/declined invitations.

Signing format: Ed25519 over `sha256(canonical JSON)` with `sig`/`sigScheme`
stripped, byte-compatible with the mobile client. PQ/ML-DSA signatures are not
accepted yet.

## Production check

```sh
npm run check:prod
```

Fails when `IDIF_AUTO_CONFIRM`, `KYC_DEV_COMPLETE` or `BILLING_DEV_VERIFY`
are enabled, when `IDIF_CONFIRM_SERVICE=1`,
`IDIF_CONFIRM_REQUIRE_CHAIN=1` or `IDIF_PAYMENT_VERIFIER_URL` is missing, or
when the shared secrets/provider URL are missing or still set to their local
defaults.

## Storage

`migrations/001-idif.sql` creates the `idif` schema. Projection tables are
rebuildable from `idif.idif_records` (the accepted-record audit log). `kyc_sessions`
holds provider state; the dev stub stores no PII.
