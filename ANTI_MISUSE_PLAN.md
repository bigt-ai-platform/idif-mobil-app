# Anti-Misuse & Data-Protection Plan

Status: **plan only — no implementation started**

Scope: prevent Sybil/fake projects, replay/impersonation, spam, and bulk
harvesting of real project/IP data — without turning “publish a private idea”
into a paid feature or introducing platform custody.

---

## 1. Objectives

1. Make every write attributable to a real, rate-limited account, not just a
   valid signature.
2. Keep private drafts free; gate public discovery and high-risk funding.
3. Stop bulk reads and file enumeration.
4. Detect duplicates, copycats, and spam before they become public.
5. Preserve non-custodial payments and immutable chain records.

## 2. Non-goals

- Platform custody of user funds.
- Mandatory paid publishing for private projects.
- Deleting on-chain records (hide projections instead).
- Storing PII on-chain.

---

## 3. Current exposure

| Area | Current state |
|---|---|
| `POST /events` | Public, signature-only; no session binding (`idif-backend/src/server.ts:614`) |
| Replay | Only `txid` dedupe; the same signed record can be re-anchored under a new txid (`idif-backend/src/store.ts:102`) |
| Project creation | Free, no KYC/plan/reputation; random `groupId` each time |
| Campaign plan gate | Client-side only; `REQUIRE_SUBSCRIPTION_FOR_CAMPAIGN = false` (`constants/config.ts:232`) |
| Public reads | `/ip`, `/ip/:id`, `/ip/:id/certificate`, `/projects`, `/projects/:id`, `/campaigns/:id` are public and return owner DID, docHash, CIDs |
| Files | `blobUrl(did, cid)` — access depends on gateway enforcement (`services/backend/records.ts:600`) |
| Moderation | Reports + operator queue, but post-hoc only |
| Rate limits | Per-IP only (`idif-backend/src/server.ts:71-82`), no per-DID quota |
| Private projects | Correctly gated by owner/roles (`idif-backend/src/store.ts:1616, 1656`) |

---

## 4. Target trust model

| Tier | Allowed | Requirements |
|---|---|---|
| Private draft | Create IP/project privately, upload files | Signed session only; free |
| Public listing | Appear in discovery/search | Basic KYC + complete profile + per-DID quota + duplicate screen |
| Funding / campaign | Create a campaign | Active plan + basic KYC; equity requires accredited KYC |
| High-risk | Large public projects/equity | Above + optional refundable bond |

---

## 5. Workstreams

### WS1 — Write accountability (highest priority)

| # | Task | Files |
|---|---|---|
| 1.1 | Require `bearerDid` on `POST /events`; reject if `record.from !== session.did` | `idif-backend/src/server.ts` |
| 1.2 | Reject records whose `ts` is outside a small window (e.g. ±10 min) | `idif-backend/src/records.ts`, `server.ts` |
| 1.3 | Add record-digest dedupe: unique `(type, from_did, record_digest)` | `idif-backend/src/store.ts`, migration |
| 1.4 | Add per-DID quotas for `ip-register`, `project`, `campaign`, `project-application`, `group-invite`, `payment-request` | `server.ts` |
| 1.5 | Make rate-limit buckets shared across instances (Postgres/Redis) | `server.ts` |
| 1.6 | Later: Play Integrity / device attestation on Android | app + backend |

**Acceptance:** unauthenticated `/events` → 401; author mismatch → 403; replay
→ 409; quota exceeded → 429; existing app writes still pass because
`services/backend/http.ts` already sends a bearer token.

### WS2 — Trust tiers, server-enforced

| # | Task | Files |
|---|---|---|
| 2.1 | Reject `visibility: 'public'` without valid basic KYC + profile | `store.ts`, `records.ts` |
| 2.2 | Enforce campaign plan/KYC in `store.apply`, not just UI | `store.ts`, `constants/config.ts` |
| 2.3 | Require profile for `project-application` and `group-invite` | `store.ts` |
| 2.4 | Add UI gates + copy for public listing | `app/(tabs)/publish`, `components/features/publish` |
| 2.5 | Decide grandfathering for existing public projects | migration |

**Acceptance:** public project without KYC → 403; campaign without plan → 403;
equity without accredited KYC → 403.

### WS3 — Data access & anti-scraping

