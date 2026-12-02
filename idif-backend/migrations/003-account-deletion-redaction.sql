-- Account deletion redaction and privacy hardening.
--
-- 001 already created account_deletions with the plain DID for support. A
-- deletion request must not keep that identifier, and a replay from
-- idif_records must not bring back payloads that still mention the account.
ALTER TABLE idif_records ADD COLUMN IF NOT EXISTS redacted_at TIMESTAMPTZ;

ALTER TABLE account_deletions
  ADD COLUMN IF NOT EXISTS redacted_records INTEGER NOT NULL DEFAULT 0;
ALTER TABLE account_deletions
  DROP COLUMN IF EXISTS did;

CREATE INDEX IF NOT EXISTS idif_records_redacted_idx
  ON idif_records (redacted_at)
  WHERE redacted_at IS NOT NULL;
