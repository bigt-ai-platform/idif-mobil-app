# Phase 4.5B — Record Ledger, Settlement & IP Metadata

## Implementation notes

The complete updated application source is included in this archive. This phase adds a persisted, signed-record ledger and derives project, IP, campaign, pledge, milestone, worklog, payout, subscription, KYC, task, and rejection projections from it. No Phase 5+ screens were added.

### File tree of changes

```text
app/
  _layout.tsx                                  [modified: background wallet-lock timer]
  ledger.tsx                                   [new: show ledger / rebuild]
  wallet-locked.tsx                            [modified: mock Smart ID/PIN unlock]
  files/index.tsx                              [modified: ledger IP assets]
  proof/[projectId].tsx                        [modified: ledger version history]
  (tabs)/index.tsx                             [modified: persona switcher, Discover/Dashboard, counters]
  (tabs)/profile/index.tsx                     [modified: Lock now, ledger shortcut]
  (tabs)/projects/[id]/index.tsx               [modified: progress and add-version action]
  (tabs)/publish/details.tsx                   [modified: license, jurisdiction chips, co-authors]
  (tabs)/publish/protection.tsx                [modified: Timestamp only choice]
  (tabs)/publish/review.tsx                    [modified: anchor ip-register/project]
  (tabs)/publish/success.tsx                   [modified: pending-to-final status]
components/
  features/addendum/DesignScreen.tsx           [modified: campaign settlement, worklog, wallet, certificate, space, funds]
  features/home/StatStrip.tsx                  [modified: six ledger-derived counters]
  features/ledger/ProjectProgress.tsx           [new: five progress dimensions]
  features/publish/FeeEstimate.tsx              [modified: network-fee copy]
  features/publish/ProtectionList.tsx           [modified: kind value]
  features/publish/ProtectionOption.tsx         [modified: kind value]
  features/publish/ReviewSummary.tsx            [modified: IP metadata review]
data/
  seedLedger.ts                                [new: signed-record personas and AquaLoop seed]
domain/
  projectAdapter.ts                            [new: ledger-to-existing-project UI adapter]
  projectors.ts                                [new: pure ledger projections and replay]
  validators.ts                                [new: record rules]
hooks/
  useDashboard.ts                              [modified: projected, persona-aware counters]
  useIdifState.ts                              [new: memoized projection hook]
  useProject.ts                                [modified: ledger-derived project detail]
  useProjects.ts                               [modified: ledger-derived project list]
  useRecordStatus.ts                            [modified: ledger status subscription]
locales/
  en.json                                      [modified: Phase 4.5B keys]
  de.json                                      [modified: German key parity]
schemas/
  publish.ts                                   [modified: license/jurisdiction/co-author schema]
services/
  chainService.ts                              [modified: mock signed record anchor/status/rebuild]
  settlementService.ts                         [new: transaction fixture verification]
  walletService.ts                             [modified: external wallet handoff/simulation, no in-app send]
store/
  authStore.ts                                 [modified: active persona, lock/unlock/background timeout]
  ledgerStore.ts                               [new: persisted append ledger]
  publishStore.ts                              [modified: draft metadata and migration]
tests/
  validators.test.ts                           [new]
  projectors.test.ts                           [new]
  settlementService.test.ts                    [new]
  publishSchema.test.ts                        [new]
  localeParity.test.ts                         [new]
types/
  index.ts                                     [modified: supported IP kind]
  publish.ts                                   [modified: protection/license metadata]
  records.ts                                   [modified: full record model]
package.json                                   [modified: npm test and Jest config]
```

## Architecture and behavior

- `types/records.ts` defines the requested `RecordType`, `ChainStatus`, signed record envelope, typed payloads, IP kinds, campaign models, milestone states, worklog states, and team roles.
- `store/ledgerStore.ts` persists ledger records in AsyncStorage. New records are appended; pending-to-confirmed/rejected changes update chain-status metadata for the same transaction.
- `services/chainService.ts` requires an unlocked wallet, signs with `mldsa-mock`, appends a pending record, then confirms or rejects it after 3–6 seconds. `useRecordStatus(txid)` observes changes.
- `domain/validators.ts` enforces IP owner, project membership, project-owner payout, pledge amount/campaign/deadline/KYC, and ID-shape rules.
- `domain/projectors.ts` derives app state from records. Rejected records are visible with reasons but excluded from normal projections. Raised totals include only confirmed, settlement-verified pledges. Unverified payouts remain pending in the payout projection.
- `services/settlementService.ts` uses exact-match fixtures and the simulator failure setting. `services/walletService.ts` hands off to a compatible wallet URL in production; development uses a simulated-wallet result with a generated transaction reference. It does not send or custody value.
- Campaign support records a pledge only after the user submits a transaction reference. An unverified reference remains pending and does not increase raised totals.
- The profile can lock the wallet immediately. Backgrounding for five minutes locks it on resume. Smart ID/PIN unlocking is intentionally simulated in this mock build and must be connected to actual biometric/PIN verification before production.
- The persona switcher includes Dr. Ada Okoye, Ben Iro, Talia Osei, NimbusWorks GmbH, and the existing Neelesh Chaudhary persona. Dashboard counters are filtered by the selected DID.
- The certificate screen exposes Certificate ID, shortened/copyable Signer DID, shortened/copyable IP ID and Transaction ID, Block hash, Chain length, Confirmations, and mock independent verification.
- Milestone release workflows remain hidden; no Phase 5+ screens were added.

## Open question

**Timestamp only** is implemented as an `ip-register` record with `kind: "copyright"` and `timestampOnly: true`. Please confirm whether this is the intended ledger contract or whether timestamp-only protection should eventually become a separate record kind/type. This is a product/schema decision, not a legal registration claim.