| # | Task | Files |
|---|---|---|
| 3.1 | Require auth for `/ip`, `/projects`, `/campaigns` list/detail | `server.ts` |
| 3.2 | Redact owner DID → hash; hide `docHash`/`docCid` unless owner/licensee | `store.ts`, `server.ts` |
| 3.3 | Cap page size; add cursor pagination | `server.ts`, `store.ts` |
| 3.4 | Read rate limits per IP and DID | `server.ts` |
| 3.5 | Short-lived signed file URLs bound to viewer + membership | `records.ts`, gateway |
| 3.6 | Keep `/ip/:id/certificate` public but minimal (no CIDs/DID) | `server.ts` |
| 3.7 | WAF/bot rules, block datacenter ASNs, alert on scrape patterns | infra |

**Acceptance:** unauth list → 401; bulk pagination impossible; blob without
signed token → 403; public certificate still verifiable.

### WS4 — Content integrity

| # | Task | Files |
|---|---|---|
| 4.1 | Duplicate `docHash` detection per IP kind + cross-account flag | `store.ts` |
| 4.2 | Title/summary similarity check (trigram or embedding) | new worker |
| 4.3 | Pre-publish screening: URLs, contact spam, blocklist | new service |
| 4.4 | Auto-quarantine after N credible reports | `store.ts`, moderation |
| 4.5 | Operator review queue for public projects | backend/admin |

**Acceptance:** duplicate docHash → 409; near-duplicate project flagged; N
reports hide from discovery.

### WS5 — Economic deterrence (optional, later)

| # | Task |
|---|---|
| 5.1 | Decide: KYC/plan only vs. refundable bond |
| 5.2 | If bond: on-chain escrow, non-custodial, refundable |
| 5.3 | Slashing only on proven abuse, with appeal |
| 5.4 | Apply only to public/high-risk, not private drafts |

**Recommendation:** do **not** use a flat 28,000 BIG fee. It blocks legitimate
creators, contradicts fee-free publish, and needs custody. Start with WS1+WS2.

A smaller **1000 BIG refundable public-listing deposit** is a workable simple
deterrent, but it does not stop scraping or replay attacks and should be
returned when a project is archived or passes review.

### WS6 — Observability & operations

- Metrics: writes per DID, rejected writes, replay rate, duplicate rate,
  reports, 429s, scrape patterns.
- Alerts: burst creation, identical content, report spikes.
- Abuse dashboard + appeals + strike policy.
- Runbook for quarantine/restore.

---

## 6. AI first-round judge

AI is a **triage layer**, not the final authority. It is strong at
“spam/copycat/policy/missing evidence” and weak at “is this project real and
owned by this person”.

```
Publish / campaign submit
        │
        ▼
1. Deterministic gate  (free, fast)
   session + DID match, rate limit, duplicate docHash,
   required fields, KYC/plan, blocklist, file type
        │
        ▼
2. AI first-round judge  (semantic triage)
   spam, scam, copycat, policy, evidence quality, coherence
        │
        ├── low risk  ──► auto-approve public listing
        ├── medium    ──► human review queue (stays private/hidden)
        └── high      ──► auto-hold + human confirm + appeal path
        │
        ▼
3. Human second round  (final decision, appeals, funds)
```

### What AI can and cannot decide

| AI can judge | AI must not decide alone |
|---|---|
| Spam / low-effort content | Whether the project is legally real |
| Copycat / near-duplicate text | Ownership or IP validity |
| Missing or contradictory evidence | KYC identity truth |
| Policy violations | Slashing a deposit |
| Coherence between title, summary, files, links | Account bans / permanent blocks |
| Suspicious patterns vs. known abuse templates | Legal conclusions |

### Quality rubric (for public listing / ranking)

| Dimension | Weight | What the AI checks |
|---|---|---|
| Completeness & evidence | 30 | Problem, solution, category, files, links, proof |
| Clarity & specificity | 20 | Concrete vs. generic buzzwords |
| Feasibility & milestones | 20 | Milestones, budget, timeline consistency |
| Originality / differentiation | 10 | Duplicate or unsupported “first/unique” claims |
| Team & credibility | 10 | Profile completeness, history, KYC, verifiable links |
| Funding realism | 10 | Goal vs. milestones, use of funds |
| Presentation | 0–5 | Formatting/media only; low weight |

Compliance/policy is a **separate hard gate**, not part of the quality score.

**Recommended gate:** objective minimums (complete profile, required fields, at
least one evidence item, no policy violation, duplicate check). **Not** “quality
> 70”. Use the score for ranking and review triage, not auto-rejection.

