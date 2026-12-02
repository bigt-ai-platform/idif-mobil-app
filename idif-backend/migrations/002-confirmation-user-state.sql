-- Confirmation backoff, server-backed preferences and account-export support.
--
-- 001 is already applied on existing deployments, so schema changes that must
-- reach those databases live here as well. 001 keeps the same definitions for
-- fresh installs.

ALTER TABLE idif_records ADD COLUMN IF NOT EXISTS confirmation_attempts INTEGER NOT NULL DEFAULT 0;
ALTER TABLE idif_records ADD COLUMN IF NOT EXISTS confirmation_next_attempt_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idif_records_confirmation_idx ON idif_records (chain_status, confirmation_next_attempt_at, ts);

CREATE TABLE IF NOT EXISTS user_state (
  did_hash   CHAR(64) NOT NULL,
  did        TEXT NOT NULL,
  key        TEXT NOT NULL,
  value      JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (did_hash, key)
);
CREATE INDEX IF NOT EXISTS user_state_did_idx ON user_state (did_hash);
