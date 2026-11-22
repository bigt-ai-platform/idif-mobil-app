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

The TypeScript/TSX syntax transpilation check completed for 207 files with no syntax diagnostics. A full TypeScript type-check and `npm test` could not be executed here because dependencies were not installed; do not treat the test suite as green until it runs in the project environment.

## Test checklist

- [ ] Publish a record and watch its badge transition from Pending to Confirmed (or Rejected when simulator failure is enabled).
- [ ] Kill and reopen the app; confirm the ledger persists.
- [ ] Switch persona and confirm the dashboard counters change; investor/supporter defaults to Discover.
- [ ] Confirm the pending 1,000 BIG pledge is excluded from raised, while pending pledges are shown separately.
- [ ] Confirm a non-owner IP transfer is Rejected with a reason.
- [ ] Use **Rebuild from ledger** and confirm the rebuilt projection is identical.
- [ ] Lock the wallet, attempt to sign, and unlock with the mock Smart ID/PIN path.
- [ ] Open the simulated wallet, confirm payment, and verify that it returns a transaction reference.
- [ ] Test settlement fixture success, unknown reference, and `simulateFailure` behavior.
- [ ] Use **Verify independently** on a certificate.
- [ ] Add a new IP version and confirm it appears in Proof → Versions after confirmation.
- [ ] Switch to German and inspect the affected labels/layout.
- [ ] Run `npm test` and confirm all validator, projector, settlement, schema, and locale-parity tests pass.
