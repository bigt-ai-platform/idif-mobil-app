-- IDIF-owned projection schema.
--
-- Deliberately independent of the dai social schema: the IDIF backend can run
-- against the same Postgres instance but stores everything under the `idif`
-- schema, so a dai migration cannot drop IDIF tables again.
CREATE SCHEMA IF NOT EXISTS idif;
SET search_path TO idif, public;

-- Raw accepted records: audit trail + replay source. Projection tables below
-- are rebuildable from this table.
CREATE TABLE IF NOT EXISTS idif_records (
  txid       TEXT PRIMARY KEY,
  type       TEXT NOT NULL,
  from_did   TEXT NOT NULL,
  to_ref     TEXT NOT NULL,
  ts         BIGINT NOT NULL,
  record     JSONB NOT NULL,
  chain_status TEXT NOT NULL DEFAULT 'pending',
  chain_txid TEXT,
  chain_anchored_at TIMESTAMPTZ,
  chain_confirmed_at TIMESTAMPTZ,
  chain_error TEXT,
  chain_attempts INTEGER NOT NULL DEFAULT 0,
  chain_confirm_attempts INTEGER NOT NULL DEFAULT 0,
  chain_skipped BOOLEAN NOT NULL DEFAULT false,
  confirmed_at TIMESTAMPTZ,
  confirmation_attempts INTEGER NOT NULL DEFAULT 0,
  confirmation_next_attempt_at TIMESTAMPTZ,
  redacted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE idif_records ADD COLUMN IF NOT EXISTS chain_status TEXT NOT NULL DEFAULT 'pending';
ALTER TABLE idif_records ADD COLUMN IF NOT EXISTS chain_txid TEXT;
ALTER TABLE idif_records ADD COLUMN IF NOT EXISTS chain_anchored_at TIMESTAMPTZ;
ALTER TABLE idif_records ADD COLUMN IF NOT EXISTS chain_confirmed_at TIMESTAMPTZ;
ALTER TABLE idif_records ADD COLUMN IF NOT EXISTS chain_error TEXT;
ALTER TABLE idif_records ADD COLUMN IF NOT EXISTS chain_attempts INTEGER NOT NULL DEFAULT 0;
ALTER TABLE idif_records ADD COLUMN IF NOT EXISTS chain_confirm_attempts INTEGER NOT NULL DEFAULT 0;
ALTER TABLE idif_records ADD COLUMN IF NOT EXISTS chain_skipped BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE idif_records ADD COLUMN IF NOT EXISTS confirmed_at TIMESTAMPTZ;
ALTER TABLE idif_records ADD COLUMN IF NOT EXISTS confirmation_attempts INTEGER NOT NULL DEFAULT 0;
ALTER TABLE idif_records ADD COLUMN IF NOT EXISTS confirmation_next_attempt_at TIMESTAMPTZ;
ALTER TABLE idif_records ADD COLUMN IF NOT EXISTS redacted_at TIMESTAMPTZ;
CREATE INDEX IF NOT EXISTS idif_records_type_idx ON idif_records (type, ts DESC);
CREATE INDEX IF NOT EXISTS idif_records_status_idx ON idif_records (chain_status, ts DESC);
CREATE INDEX IF NOT EXISTS idif_records_unanchored_idx ON idif_records (ts)
  WHERE chain_txid IS NULL AND chain_skipped = false;

CREATE TABLE IF NOT EXISTS ip_assets (
  ip_id        TEXT PRIMARY KEY,
  owner_hash   CHAR(64) NOT NULL,
  owner_did    TEXT NOT NULL,
  ip_kind      TEXT NOT NULL,
  title        TEXT NOT NULL,
  doc_cid      TEXT,
  doc_hash     TEXT,
  abstract_cid TEXT,
  authors      JSONB NOT NULL DEFAULT '[]',
  license      TEXT,
  jurisdictions JSONB NOT NULL DEFAULT '[]',
  status       TEXT NOT NULL DEFAULT 'registered',
  txid         TEXT NOT NULL,
  ts           TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS ip_assets_owner_idx ON ip_assets (owner_hash, ts DESC);
CREATE INDEX IF NOT EXISTS ip_assets_kind_idx ON ip_assets (ip_kind, ts DESC);

CREATE TABLE IF NOT EXISTS ip_licenses (
  ip_id          TEXT NOT NULL,
  licensor_hash  CHAR(64) NOT NULL,
  licensor_did   TEXT NOT NULL,
  licensee_hash  CHAR(64) NOT NULL,
  licensee_did   TEXT NOT NULL,
  terms_cid      TEXT,
  scope          TEXT,
  royalty        NUMERIC(6,3),
  exclusive      BOOLEAN NOT NULL DEFAULT FALSE,
  status         TEXT NOT NULL DEFAULT 'active',
  txid           TEXT NOT NULL,
  ts             TIMESTAMPTZ NOT NULL,
  PRIMARY KEY (ip_id, licensee_hash)
);
CREATE INDEX IF NOT EXISTS ip_licenses_licensor_idx ON ip_licenses (licensor_hash, ts DESC);
CREATE INDEX IF NOT EXISTS ip_licenses_licensee_idx ON ip_licenses (licensee_hash, ts DESC);

CREATE TABLE IF NOT EXISTS ip_transfers (
  ip_id     TEXT PRIMARY KEY,
  from_hash CHAR(64) NOT NULL,
  from_did  TEXT NOT NULL,
  to_hash   CHAR(64) NOT NULL,
  to_did    TEXT NOT NULL,
  txid      TEXT NOT NULL,
  ts        TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS ip_transfers_to_idx ON ip_transfers (to_hash, ts DESC);

CREATE TABLE IF NOT EXISTS projects (
  project_id  TEXT PRIMARY KEY,
  owner_hash  CHAR(64) NOT NULL,
  owner_did   TEXT NOT NULL,
  title       TEXT NOT NULL,
  stage       TEXT,
  summary_cid TEXT,
  ip_id       TEXT,
  roles       JSONB NOT NULL DEFAULT '{}',
  visibility  TEXT NOT NULL DEFAULT 'private',
  status      TEXT NOT NULL DEFAULT 'active',
  txid        TEXT NOT NULL,
  ts          TIMESTAMPTZ NOT NULL
);
ALTER TABLE projects ADD COLUMN IF NOT EXISTS visibility TEXT NOT NULL DEFAULT 'private';
CREATE INDEX IF NOT EXISTS projects_owner_idx ON projects (owner_hash, ts DESC);

CREATE TABLE IF NOT EXISTS project_applications (
  project_id     TEXT NOT NULL,
  applicant_hash CHAR(64) NOT NULL,
  applicant_did  TEXT NOT NULL,
  apply_role     TEXT,
  description    TEXT,
  status         TEXT NOT NULL DEFAULT 'applied',
  txid           TEXT NOT NULL,
  ts             TIMESTAMPTZ NOT NULL,
  PRIMARY KEY (project_id, applicant_hash)
);
CREATE INDEX IF NOT EXISTS project_applications_project_idx ON project_applications (project_id, status, ts DESC);
CREATE INDEX IF NOT EXISTS project_applications_applicant_idx ON project_applications (applicant_hash, ts DESC);

CREATE TABLE IF NOT EXISTS worklogs (
  id               TEXT PRIMARY KEY,
  project_id       TEXT NOT NULL,
  contributor_hash CHAR(64) NOT NULL,
  contributor_did  TEXT NOT NULL,
  hours            NUMERIC(8,2) NOT NULL DEFAULT 0,
  description      TEXT,
  period_start     TEXT,
  period_end       TEXT,
  status           TEXT NOT NULL DEFAULT 'submitted',
  txid             TEXT NOT NULL,
  ts               TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS worklogs_project_idx ON worklogs (project_id, ts DESC);
CREATE INDEX IF NOT EXISTS worklogs_contributor_idx ON worklogs (contributor_hash, ts DESC);

CREATE TABLE IF NOT EXISTS payouts (
  id             TEXT PRIMARY KEY,
  project_id     TEXT NOT NULL,
  payer_hash     CHAR(64) NOT NULL,
  payer_did      TEXT NOT NULL,
  payee_hash     CHAR(64) NOT NULL,
  payee_did      TEXT NOT NULL,
  amount         NUMERIC(20,2) NOT NULL DEFAULT 0,
  currency       TEXT NOT NULL DEFAULT 'BIG',
  tx_ref         TEXT,
  worklog_ids    JSONB NOT NULL DEFAULT '[]',
  status         TEXT NOT NULL DEFAULT 'recorded',
  settled_at     TIMESTAMPTZ,
  matched_amount TEXT,
  txid           TEXT NOT NULL,
  ts             TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS payouts_project_idx ON payouts (project_id, ts DESC);
CREATE INDEX IF NOT EXISTS payouts_payee_idx ON payouts (payee_hash, ts DESC);

-- Payout settlement is only written by a trusted verifier, never by the
-- payout author. A `social.payout` record can request a payment, not settle it.
CREATE TABLE IF NOT EXISTS payout_verifications (
  txid       TEXT PRIMARY KEY,
  amount     NUMERIC(20,2) NOT NULL,
  currency   TEXT NOT NULL,
  payee_did  TEXT NOT NULL,
  tx_ref     TEXT,
  verified_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS payment_requests (
  id          TEXT PRIMARY KEY,
  issuer_hash CHAR(64) NOT NULL,
  issuer_did  TEXT NOT NULL,
  payer_did   TEXT,
  amount      NUMERIC(20,2) NOT NULL DEFAULT 0,
  currency    TEXT NOT NULL DEFAULT 'BIG',
  description TEXT,
  due         TEXT,
  status      TEXT NOT NULL DEFAULT 'open',
  tx_ref      TEXT,
  txid        TEXT NOT NULL,
  ts          TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS payment_requests_issuer_idx ON payment_requests (issuer_hash, ts DESC);

CREATE TABLE IF NOT EXISTS subscription_plans (
  plan_id        TEXT PRIMARY KEY,
  publisher_hash CHAR(64) NOT NULL,
  publisher_did  TEXT NOT NULL,
  tier           TEXT NOT NULL,
  price_monthly  NUMERIC(20,2) NOT NULL DEFAULT 0,
  price_yearly   NUMERIC(20,2),
  currency       TEXT NOT NULL DEFAULT 'BIG',
  features_cid   TEXT,
  status         TEXT NOT NULL DEFAULT 'active',
  txid           TEXT NOT NULL,
  ts             TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS subscriptions (
  plan_id         TEXT NOT NULL,
  subscriber_hash CHAR(64) NOT NULL,
  subscriber_did  TEXT NOT NULL,
  period_end      TEXT,
  tx_ref          TEXT,
  status          TEXT NOT NULL DEFAULT 'active',
  txid            TEXT NOT NULL,
  ts              TIMESTAMPTZ NOT NULL,
  PRIMARY KEY (plan_id, subscriber_hash)
);
CREATE INDEX IF NOT EXISTS subscriptions_subscriber_idx ON subscriptions (subscriber_hash, ts DESC);

-- Trusted payment receipts for paid plans. A subscription row is only
-- activated when its tx_ref matches a verified row scoped to the subscriber
-- and plan.
CREATE TABLE IF NOT EXISTS payment_verifications (
  tx_ref     TEXT PRIMARY KEY,
  did_hash   CHAR(64) NOT NULL,
  did        TEXT NOT NULL,
  plan_id    TEXT NOT NULL,
  amount     NUMERIC(20,2) NOT NULL,
  status     TEXT NOT NULL DEFAULT 'verified',
  consumed_at TIMESTAMPTZ,
  subscription_txid TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE payment_verifications ADD COLUMN IF NOT EXISTS consumed_at TIMESTAMPTZ;
ALTER TABLE payment_verifications ADD COLUMN IF NOT EXISTS subscription_txid TEXT;
-- Legacy receipts did not bind a price or period. Leave them unpriced rather
-- than guessing what was purchased; only newly priced receipts can activate.
ALTER TABLE payment_verifications ADD COLUMN IF NOT EXISTS billing_period TEXT CHECK (billing_period IN ('monthly','yearly'));
ALTER TABLE payment_verifications ADD COLUMN IF NOT EXISTS price_big NUMERIC(20,2);

-- Existing subscriptions written before the receipt gate are downgraded
-- unless a matching verified payment exists.
UPDATE subscriptions s
   SET status='pending'
 WHERE NOT EXISTS (
   SELECT 1 FROM payment_verifications p
    WHERE p.tx_ref = s.tx_ref
      AND p.did_hash = s.subscriber_hash
      AND p.plan_id = s.plan_id
      AND p.status = 'verified'
 );

CREATE TABLE IF NOT EXISTS kyc_attestations (
  owner_hash       CHAR(64) PRIMARY KEY,
  owner_did        TEXT NOT NULL,
  tier             TEXT NOT NULL,
  issuer           TEXT NOT NULL,
  expires_at       BIGINT NOT NULL DEFAULT 0,
  attestation_hash TEXT NOT NULL,
  status           TEXT NOT NULL DEFAULT 'active',
  txid             TEXT NOT NULL,
  ts               TIMESTAMPTZ NOT NULL
);

-- KYC provider sessions. The dev stub stores no PII; a production adapter
-- can add an encrypted PII column without changing the app contract.
CREATE TABLE IF NOT EXISTS kyc_sessions (
  did_hash   CHAR(64) PRIMARY KEY,
  did        TEXT NOT NULL,
  provider   TEXT NOT NULL,
  reference  TEXT NOT NULL,
  tier       TEXT NOT NULL,
  status     TEXT NOT NULL DEFAULT 'pending',
  expires_at BIGINT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Push registration scaffolding. Token acquisition/delivery stays in the
-- native build (FCM/APNs); this table only stores the device token per DID.
CREATE TABLE IF NOT EXISTS push_tokens (
  did_hash   CHAR(64) NOT NULL,
  did        TEXT NOT NULL,
  token      TEXT NOT NULL,
  platform   TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (did_hash, token)
);
CREATE INDEX IF NOT EXISTS push_tokens_did_idx ON push_tokens (did_hash);

CREATE TABLE IF NOT EXISTS campaigns (
  campaign_id    TEXT PRIMARY KEY,
  owner_hash     CHAR(64) NOT NULL,
  owner_did      TEXT NOT NULL,
  group_id       TEXT,
  title          TEXT NOT NULL,
  campaign_model TEXT NOT NULL,
  goal           NUMERIC(20,2) NOT NULL DEFAULT 0,
  currency       TEXT NOT NULL DEFAULT 'BIG',
  value_usd      NUMERIC(20,2),
  token_id       TEXT,
  deadline       BIGINT,
  summary_cid    TEXT,
  ip_id          TEXT,
  status         TEXT NOT NULL DEFAULT 'open',
  txid           TEXT NOT NULL,
  ts             TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS campaigns_owner_idx ON campaigns (owner_hash, ts DESC);
CREATE INDEX IF NOT EXISTS campaigns_status_idx ON campaigns (status, ts DESC);

-- One equity issuance request per campaign. The token id is deterministic from
-- (campaign id, owner DID); retrying the same campaign resumes this row instead
-- of creating a second proposal. Funding is gated until approved_at is set.
CREATE TABLE IF NOT EXISTS equity_issuances (
  campaign_id     TEXT PRIMARY KEY,
  token_id        TEXT NOT NULL UNIQUE,
  owner_did       TEXT NOT NULL,
  owner_pubkey    TEXT NOT NULL,
  model           TEXT NOT NULL,
  name            TEXT NOT NULL,
  symbol          TEXT NOT NULL,
  legal_doc_hash  TEXT NOT NULL,
  total_units     BIGINT NOT NULL,
  status          TEXT NOT NULL DEFAULT 'requested',
  txid            TEXT,
  genesis_hash    TEXT,
  error           TEXT,
  approved_at     TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE equity_issuances ADD COLUMN IF NOT EXISTS submission_started_at TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS campaign_updates (
  id          TEXT PRIMARY KEY,
  campaign_id TEXT NOT NULL,
  author_hash CHAR(64) NOT NULL,
  author_did  TEXT NOT NULL,
  body        TEXT NOT NULL,
  cid         TEXT,
  status      TEXT,
  txid        TEXT NOT NULL,
  ts          TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS campaign_updates_campaign_idx ON campaign_updates (campaign_id, ts DESC);

CREATE TABLE IF NOT EXISTS campaign_milestones (
  campaign_id  TEXT NOT NULL,
  idx          INTEGER NOT NULL,
  title        TEXT NOT NULL,
  amount       NUMERIC(20,2) NOT NULL DEFAULT 0,
  currency     TEXT NOT NULL DEFAULT 'BIG',
  status       TEXT NOT NULL DEFAULT 'reached',
  evidence_cid TEXT,
  tx_ref       TEXT,
  txid         TEXT NOT NULL,
  ts           TIMESTAMPTZ NOT NULL,
  PRIMARY KEY (campaign_id, idx)
);

CREATE TABLE IF NOT EXISTS pledges (
  campaign_id    TEXT NOT NULL,
  backer_hash    CHAR(64) NOT NULL,
  backer_did     TEXT NOT NULL,
  amount         NUMERIC(20,2) NOT NULL DEFAULT 0,
  currency       TEXT NOT NULL DEFAULT 'BIG',
  tx_ref         TEXT,
  anon           BOOLEAN NOT NULL DEFAULT false,
  status         TEXT NOT NULL DEFAULT 'pending',
  settled_at     TIMESTAMPTZ,
  matched_amount TEXT,
  txid           TEXT NOT NULL,
  ts             TIMESTAMPTZ NOT NULL,
  PRIMARY KEY (campaign_id, backer_hash)
);
CREATE INDEX IF NOT EXISTS pledges_campaign_idx ON pledges (campaign_id, status);
CREATE INDEX IF NOT EXISTS pledges_backer_idx ON pledges (backer_hash, ts DESC);

-- Pledge settlement is only written by a trusted verifier, never by the
-- backer. A `social.pledge` record requests a payment; the verifier matches the
-- transfer to the campaign owner and marks the pledge settled.
CREATE TABLE IF NOT EXISTS pledge_verifications (
  tx_ref       TEXT PRIMARY KEY,
  campaign_id  TEXT NOT NULL,
  backer_hash  CHAR(64) NOT NULL,
  amount       NUMERIC(20,2) NOT NULL,
  currency     TEXT NOT NULL,
  payee_did    TEXT NOT NULL,
  verified_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Equity issuance provenance and claim fencing. One campaign has at most one
-- issuer proposal; the digest binds the domain signature to that exact
-- transaction, and the claim id prevents a stale request from releasing or
-- overwriting another request's submission.
ALTER TABLE equity_issuances ADD COLUMN IF NOT EXISTS proposal_digest TEXT;
ALTER TABLE equity_issuances ADD COLUMN IF NOT EXISTS submission_claim TEXT;

-- Allocated share count per pledge and confirmed operator-recorded delivery.
ALTER TABLE pledges ADD COLUMN IF NOT EXISTS units BIGINT;

CREATE TABLE IF NOT EXISTS equity_distributions (
  txid        TEXT PRIMARY KEY,
  campaign_id TEXT NOT NULL,
  backer_hash CHAR(64) NOT NULL,
  backer_did  TEXT NOT NULL,
  units       BIGINT NOT NULL,
  ts          TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS equity_distributions_campaign_idx
  ON equity_distributions (campaign_id, backer_hash);

-- Approvals created before provenance was recorded must be re-reconciled
-- against the confirmed creation block before funding can reopen.
UPDATE equity_issuances
   SET approved_at=NULL, status='requested', updated_at=now()
 WHERE approved_at IS NOT NULL
   AND proposal_digest IS NULL;

-- Self-hosted crash collector. The mobile reporter posts the vendor-neutral
-- `CrashReport` body; operators read recent reports through the authenticated
-- GET /crashes route. No third-party crash vendor or DSN is required.
CREATE TABLE IF NOT EXISTS crash_reports (
  id              BIGSERIAL PRIMARY KEY,
  message         TEXT NOT NULL,
  stack           TEXT,
  component_stack TEXT,
  source          TEXT NOT NULL,
  client_ts       TIMESTAMPTZ NOT NULL,
  app_version     TEXT NOT NULL,
  build           TEXT,
  platform        TEXT NOT NULL,
  app_env         TEXT NOT NULL,
  received_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS crash_reports_received_idx
  ON crash_reports (received_at DESC, id DESC);

-- User content reports. Play requires an in-app reporting path with an
-- operator-visible record; reports are off-chain and never delete the signed
-- record they refer to.
CREATE TABLE IF NOT EXISTS content_reports (
  id            BIGSERIAL PRIMARY KEY,
  reporter_hash CHAR(64) NOT NULL,
  reporter_did  TEXT NOT NULL,
  target_id     TEXT NOT NULL,
  target_type   TEXT NOT NULL,
  reason        TEXT NOT NULL,
  details       TEXT,
  status        TEXT NOT NULL DEFAULT 'submitted',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS content_reports_created_idx
  ON content_reports (created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS content_reports_status_idx
  ON content_reports (status, created_at DESC);

-- Account deletion requests. Projections and push tokens are removed in the
-- same transaction; the reference lets support match the app's confirmation
-- screen to the server row.
CREATE TABLE IF NOT EXISTS account_deletions (
  id            BIGSERIAL PRIMARY KEY,
  reference     TEXT NOT NULL UNIQUE,
  did_hash      CHAR(64) NOT NULL,
  removed_projects INTEGER NOT NULL DEFAULT 0,
  removed_ips      INTEGER NOT NULL DEFAULT 0,
  removed_push     INTEGER NOT NULL DEFAULT 0,
  redacted_records INTEGER NOT NULL DEFAULT 0,
  requested_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS account_deletions_did_idx
  ON account_deletions (did_hash, requested_at DESC);

-- Small, user-scoped preferences that must survive a reinstall: follows,
-- blocks, read notifications and the file-vault folder list. The app keeps a
-- local cache for offline use and reconciles it with these rows on launch.
CREATE TABLE IF NOT EXISTS user_state (
  did_hash   CHAR(64) NOT NULL,
  did        TEXT NOT NULL,
  key        TEXT NOT NULL,
  value      JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (did_hash, key)
);
CREATE INDEX IF NOT EXISTS user_state_did_idx ON user_state (did_hash);