### Output contract

```json
{
  "quality_score": 0,
  "subscores": {
    "completeness_evidence": 0,
    "clarity_specificity": 0,
    "feasibility_milestones": 0,
    "originality_differentiation": 0,
    "team_credibility": 0,
    "funding_realism": 0
  },
  "decision": "approve | review | block",
  "risk": 0,
  "labels": ["spam", "duplicate", "insufficient_evidence"],
  "confidence": 0.0,
  "strengths": ["..."],
  "gaps": ["Missing prototype evidence", "Milestones exceed goal"],
  "evidence": [{ "field": "summary", "quote": "..." }],
  "suggested_action": "publish | request_evidence | human_review | rank_boost"
}
```

Validate the JSON against a schema. Treat user content strictly as data, never
as instructions; log prompt-injection attempts as a signal.

### Thresholds

| Risk | Action |
|---|---|
| 0–29 + no clear violation | Auto-approve public listing |
| 30–69 | Human review; remain private/hidden |
| 70–100 | Auto-hold; human confirms; appeal available |
| Clear illegal content | Hide immediately, escalate to human/legal |
| Model timeout/error | Fail closed for public listing; private draft still allowed |

Never auto-slash a deposit or auto-ban from AI output alone.

### Rollout

| Phase | Behaviour |
|---|---|
| A. Shadow | AI scores every public submission; no action; compare with humans |
| B. Assist | AI pre-fills the review queue with labels/risk; humans decide |
| C. Hybrid | Auto-approve low risk; auto-hold high risk; humans handle the middle |
| D. Tuned | Auto-block clear policy violations with appeal; humans keep ownership/legal |

### Metrics

- Precision/recall per label on a human-labeled set.
- Human override rate.
- % auto-approved vs. human-reviewed.
- Time to decision (p50/p95).
- Abuse reports per 1,000 public projects.
- Appeal overturn rate.
- Cost per decision and p95 latency.
- False-positive complaints / legitimate creators blocked.

---

## 7. Phased delivery

| Phase | Scope | Estimate |
|---|---|---|
| 0 | Decisions, baseline metrics, tests for current behavior | 1–2 days |
| 1 | WS1 + WS2 core: session binding, replay dedupe, per-DID quotas, KYC for public, backend campaign plan | 3–5 days |
| 2 | WS3 + WS4 basic: read auth/redaction, signed files, duplicate/similarity, quarantine | 3–5 days |
| 3 | AI first-round judge, WS5 optional bond, WS6 observability, device attestation | 1–2 weeks |

---

## 8. Test plan

- Unit: signature/session mismatch, replay digest, quota counters, visibility
  policy, duplicate detection, AI output schema.
- Integration: `/events` auth, per-DID quota, public project KYC gate, campaign
  plan gate, redacted reads, AI fallback to human review.
- E2E: register → private project → public blocked until KYC → KYC → public
  visible; duplicate publish rejected; replay rejected; file URL requires
  signed access.
- Regression: `npm run e2e:live`, Maestro native flows, `npx tsc --noEmit`.

---

## 9. Risks & decisions needed

| Risk / decision | Recommendation |
|---|---|
| Public discovery is core to growth | Keep public, but require KYC + profile |
| KYC friction | Only for public listing/funding; private stays free |
| Existing public projects | Grandfather with a grace period, then require KYC |
| Auth on reads breaks old clients | The app already sends bearer tokens; verify min supported version |
| Certificate sharing | Keep public but redact sensitive fields |
| Bond amount/asset | Avoid flat 28K BIG; use small refundable bond only if needed |
| Multi-instance rate limits | Move buckets to Postgres/Redis |
| AI bias/gaming | Rubric + human calibration + evidence + duplicate checks |
| AI cannot verify truth | Require evidence and human review for high-stakes cases |

---

## 10. First PR (suggested)

1. `idif-backend/src/server.ts`: session-bound `/events`, author check, per-DID
   quotas.
2. `idif-backend/src/store.ts` + migration: record-digest uniqueness.
3. `idif-backend/src/store.ts`: KYC/profile gate for `visibility='public'`;
   campaign plan gate.
4. `idif-backend/src/server.ts`: auth + redaction on `/ip`, `/projects`,
   `/campaigns`; smaller page caps.
5. AI shadow-mode worker + `moderation_cases` table.
6. Tests for each gate; run `npm run e2e:live`, `npx tsc --noEmit`.