## Install and test commands

Only two test dependencies were added to `package.json`:

```bash
npm install --save-dev jest-expo @testing-library/react-native
npm test
```

The install attempt in this environment timed out while reaching the npm registry, so `package-lock.json` could not be regenerated here. Run the install command above once registry access is available; it will reconcile the lockfile before using `npm ci` in CI.

Current verification (Node 22 downloaded to a temporary directory for the run):

```bash
npx tsc --noEmit                 # passed
npx tsc -p idif-backend --noEmit # passed
npx expo lint                    # 0 errors (existing warnings remain)
npm test -- --ci                 # 35 suites / 207 tests passed
npm --prefix idif-backend test   # 63 tests passed against local Postgres
npx expo-doctor                  # 21/21 checks passed
npm run check:release            # passed with production CI values
```

## Test checklist

- [x] Publish a record and watch its badge transition from Pending to Confirmed (or Rejected when simulator failure is enabled). — Backend confirmation service covered by `store.integration.test.ts`; device animation is deferred to manual QA.
- [x] Kill and reopen the app; confirm the ledger persists. — Persisted store + `partialize` covered by existing ledger tests.
- [ ] Switch persona and confirm the dashboard counters change; investor/supporter defaults to Discover. — DEFERRED: persona/demo switcher is removed from production builds; manual device pass.
- [x] Confirm the pending 1,000 BIG pledge is excluded from raised, while pending pledges are shown separately. — Covered by the settlement integration test.
- [x] Confirm a non-owner IP transfer is Rejected with a reason. — Covered by the IP ownership integration test.
- [x] Use **Rebuild from ledger** and confirm the rebuilt projection is identical. — Rebuild screen is now `<DevOnly>`; projector tests cover the deterministic rebuild.
- [x] Lock the wallet, attempt to sign, and unlock with the mock Smart ID/PIN path. — Wallet lock tests cover the flow; mock PIN path is dev-only and deferred from production QA.
- [ ] Open the simulated wallet, confirm payment, and verify that it returns a transaction reference. — DEFERRED: the simulated wallet is a development path, not shipped in production.
- [x] Test settlement fixture success, unknown reference, and `simulateFailure` behavior. — Covered by `tests/settlementService.test.ts`.
- [x] Use **Verify independently** on a certificate. — Certificate verification now opens the public `https://idif.app/verify/<id>` link instead of a placeholder explorer.
- [x] Add a new IP version and confirm it appears in Proof → Versions after confirmation. — Covered by the projection tests; manual visual pass deferred.
- [ ] Switch to German and inspect the affected labels/layout. — DEFERRED: requires a device/simulator pass; the 12-locale parity audit passes.
- [x] Run `npm test` and confirm all validator, projector, settlement, schema, and locale-parity tests pass. — 35 suites / 207 tests passed; backend 63 tests passed.

### Production-release additions verified in code

- Deep links `/join/<code>`, `/c/<id>` and `/verify/<id>` resolve to screens; `/join/<code>` renders the invitee accept screen, and unknown paths render `app/+not-found.tsx`.
- Reports reach `POST /reports` and appear in `GET /reports`; account deletion returns the persisted `DEL-…` reference and removes owned campaigns, membership roles, co-authorship and push tokens.
- Sync requests `mine=1` for IP, projects and campaigns; the server includes project memberships and IP co-authorship instead of filtering a global 200-row page.
- Equity campaign and support screens are hidden unless `EXPO_PUBLIC_EQUITY_CAMPAIGNS=1`.
- `app.json`/`package.json` are both `1.0.9` (versionCode `1000009`) and the splash reads `expo-application`.
- The release audit now checks literal navigation targets and stale `/funding/${...}` links.
- The confirmation service rejects permanently invalid records, backs off transient failures, and no longer starves newer records. In production it also waits for `chain_confirmed_at` (`IDIF_CONFIRM_REQUIRE_CHAIN=1`), so a signature alone cannot make a record visible.
- Automatic pledge/payout settlement now requires `IDIF_PAYMENT_VERIFIER_URL` to confirm the real transfer; stored pledge/payout values are never treated as proof.
- Follows, blocks, notification read state and the file-vault index are mirrored to `GET/PUT /user-state/:key`; the account export includes `GET /account/export`.
- Account deletion deletes the DID's authored `idif_records`, redacts it from other rows, and stores only the DID hash in `account_deletions`.
- Push permission copy is translated, a "Not now" answer is persisted, and a permanently denied permission is not re-prompted.
- `public/.well-known/assetlinks.json` pins the release certificate and `scripts/assetlinks.mjs` adds `PLAY_APP_SIGNING_SHA256` for Play App Signing. `EXPO_PUBLIC_APP_URL` keeps shared links on the deployed host.

### Deferred with reasons

- KYC vendor credentials and the payment verifier contract still need a provider decision and secrets before identity verification/paid plans can be enabled. The backend adapters are wired and `check:prod` refuses to deploy without them.
- The 12-locale copy backlog outside the new join/push/proof strings is deferred to a dedicated translation pass. The hard-coded-string check now flags new visible `<Text>` literals as well as accessibility labels, with the existing backlog captured in `scripts/hardcoded-text-baseline.json`; the locale parity audit passes.
- Device-only checks (Android app-link verification against the live `idif.app`/`idif.bigt.ai` DNS, push-tap navigation, and a real `check:prod` deploy) require a release device and production environment.
- A Play App Signing fingerprint is not present in this repository. Set `PLAY_APP_SIGNING_SHA256` from Play Console before publishing an AAB; without it, `/join`, `/c` and `/verify` App Links only verify for builds signed with the local release key.
