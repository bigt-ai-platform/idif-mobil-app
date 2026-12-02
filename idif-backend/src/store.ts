/**
 * IDIF projection store.
 *
 * Accepted signed records are appended to `idif.idif_records` (audit + replay)
 * and folded into the rebuildable projection tables. The SQL mirrors the
 * pre-removal dai projections, but lives in the IDIF-owned `idif` schema.
 */
import type pg from 'pg';
import { randomBytes } from 'node:crypto';
import { ChainFundingError, type ChainSubmitter } from './chain.ts';
import type { CrashReportInput } from './crash.ts';
import { anchorPayload } from './anchor.ts';
import { platformPriceBig, type BillingPeriod } from './pricing.ts';
import type { PaymentVerifier } from './payments.ts';
import {
  hashDid,
  sha256Hex,
  validateEvent,
  type ChainEvent,
  type SocialRecord,
} from './records.ts';

type Row = Record<string, any>;

const number = (value: unknown, fallback = 0): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;

const text = (value: unknown, fallback: string | null = null): string | null =>
  typeof value === 'string' ? value : fallback;

/** Replace a deleted DID everywhere in a stored record payload. */
function redactDid(value: unknown, did: string): unknown {
  if (typeof value === 'string') return value.split(did).join('[deleted]');
  if (Array.isArray(value)) {
    return value
      .filter((entry) => entry !== did)
      .map((entry) => redactDid(entry, did));
  }
  if (value && typeof value === 'object') {
    const result: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      result[key.split(did).join('[deleted]')] = redactDid(entry, did);
    }
    return result;
  }
  return value;
}

export interface ApplyResult {
  applied: boolean;
  reason?: string;
  txid?: string;
  status?: 'pending' | 'confirmed';
  chainTxid?: string;
}

export class IdifStore {
  private readonly pool: pg.Pool;
  private readonly autoConfirm: boolean;
  private readonly kycIssuer: string;
  private readonly chain: ChainSubmitter | null;
  private readonly payments: PaymentVerifier | null;
  private readonly requireChainConfirmation: boolean;
  private anchoring = false;
  private anchorTimer: ReturnType<typeof setInterval> | null = null;
  private confirming = false;
  private confirmationTimer: ReturnType<typeof setInterval> | null = null;
  private settling = false;
  private settlementTimer: ReturnType<typeof setInterval> | null = null;

  constructor(
    pool: pg.Pool,
    options: {
      autoConfirm?: boolean;
      kycIssuer?: string;
      chain?: ChainSubmitter | null;
      payments?: PaymentVerifier | null;
      requireChainConfirmation?: boolean;
    } = {},
  ) {
    this.pool = pool;
    this.autoConfirm = options.autoConfirm === true;
    this.kycIssuer = options.kycIssuer ?? process.env.KYC_ISSUER ?? 'did:web:kyc.idif.local';
    this.chain = options.chain ?? null;
    this.payments = options.payments ?? null;
    this.requireChainConfirmation = options.requireChainConfirmation === true;
  }

  async apply(event: ChainEvent): Promise<ApplyResult> {
    const validated = validateEvent(event);
    if (!validated.ok) return { applied: false, reason: validated.error };
    const r = validated.record;

    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const existing = await client.query('SELECT 1 FROM idif_records WHERE txid=$1', [
        event.txid.toLowerCase(),
      ]);
      if ((existing.rowCount ?? 0) > 0) {
        await client.query('ROLLBACK');
        return { applied: false, reason: 'duplicate txid' };
      }

      // Record acceptance is independent of chain availability: the DB is the
      // app's source of truth and anchoring is an asynchronous audit step (see
      // anchorPending) so a slow/offline L1 never blocks or drops a write.
      await client.query(
        `INSERT INTO idif_records (txid, type, from_did, to_ref, ts, record, chain_status, confirmed_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
        [
          event.txid.toLowerCase(),
          r.type,
          r.from,
          r.to,
          r.ts,
          JSON.stringify(r),
          this.autoConfirm ? 'confirmed' : 'pending',
          this.autoConfirm ? new Date() : null,
        ],
      );
      const reason = this.autoConfirm
        ? await this.project(
            client,
            event.txid.toLowerCase(),
            r,
            validated.final,
            true,
          )
        : null;
      if (reason) {
        await client.query('ROLLBACK');
        return { applied: false, reason };
      }
      await client.query('COMMIT');
      return {
        applied: true,
        txid: event.txid.toLowerCase(),
        status: this.autoConfirm ? 'confirmed' : 'pending',
      };
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined);
      return {
        applied: false,
        reason: error instanceof Error ? error.message : String(error),
      };
    } finally {
      client.release();
    }
  }

  async confirm(txid: string): Promise<boolean> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const res = await client.query(
        `SELECT record, chain_status FROM idif_records WHERE txid=$1 FOR UPDATE`,
        [txid.toLowerCase()],
      );
      if ((res.rowCount ?? 0) === 0) {
        await client.query('ROLLBACK');
        return false;
      }
      if (res.rows[0].chain_status === 'confirmed') {
        await client.query('COMMIT');
        return true;
      }
      const record = res.rows[0].record as SocialRecord;
      const reason = await this.project(client, txid.toLowerCase(), record, true, true);
      if (reason) throw new Error(reason);
      await client.query(
        `UPDATE idif_records
            SET chain_status='confirmed', confirmed_at=now()
          WHERE txid=$1`,
        [txid.toLowerCase()],
      );
      await client.query('COMMIT');
      return true;
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Server-side confirmation service.
   *
   * Re-validates the stored signed record (shape + author signature) and only
   * then projects it. This replaces the unsafe `IDIF_AUTO_CONFIRM` shortcut: an
   * accepted event is not visible until this independent pass approves it.
   */
  async confirmValidatedPending(limit = 50): Promise<number> {
    if (this.confirming) return 0;
    this.confirming = true;
    let confirmed = 0;
    try {
      const pending = await this.pool.query(
        `SELECT txid, record, chain_confirmed_at, chain_skipped FROM idif_records
          WHERE chain_status='pending'
            AND (confirmation_next_attempt_at IS NULL
                 OR confirmation_next_attempt_at <= now())
          ORDER BY ts ASC, txid ASC
          LIMIT $1`,
        [limit],
      );
      for (const row of pending.rows) {
        const txid = String(row.txid);
        // A signed record is not final merely because it was accepted. When
        // chain confirmation is required, wait until the relay transaction
        // itself is CONFIRMED on L1-SOCIAL before projecting it. Records the
        // anchor policy deliberately keeps off-chain (anonymous pledges) are
        // the only exception: there is no transaction to wait for.
        if (
          this.requireChainConfirmation &&
          !row.chain_confirmed_at &&
          !row.chain_skipped
        ) {
          continue;
        }
        const validated = validateEvent({
          txid,
          memoKey: 'social.v1',
          memoValue: JSON.stringify(row.record),
          final: true,
        });
        if (!validated.ok) {
          // A record whose author signature or shape is invalid can never be
          // confirmed. Mark it rejected so it stops occupying the head of the
          // pending queue and cannot starve newer records.
          await this.pool.query(
            `UPDATE idif_records
                SET chain_status='rejected', chain_error=$2,
                    confirmation_attempts=confirmation_attempts+1
              WHERE txid=$1`,
            [txid, `confirmation rejected: ${validated.error}`.slice(0, 500)],
          );
          continue;
        }
        try {
          await this.confirm(txid);
          confirmed += 1;
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          // Transient failures stay pending, but back off so a poison row
          // cannot be retried on every pass and block newer records.
          await this.pool.query(
            `UPDATE idif_records
                SET chain_error=$2,
                    confirmation_attempts=confirmation_attempts+1,
                    confirmation_next_attempt_at=now()
                      + (LEAST(confirmation_attempts + 1, 60) * interval '1 minute')
              WHERE txid=$1`,
            [txid, `confirmation failed: ${message}`.slice(0, 500)],
          );
        }
      }
    } finally {
      this.confirming = false;
    }
    return confirmed;
  }

  /** Poll pending records and confirm the valid ones. */
  startConfirmationWorker(intervalMs = 4000): () => void {
    this.kickConfirmation();
    this.confirmationTimer = setInterval(
      () => this.kickConfirmation(),
      intervalMs,
    );
    this.confirmationTimer.unref?.();
    return () => {
      if (this.confirmationTimer) clearInterval(this.confirmationTimer);
      this.confirmationTimer = null;
    };
  }

  private kickConfirmation(): void {
    void this.confirmValidatedPending().catch((error) => {
      console.error('confirmation pass failed', error);
    });
  }

  /**
   * Anchor accepted records that have not reached L1-SOCIAL yet.
   *
   * Runs asynchronously (startAnchorWorker) so an offline or slow chain never
   * blocks API writes. Failures are recorded per row and retried on the next
   * pass; a poison row cannot block later rows because the pass continues.
   * Only one pass runs at a time, and one backend process should own the relay
   * key (concurrent relays could double-spend the funding UTXO).
   */
  async anchorPending(limit = 50, txids?: string[]): Promise<number> {
    if (!this.chain || this.anchoring) return 0;
    this.anchoring = true;
    let anchored = 0;
    try {
      const scoped = txids && txids.length > 0;
      const pending = await this.pool.query(
        `SELECT txid, record FROM idif_records
          WHERE chain_txid IS NULL AND chain_skipped=false
            AND chain_status IN ('pending','confirmed')
            ${scoped ? 'AND txid = ANY($2)' : ''}
          ORDER BY ts ASC, txid ASC
          LIMIT $1`,
        scoped ? [limit, txids] : [limit],
      );
      for (const row of pending.rows) {
        const payload = anchorPayload(row.record as SocialRecord);
        if (!payload.record) {
          await this.pool.query(
            `UPDATE idif_records
                SET chain_skipped=true, chain_error=$2,
                    chain_attempts=chain_attempts+1
              WHERE txid=$1`,
            [row.txid, payload.reason ?? 'not anchored'],
          );
          continue;
        }
        try {
          const chainTxid = await this.chain.submit(payload.record);
          await this.pool.query(
            `UPDATE idif_records
                SET chain_txid=$2, chain_anchored_at=now(), chain_confirmed_at=NULL,
                    chain_error=NULL, chain_attempts=chain_attempts+1,
                    chain_confirm_attempts=0
              WHERE txid=$1`,
            [row.txid, chainTxid],
          );
          anchored += 1;
        } catch (error) {
          // No confirmed UTXO: leave this row pending and end the pass. The
          // next tick retries after the block confirms the change output.
          if (error instanceof ChainFundingError) break;
          const message = error instanceof Error ? error.message : String(error);
          console.error(`chain anchor failed for ${row.txid}: ${message}`);
          await this.pool.query(
            `UPDATE idif_records
                SET chain_error=$2, chain_attempts=chain_attempts+1
              WHERE txid=$1`,
            [row.txid, message.slice(0, 500)],
          );
        }
      }
    } finally {
      this.anchoring = false;
    }
    return anchored;
  }

  /**
   * Advance submitted relay transactions to confirmed on L1-SOCIAL. Submission
   * alone is not finality: a tx can sit in a batch block, be dropped, or never
   * solidify. Only `CONFIRMED` updates `chain_confirmed_at`.
   */
  async confirmPending(limit = 50, txids?: string[]): Promise<number> {
    if (!this.chain || this.anchoring) return 0;
    this.anchoring = true;
    let confirmed = 0;
    try {
      const scoped = txids && txids.length > 0;
      const pending = await this.pool.query(
        `SELECT txid, chain_txid FROM idif_records
          WHERE chain_txid IS NOT NULL AND chain_confirmed_at IS NULL
            AND chain_skipped=false AND chain_confirm_attempts < 20
            ${scoped ? 'AND txid = ANY($2)' : ''}
          ORDER BY chain_anchored_at ASC NULLS LAST, txid ASC
          LIMIT $1`,
        scoped ? [limit, txids] : [limit],
      );
      for (const row of pending.rows) {
        try {
          const status = await this.chain.status(row.chain_txid);
          if (status === 'confirmed') {
            await this.pool.query(
              `UPDATE idif_records
                  SET chain_confirmed_at=now(), chain_error=NULL,
                      chain_confirm_attempts=chain_confirm_attempts+1
                WHERE txid=$1`,
              [row.txid],
            );
            confirmed += 1;
          } else if (status === 'unknown') {
            const attempts = await this.pool.query(
              `UPDATE idif_records
                  SET chain_confirm_attempts=chain_confirm_attempts+1,
                      chain_error=CASE WHEN chain_confirm_attempts + 1 >= 20
                        THEN 'transaction not found on L1-SOCIAL'
                        ELSE chain_error END
                WHERE txid=$1
                RETURNING chain_confirm_attempts`,
              [row.txid],
            );
            if ((attempts.rows[0]?.chain_confirm_attempts ?? 0) >= 20) {
              console.error(`chain tx ${row.chain_txid} never became visible on L1-SOCIAL`);
            }
          }
          // `pending` (MEMPOOL/BATCHED/IN_BLOCK/SOLID) keeps polling without
          // consuming the unknown-status retry budget.
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          console.error(`chain confirmation check failed for ${row.txid}: ${message}`);
        }
      }
    } finally {
      this.anchoring = false;
    }
    return confirmed;
  }

  /** Kick a work pass without making the caller wait for the chain. */
  private kickAnchor(): void {
    void (async () => {
      await this.anchorPending();
      await this.confirmPending();
    })().catch((error) => {
      console.error('chain anchor pass failed', error);
    });
  }

  /** Start periodic anchoring and recover rows left unanchored on restart. */
  startAnchorWorker(intervalMs = 3000): () => void {
    if (!this.chain) return () => undefined;
    this.kickAnchor();
    this.anchorTimer = setInterval(() => this.kickAnchor(), intervalMs);
    this.anchorTimer.unref?.();
    return () => {
      if (this.anchorTimer) clearInterval(this.anchorTimer);
      this.anchorTimer = null;
    };
  }

  async chainStatus(): Promise<{
    enabled: boolean;
    pending: number;
    awaitingConfirmation: number;
    submitted: number;
    confirmed: number;
    skipped: number;
    anchored: number;
    errors: number;
    lastError: string | null;
  }> {
    if (!this.chain) {
      return {
        enabled: false,
        pending: 0,
        awaitingConfirmation: 0,
        submitted: 0,
        confirmed: 0,
        skipped: 0,
        anchored: 0,
        errors: 0,
        lastError: null,
      };
    }
    const res = await this.pool.query(
      `SELECT
         COUNT(*) FILTER (WHERE chain_txid IS NULL AND chain_skipped=false
                            AND chain_status='confirmed')::int AS pending,
         COUNT(*) FILTER (WHERE chain_status='pending' AND chain_txid IS NULL
                            AND chain_skipped=false)::int AS awaiting_confirmation,
         COUNT(*) FILTER (WHERE chain_txid IS NOT NULL AND chain_confirmed_at IS NULL)::int AS submitted,
         COUNT(*) FILTER (WHERE chain_confirmed_at IS NOT NULL)::int AS confirmed,
         COUNT(*) FILTER (WHERE chain_skipped)::int AS skipped,
         COUNT(*) FILTER (WHERE chain_txid IS NOT NULL)::int AS anchored,
         COUNT(*) FILTER (WHERE chain_error IS NOT NULL AND chain_skipped=false
                            AND chain_confirmed_at IS NULL)::int AS errors,
         MAX(chain_error) FILTER (WHERE chain_error IS NOT NULL
                                  AND chain_skipped=false) AS last_error
       FROM idif_records`,
    );
    const row = res.rows[0] ?? {};
    return {
      enabled: true,
      pending: row.pending ?? 0,
      awaitingConfirmation: row.awaiting_confirmation ?? 0,
      submitted: row.submitted ?? 0,
      confirmed: row.confirmed ?? 0,
      skipped: row.skipped ?? 0,
      anchored: row.anchored ?? 0,
      errors: row.errors ?? 0,
      lastError: row.last_error ?? null,
    };
  }

  /** Persist one user content report for operator review. */
  async recordContentReport(input: {
    reporterDid: string;
    targetId: string;
    targetType: string;
    reason: string;
    details?: string | null;
  }): Promise<{ id: string }> {
    const result = await this.pool.query(
      `INSERT INTO content_reports
         (reporter_hash, reporter_did, target_id, target_type, reason, details)
       VALUES ($1,$2,$3,$4,$5,$6)
       RETURNING id`,
      [
        hashDid(input.reporterDid),
        input.reporterDid,
        input.targetId,
        input.targetType,
        input.reason,
        input.details ?? null,
      ],
    );
    return { id: String(result.rows[0]?.id ?? '') };
  }

  /** Operator view of content reports (newest first). */
  async contentReports(limit = 50): Promise<
    Array<{
      id: string;
      reporterDid: string;
      targetId: string;
      targetType: string;
      reason: string;
      details: string | null;
      status: string;
      createdAt: string;
    }>
  > {
    const bounded = Math.min(Math.max(Math.trunc(limit) || 50, 1), 200);
    const result = await this.pool.query(
      `SELECT id, reporter_did, target_id, target_type, reason, details, status, created_at
         FROM content_reports
        ORDER BY created_at DESC, id DESC
        LIMIT $1`,
      [bounded],
    );
    return result.rows.map((row) => ({
      id: String(row.id),
      reporterDid: row.reporter_did,
      targetId: row.target_id,
      targetType: row.target_type,
      reason: row.reason,
      details: row.details ?? null,
      status: row.status,
      createdAt: new Date(row.created_at).toISOString(),
    }));
  }

  /**
   * Delete the caller's projections and device tokens, then record a support
   * reference. Records authored by the DID are deleted from the raw audit
   * table, and records authored by others have the DID redacted so a replay
   * cannot resurrect the deleted account. The deletion log keeps only the DID
   * hash, never the plain DID.
   */
  async deleteAccount(did: string): Promise<{
    reference: string;
    removedProjects: number;
    removedIps: number;
    removedPush: number;
    redactedRecords: number;
  }> {
    const didHash = hashDid(did);
    const reference = `DEL-${Date.now().toString(36).toUpperCase()}-${randomBytes(4)
      .toString('hex')
      .toUpperCase()}`;
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const projects = await client.query('DELETE FROM projects WHERE owner_hash=$1', [didHash]);
      const ips = await client.query('DELETE FROM ip_assets WHERE owner_hash=$1', [didHash]);
      // Remove memberships and co-authorship from rows owned by someone else.
      // Otherwise `mine=1` would still surface the deleted DID.
      await client.query(
        'UPDATE projects SET roles = roles - $1::text WHERE roles ? $1::text',
        [did],
      );
      await client.query(
        'UPDATE ip_assets SET authors = authors - $1::text WHERE authors ? $1::text',
        [did],
      );
      await client.query('DELETE FROM ip_licenses WHERE licensor_hash=$1 OR licensee_hash=$1', [didHash]);
      await client.query('DELETE FROM ip_transfers WHERE from_hash=$1 OR to_hash=$1', [didHash]);
      await client.query('DELETE FROM worklogs WHERE contributor_hash=$1', [didHash]);
      await client.query('DELETE FROM project_applications WHERE applicant_hash=$1', [didHash]);
      await client.query('DELETE FROM subscriptions WHERE subscriber_hash=$1', [didHash]);
      await client.query('DELETE FROM kyc_sessions WHERE did_hash=$1', [didHash]);
      await client.query('DELETE FROM kyc_attestations WHERE owner_hash=$1', [didHash]);
      await client.query('DELETE FROM payment_requests WHERE issuer_hash=$1 OR payer_did=$2', [didHash, did]);
      // Campaigns are public under the owner's DID. Remove the campaign, its
      // updates/milestones, pledges and equity rows so deletion does not leave
      // the user's content discoverable by DID or campaign link.
      await client.query(
        `DELETE FROM campaign_updates
          WHERE campaign_id IN (SELECT campaign_id FROM campaigns WHERE owner_hash=$1)`,
        [didHash],
      );
      await client.query(
        `DELETE FROM campaign_milestones
          WHERE campaign_id IN (SELECT campaign_id FROM campaigns WHERE owner_hash=$1)`,
        [didHash],
      );
      await client.query(
        `DELETE FROM equity_distributions
          WHERE backer_hash=$1
             OR campaign_id IN (SELECT campaign_id FROM campaigns WHERE owner_hash=$2)`,
        [didHash, didHash],
      );
      await client.query(
        `DELETE FROM pledges
          WHERE backer_hash=$1
             OR campaign_id IN (SELECT campaign_id FROM campaigns WHERE owner_hash=$2)`,
        [didHash, didHash],
      );
      await client.query('DELETE FROM pledge_verifications WHERE backer_hash=$1', [didHash]);
      await client.query(
        `DELETE FROM equity_issuances
          WHERE campaign_id IN (SELECT campaign_id FROM campaigns WHERE owner_hash=$1)`,
        [didHash],
      );
      await client.query('DELETE FROM campaigns WHERE owner_hash=$1', [didHash]);
      await client.query(
        'DELETE FROM payouts WHERE payer_hash=$1 OR payee_hash=$2',
        [didHash, didHash],
      );
      await client.query('DELETE FROM payout_verifications WHERE payee_did=$1', [did]);
      await client.query('DELETE FROM user_state WHERE did_hash=$1', [didHash]);
      const push = await client.query('DELETE FROM push_tokens WHERE did_hash=$1', [didHash]);
      // The projection tables are rebuildable from idif_records. Delete the
      // user's own signed records and redact their DID from anyone else's
      // record so a replay cannot bring the deleted content back.
      await client.query('DELETE FROM idif_records WHERE from_did=$1', [did]);
      const referenced = await client.query(
        `SELECT txid, record FROM idif_records WHERE record::text LIKE $1`,
        [`%${did}%`],
      );
      for (const row of referenced.rows) {
        await client.query(
          `UPDATE idif_records
              SET record=$2, redacted_at=now(),
                  chain_error='author account deleted'
            WHERE txid=$1`,
          [row.txid, JSON.stringify(redactDid(row.record, did))],
        );
      }
      await client.query(
        `INSERT INTO account_deletions
           (reference, did_hash, removed_projects, removed_ips, removed_push,
            redacted_records)
         VALUES ($1,$2,$3,$4,$5,$6)`,
        [
          reference,
          didHash,
          projects.rowCount ?? 0,
          ips.rowCount ?? 0,
          push.rowCount ?? 0,
          referenced.rowCount ?? 0,
        ],
      );
      await client.query('COMMIT');
      return {
        reference,
        removedProjects: projects.rowCount ?? 0,
        removedIps: ips.rowCount ?? 0,
        removedPush: push.rowCount ?? 0,
        redactedRecords: referenced.rowCount ?? 0,
      };
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
  }

  /** Read one small user preference blob. */
  async getUserState(did: string, key: string): Promise<unknown | null> {
    const res = await this.pool.query(
      'SELECT value FROM user_state WHERE did_hash=$1 AND key=$2',
      [hashDid(did), key],
    );
    return (res.rowCount ?? 0) === 0 ? null : res.rows[0].value;
  }

  /** Upsert one small user preference blob and return the stored value. */
  async setUserState(did: string, key: string, value: unknown): Promise<unknown> {
    const res = await this.pool.query(
      `INSERT INTO user_state (did_hash, did, key, value)
       VALUES ($1,$2,$3,$4)
       ON CONFLICT (did_hash, key) DO UPDATE
         SET did=EXCLUDED.did, value=EXCLUDED.value, updated_at=now()
       RETURNING value`,
      [hashDid(did), did, key, JSON.stringify(value)],
    );
    return res.rows[0].value;
  }

  /** All preference blobs for one DID (used by the account export). */
  async userStateFor(did: string): Promise<Array<{ key: string; value: unknown; updatedAt: string }>> {
    const res = await this.pool.query(
      `SELECT key, value, updated_at FROM user_state
        WHERE did_hash=$1 ORDER BY key`,
      [hashDid(did)],
    );
    return res.rows.map((row) => ({
      key: String(row.key),
      value: row.value,
      updatedAt: new Date(row.updated_at).toISOString(),
    }));
  }

  /**
   * Server-side slice of the GDPR export. The app adds its local ledger cache
   * and settings; this covers rows that exist only in the backend.
   */
  async accountExport(did: string) {
    const [projects, ips, campaigns, pledges, subscriptions, userState] =
      await Promise.all([
        this.projectList({ ownerDid: did, limit: 200 }),
        this.ipList({ ownerDid: did, limit: 200 }),
        this.campaignList({ ownerDid: did, limit: 200 }),
        this.pledgesByBacker(did),
        this.subscriptions(did),
        this.userStateFor(did),
      ]);
    return {
      did,
      exportedAt: new Date().toISOString(),
      projects,
      ips,
      campaigns,
      pledges,
      subscriptions,
      userState,
    };
  }

  /** Persist one validated mobile crash report. */  async recordCrashReport(report: CrashReportInput): Promise<{ id: string }> {
    const result = await this.pool.query(
      `INSERT INTO crash_reports
         (message, stack, component_stack, source, client_ts, app_version, build, platform, app_env)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       RETURNING id`,
      [
        report.message,
        report.stack,
        report.componentStack,
        report.source,
        report.ts,
        report.appVersion,
        report.build,
        report.platform,
        report.appEnv,
      ],
    );
    return { id: String(result.rows[0]?.id ?? '') };
  }

  /** Operator view of recent crash reports (newest first). */
  async crashReports(limit = 50): Promise<
    Array<
      CrashReportInput & {
        id: string;
        receivedAt: string;
      }
    >
  > {
    const bounded = Math.min(Math.max(Math.trunc(limit) || 50, 1), 200);
    const result = await this.pool.query(
      `SELECT id, message, stack, component_stack, source, client_ts,
              app_version, build, platform, app_env, received_at
         FROM crash_reports
        ORDER BY received_at DESC, id DESC
        LIMIT $1`,
      [bounded],
    );
    return result.rows.map((row) => ({
      id: String(row.id),
      message: row.message,
      stack: row.stack ?? null,
      componentStack: row.component_stack ?? null,
      source: row.source,
      ts: new Date(row.client_ts).toISOString(),
      appVersion: row.app_version,
      build: row.build ?? null,
      platform: row.platform,
      appEnv: row.app_env,
      receivedAt: new Date(row.received_at).toISOString(),
    }));
  }

  private async project(
    q: pg.PoolClient,
    txid: string,
    r: SocialRecord,
    final: boolean,
    confirmed: boolean,
  ): Promise<string | null> {
    if (!final) return null; // projection applies on finality, like dai
    const fromHash = hashDid(r.from);
    const ts = new Date(r.ts);

    switch (r.type) {
      case 'social.ip-register': {
        const currentOwner = await this.ipOwner(q, r.to);
        if (currentOwner && currentOwner !== r.from) {
          return 'IP already owned by another did';
        }
        const values = [
          r.to,
          fromHash,
          r.from,
          String(r.ipKind),
          String(r.title ?? ''),
          text(r.docCid),
          text(r.docHash),
          text(r.abstractCid),
          JSON.stringify(r.authors ?? []),
          text(r.license),
          JSON.stringify(r.jurisdictions ?? []),
          confirmed ? text(r.status, 'registered') : 'pending',
          txid,
          ts,
        ];
        if (!currentOwner) {
          const inserted = await q.query(
            `INSERT INTO ip_assets (ip_id, owner_hash, owner_did, ip_kind, title, doc_cid, doc_hash, abstract_cid, authors, license, jurisdictions, status, txid, ts)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
             ON CONFLICT (ip_id) DO NOTHING
             RETURNING ip_id`,
            values,
          );
          if ((inserted.rowCount ?? 0) === 0) {
            const winner = await this.ipOwner(q, r.to);
            if (winner !== r.from) return 'IP already owned by another did';
            await q.query(
              `UPDATE ip_assets SET title=$2, ip_kind=$3, doc_cid=$4, doc_hash=$5,
                      abstract_cid=$6, authors=$7, license=$8, jurisdictions=$9,
                      status=$10, txid=$11, ts=$12,
                      owner_hash=$13, owner_did=$14
                WHERE ip_id=$1`,
              [
                r.to,
                String(r.title ?? ''),
                String(r.ipKind),
                text(r.docCid),
                text(r.docHash),
                text(r.abstractCid),
                JSON.stringify(r.authors ?? []),
                text(r.license),
                JSON.stringify(r.jurisdictions ?? []),
                confirmed ? text(r.status, 'registered') : 'pending',
                txid,
                ts,
                fromHash,
                r.from,
              ],
            );
          }
        } else {
          await q.query(
            `UPDATE ip_assets SET title=$2, ip_kind=$3, doc_cid=$4, doc_hash=$5,
                    abstract_cid=$6, authors=$7, license=$8, jurisdictions=$9,
                    status=$10, txid=$11, ts=$12,
                    owner_hash=$13, owner_did=$14
              WHERE ip_id=$1`,
            [
              r.to,
              String(r.title ?? ''),
              String(r.ipKind),
              text(r.docCid),
              text(r.docHash),
              text(r.abstractCid),
              JSON.stringify(r.authors ?? []),
              text(r.license),
              JSON.stringify(r.jurisdictions ?? []),
              confirmed ? text(r.status, 'registered') : 'pending',
              txid,
              ts,
              fromHash,
              r.from,
            ],
          );
        }
        return null;
      }

      case 'social.ip-license': {
        const owner = await this.ipOwner(q, r.to);
        if (!owner) return 'unknown IP';
        if (owner !== r.from) return 'only the current IP owner may grant or revoke a license';
        await q.query(
          `INSERT INTO ip_licenses (ip_id, licensor_hash, licensor_did, licensee_hash, licensee_did, terms_cid, scope, royalty, exclusive, status, txid, ts)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
           ON CONFLICT (ip_id, licensee_hash) DO UPDATE
             SET licensor_hash=EXCLUDED.licensor_hash, licensor_did=EXCLUDED.licensor_did,
                 terms_cid=EXCLUDED.terms_cid, scope=EXCLUDED.scope,
                 royalty=EXCLUDED.royalty, exclusive=EXCLUDED.exclusive,
                 status=EXCLUDED.status, txid=EXCLUDED.txid, ts=EXCLUDED.ts`,
          [
            r.to,
            fromHash,
            r.from,
            hashDid(String(r.licensee)),
            String(r.licensee),
            text(r.termsCid),
            text(r.scope),
            r.royalty ?? null,
            r.exclusive === true,
            text(r.status, 'active'),
            txid,
            ts,
          ],
        );
        return null;
      }

      case 'social.ip-transfer': {
        const owner = await this.ipOwner(q, r.to);
        if (!owner) return 'unknown IP';
        if (owner !== r.from) return 'only the current IP owner may transfer';
        await q.query(
          `INSERT INTO ip_transfers (ip_id, from_hash, from_did, to_hash, to_did, txid, ts)
           VALUES ($1,$2,$3,$4,$5,$6,$7)
           ON CONFLICT (ip_id) DO UPDATE
             SET from_hash=EXCLUDED.from_hash, from_did=EXCLUDED.from_did,
                 to_hash=EXCLUDED.to_hash, to_did=EXCLUDED.to_did,
                 txid=EXCLUDED.txid, ts=EXCLUDED.ts`,
          [r.to, fromHash, r.from, hashDid(String(r.newOwner)), String(r.newOwner), txid, ts],
        );
        return null;
      }

      case 'social.project': {
        const prior = await q.query('SELECT owner_did FROM projects WHERE project_id=$1', [r.to]);
        if ((prior.rowCount ?? 0) > 0 && prior.rows[0].owner_did !== r.from) {
          return 'project already owned by another did';
        }
        await q.query(
          `INSERT INTO projects (project_id, owner_hash, owner_did, title, stage, summary_cid, ip_id, roles, visibility, status, txid, ts)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
           ON CONFLICT (project_id) DO UPDATE
             SET title=EXCLUDED.title, stage=EXCLUDED.stage,
                 summary_cid=EXCLUDED.summary_cid, ip_id=EXCLUDED.ip_id,
                 roles=EXCLUDED.roles, visibility=EXCLUDED.visibility,
                 status=EXCLUDED.status, txid=EXCLUDED.txid, ts=EXCLUDED.ts`,
          [
            r.to,
            fromHash,
            r.from,
            String(r.title ?? ''),
            text(r.stage),
            text(r.summaryCid),
            text(r.ipId),
            JSON.stringify(r.roles ?? {}),
            ['private', 'invite', 'public'].includes(String(r.visibility))
              ? String(r.visibility)
              : 'private',
            text(r.status, 'active'),
            txid,
            ts,
          ],
        );
        return null;
      }

      case 'social.project-application': {
        const project = await q.query('SELECT owner_did, roles FROM projects WHERE project_id=$1', [r.to]);
        if ((project.rowCount ?? 0) === 0) return 'unknown project';
        const status = String(r.status ?? 'applied');
        if (status === 'applied' || status === 'withdrawn') {
          if (r.toDid !== r.from) return 'only the applicant may apply or withdraw';
        } else if (project.rows[0].owner_did !== r.from) {
          return 'only the project owner may resolve an application';
        }
        await q.query(
          `INSERT INTO project_applications (project_id, applicant_hash, applicant_did, apply_role, description, status, txid, ts)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
           ON CONFLICT (project_id, applicant_hash) DO UPDATE
             SET apply_role=EXCLUDED.apply_role, description=EXCLUDED.description,
                 status=EXCLUDED.status, txid=EXCLUDED.txid, ts=EXCLUDED.ts`,
          [
            r.to,
            hashDid(String(r.toDid)),
            String(r.toDid),
            text(r.applyRole),
            text(r.description),
            status,
            txid,
            ts,
          ],
        );
        return null;
      }

      case 'social.worklog': {
        const project = await q.query('SELECT owner_did, roles FROM projects WHERE project_id=$1', [r.to]);
        if ((project.rowCount ?? 0) === 0) return 'unknown project';
        const roles = (project.rows[0].roles ?? {}) as Record<string, string>;
        const membership = await q.query(
          `SELECT 1 FROM project_applications WHERE project_id=$1 AND applicant_hash=$2 AND status='accepted'`,
          [r.to, fromHash],
        );
        const allowed =
          project.rows[0].owner_did === r.from ||
          Object.prototype.hasOwnProperty.call(roles, r.from) ||
          (membership.rowCount ?? 0) > 0;
        if (!allowed) return 'only project members may log work';
        await q.query(
          `INSERT INTO worklogs (id, project_id, contributor_hash, contributor_did, hours, description, period_start, period_end, status, txid, ts)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
           ON CONFLICT (id) DO UPDATE
             SET hours=EXCLUDED.hours, description=EXCLUDED.description,
                 period_start=EXCLUDED.period_start, period_end=EXCLUDED.period_end,
                 status=EXCLUDED.status, txid=EXCLUDED.txid, ts=EXCLUDED.ts`,
          [
            txid,
            r.to,
            fromHash,
            r.from,
            number(r.hours),
            text(r.description),
            text(r.periodStart),
            text(r.periodEnd),
            text(r.status, 'submitted'),
            txid,
            ts,
          ],
        );
        return null;
      }

      case 'social.payout': {
        const project = await q.query('SELECT owner_did FROM projects WHERE project_id=$1', [r.to]);
        if ((project.rowCount ?? 0) === 0) return 'unknown project';
        if (project.rows[0].owner_did !== r.from) return 'only the project owner may record payouts';
        await q.query(
          `INSERT INTO payouts (id, project_id, payer_hash, payer_did, payee_hash, payee_did, amount, currency, tx_ref, worklog_ids, status, txid, ts)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
           ON CONFLICT (id) DO UPDATE
             SET amount=EXCLUDED.amount, currency=EXCLUDED.currency,
                 tx_ref=EXCLUDED.tx_ref, worklog_ids=EXCLUDED.worklog_ids,
                 status=EXCLUDED.status, txid=EXCLUDED.txid, ts=EXCLUDED.ts`,
          [
            txid,
            r.to,
            fromHash,
            r.from,
            hashDid(String(r.toDid)),
            String(r.toDid),
            number(r.amount),
            text(r.currency, 'BIG'),
            text(r.txRef),
            JSON.stringify(r.worklogIds ?? []),
            'recorded',
            txid,
            ts,
          ],
        );
        return null;
      }

      case 'social.payment-request': {
        const invoice = await q.query(
          `INSERT INTO payment_requests (id, issuer_hash, issuer_did, payer_did, amount, currency, description, due, status, tx_ref, txid, ts)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
           ON CONFLICT (id) DO UPDATE
             SET payer_did=EXCLUDED.payer_did, amount=EXCLUDED.amount,
                 currency=EXCLUDED.currency, description=EXCLUDED.description,
                 due=EXCLUDED.due, status=EXCLUDED.status, tx_ref=EXCLUDED.tx_ref,
                 txid=EXCLUDED.txid, ts=EXCLUDED.ts
             WHERE payment_requests.issuer_did=EXCLUDED.issuer_did`,
          [
            r.to,
            fromHash,
            r.from,
            text(r.toDid),
            number(r.amount),
            text(r.currency, 'BIG'),
            text(r.description),
            text(r.due),
            text(r.status, 'open'),
            text(r.txRef),
            txid,
            ts,
          ],
        );
        return invoice.rowCount ? null : 'only the invoice issuer may update it';
      }

      case 'social.subscription-plan': {
        const plan = await q.query(
          `INSERT INTO subscription_plans (plan_id, publisher_hash, publisher_did, tier, price_monthly, price_yearly, currency, features_cid, status, txid, ts)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
           ON CONFLICT (plan_id) DO UPDATE
             SET tier=EXCLUDED.tier, price_monthly=EXCLUDED.price_monthly,
                 price_yearly=EXCLUDED.price_yearly, currency=EXCLUDED.currency,
                 features_cid=EXCLUDED.features_cid, status=EXCLUDED.status,
                 txid=EXCLUDED.txid, ts=EXCLUDED.ts
             WHERE subscription_plans.publisher_did=EXCLUDED.publisher_did`,
          [
            r.to,
            fromHash,
            r.from,
            String(r.tier ?? ''),
            number(r.priceMonthly),
            r.priceYearly ?? null,
            text(r.currency, 'BIG'),
            text(r.featuresCid),
            text(r.status, 'active'),
            txid,
            ts,
          ],
        );
        return plan.rowCount ? null : 'only the plan publisher may update it';
      }

      case 'social.subscription': {
        const receipt = await q.query(
          `SELECT billing_period, consumed_at FROM payment_verifications
            WHERE tx_ref=$1 AND did_hash=$2 AND plan_id=$3 AND status='verified'
              AND billing_period IS NOT NULL AND amount=price_big
            FOR UPDATE`,
          [text(r.txRef), fromHash, r.to],
        );
        if ((receipt.rowCount ?? 0) === 0) {
          return 'subscription payment not verified';
        }
        if (receipt.rows[0].consumed_at) {
          return 'subscription payment already consumed';
        }
        await q.query(
          `UPDATE payment_verifications
              SET consumed_at=now(), subscription_txid=$2
            WHERE tx_ref=$1`,
          [text(r.txRef), txid],
        );
        const days = receipt.rows[0].billing_period === 'yearly' ? 365 : 30;
        await q.query(
          `INSERT INTO subscriptions (plan_id, subscriber_hash, subscriber_did, period_end, tx_ref, status, txid, ts)
           VALUES ($1,$2,$3, (now() + $4::int * interval '1 day')::text,$5,$6,$7,$8)
           ON CONFLICT (plan_id, subscriber_hash) DO UPDATE
             SET period_end=(GREATEST(now(), subscriptions.period_end::timestamptz) + $4::int * interval '1 day')::text, tx_ref=EXCLUDED.tx_ref,
                 status=EXCLUDED.status, txid=EXCLUDED.txid, ts=EXCLUDED.ts`,
          [
            r.to,
            fromHash,
            r.from,
            days,
            text(r.txRef),
            'active',
            txid,
            ts,
          ],
        );
        return null;
      }

      case 'social.kyc-attestation': {
        const session = await q.query(
          `SELECT reference, tier, status, expires_at FROM kyc_sessions WHERE did_hash=$1`,
          [fromHash],
        );
        if ((session.rowCount ?? 0) === 0) return 'KYC not approved';
        const row = session.rows[0];
        if (row.status !== 'active') return 'KYC not approved';
        if (String(row.tier) !== String(r.tier)) return 'KYC tier mismatch';
        if (String(r.issuer) !== this.kycIssuer) return 'KYC issuer mismatch';
        const approvedUntil = Number(row.expires_at ?? 0);
        if (!approvedUntil || approvedUntil < Date.now()) return 'KYC approval expired';
        if (number(r.expiresAt) !== approvedUntil) return 'KYC expiry does not match the approved session';
        const expectedHash = sha256Hex(`${r.from}:${row.tier}:${row.reference}`);
        if (String(r.attestationHash) !== expectedHash) return 'KYC attestation hash mismatch';
        await q.query(
          `INSERT INTO kyc_attestations (owner_hash, owner_did, tier, issuer, expires_at, attestation_hash, status, txid, ts)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
           ON CONFLICT (owner_hash) DO UPDATE
             SET tier=EXCLUDED.tier, issuer=EXCLUDED.issuer,
                 expires_at=EXCLUDED.expires_at, attestation_hash=EXCLUDED.attestation_hash,
                 status=EXCLUDED.status, txid=EXCLUDED.txid, ts=EXCLUDED.ts`,
          [
            fromHash,
            r.from,
            String(r.tier ?? ''),
            String(r.issuer ?? ''),
            number(r.expiresAt),
            String(r.attestationHash ?? ''),
            text(r.status, 'active'),
            txid,
            ts,
          ],
        );
        return null;
      }

      case 'social.campaign': {
        // Serialize edits with issuance creation. An issuance locks this row
        // while it validates the signed terms; an edit here either commits
        // before that validation or sees the issuance row and is rejected.
        const prior = await q.query(
          `SELECT c.owner_did, c.campaign_model, c.goal, c.currency, c.summary_cid,
                  c.token_id, c.deadline, e.campaign_id AS issuance_id
             FROM campaigns c
             LEFT JOIN equity_issuances e ON e.campaign_id=c.campaign_id
            WHERE c.campaign_id=$1
              FOR UPDATE OF c`,
          [r.to],
        );
        const existing = prior.rows[0];
        if (existing && existing.owner_did !== r.from) {
          return 'campaign already owned by another did';
        }
        const groupId = text(r.groupId);
        if (groupId) {
          const project = await q.query(
            'SELECT owner_did, roles FROM projects WHERE project_id=$1',
            [groupId],
          );
          if ((project.rowCount ?? 0) === 0) return 'unknown project';
          const roles = (project.rows[0].roles ?? {}) as Record<string, string>;
          if (
            project.rows[0].owner_did !== r.from &&
            !['owner', 'maintainer'].includes(String(roles[r.from] ?? ''))
          ) {
            return 'only project members may create a campaign';
          }
        }
        const effective = {
          model:
            r.campaignModel === undefined
              ? text(existing?.campaign_model, 'free')
              : String(r.campaignModel),
          goal:
            r.goal === undefined ? number(existing?.goal) : number(r.goal),
          currency:
            r.currency === undefined
              ? text(existing?.currency, 'BIG')
              : text(r.currency, 'BIG'),
          summaryCid:
            r.summaryCid === undefined
              ? text(existing?.summary_cid)
              : text(r.summaryCid),
          tokenId:
            r.tokenId === undefined
              ? text(existing?.token_id)
              : text(r.tokenId),
          deadline:
            r.deadline === undefined
              ? (existing?.deadline ?? null)
              : r.deadline,
        };
        if (existing?.issuance_id) {
          if (
            effective.model !== existing.campaign_model ||
            effective.goal !== Number(existing.goal) ||
            effective.currency !== existing.currency ||
            effective.summaryCid !== (existing.summary_cid ?? null) ||
            String(effective.tokenId ?? '').toLowerCase() !==
              String(existing.token_id ?? '').toLowerCase() ||
            (effective.deadline === null
              ? null
              : Number(effective.deadline)) !==
              (existing.deadline === null ? null : Number(existing.deadline))
          ) {
            return 'equity issuance terms are immutable; create a new campaign';
          }
        }
        await q.query(
          `INSERT INTO campaigns (campaign_id, owner_hash, owner_did, group_id, title, campaign_model, goal, currency, value_usd, token_id, deadline, summary_cid, ip_id, status, txid, ts)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
           ON CONFLICT (campaign_id) DO UPDATE
             SET group_id=EXCLUDED.group_id, title=EXCLUDED.title,
                 campaign_model=EXCLUDED.campaign_model, goal=EXCLUDED.goal,
                 currency=EXCLUDED.currency, value_usd=EXCLUDED.value_usd,
                 token_id=EXCLUDED.token_id, deadline=EXCLUDED.deadline,
                 summary_cid=EXCLUDED.summary_cid, ip_id=EXCLUDED.ip_id,
                 status=EXCLUDED.status, txid=EXCLUDED.txid, ts=EXCLUDED.ts`,
          [
            r.to,
            fromHash,
            r.from,
            text(r.groupId),
            String(r.title ?? ''),
            effective.model,
            effective.goal,
            effective.currency,
            r.valueUsd ?? null,
            effective.tokenId,
            effective.deadline,
            effective.summaryCid,
            text(r.ipId),
            text(r.status, 'open'),
            txid,
            ts,
          ],
        );
        return null;
      }

      case 'social.campaign-update': {
        const campaign = await q.query('SELECT owner_did FROM campaigns WHERE campaign_id=$1', [r.to]);
        if ((campaign.rowCount ?? 0) === 0) return 'unknown campaign';
        if (campaign.rows[0].owner_did !== r.from) return 'only the campaign owner may post updates';
        await q.query(
          `INSERT INTO campaign_updates (id, campaign_id, author_hash, author_did, body, cid, status, txid, ts)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
           ON CONFLICT (id) DO NOTHING`,
          [
            txid,
            r.to,
            fromHash,
            r.from,
            String(r.body ?? ''),
            text(r.cid),
            text(r.status),
            txid,
            ts,
          ],
        );
        if (typeof r.status === 'string') {
          await q.query('UPDATE campaigns SET status=$2 WHERE campaign_id=$1', [r.to, r.status]);
        }
        return null;
      }

      case 'social.campaign-milestone': {
        const campaign = await q.query('SELECT owner_did FROM campaigns WHERE campaign_id=$1', [r.to]);
        if ((campaign.rowCount ?? 0) === 0) return 'unknown campaign';
        if (campaign.rows[0].owner_did !== r.from) return 'only the campaign owner may set milestones';
        await q.query(
          `INSERT INTO campaign_milestones (campaign_id, idx, title, amount, currency, status, evidence_cid, tx_ref, txid, ts)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
           ON CONFLICT (campaign_id, idx) DO UPDATE
             SET title=EXCLUDED.title, amount=EXCLUDED.amount,
                 currency=EXCLUDED.currency, status=EXCLUDED.status,
                 evidence_cid=EXCLUDED.evidence_cid, tx_ref=EXCLUDED.tx_ref,
                 txid=EXCLUDED.txid, ts=EXCLUDED.ts`,
          [
            r.to,
            number(r.index),
            String(r.title ?? ''),
            number(r.amount),
            text(r.currency, 'BIG'),
            text(r.status, 'reached'),
            text(r.evidenceCid),
            text(r.txRef),
            txid,
            ts,
          ],
        );
        return null;
      }

      case 'social.pledge': {
        const campaign = await q.query(
          `SELECT c.owner_did, c.campaign_model, c.token_id,
                  e.approved_at, e.status AS issuance_status,
                  e.token_id AS issuance_token_id
             FROM campaigns c
             LEFT JOIN equity_issuances e ON e.campaign_id=c.campaign_id
            WHERE c.campaign_id=$1`,
          [r.to],
        );
        if ((campaign.rowCount ?? 0) === 0) return 'unknown campaign';
        const campaignModel = String(campaign.rows[0].campaign_model);
        const isEquity = ['public-equity', 'private-equity'].includes(campaignModel);
        if (
          isEquity &&
          (!campaign.rows[0].approved_at ||
            campaign.rows[0].issuance_status !== 'approved' ||
            String(campaign.rows[0].token_id ?? '').toLowerCase() !==
              String(campaign.rows[0].issuance_token_id ?? '').toLowerCase())
        ) {
          return 'equity token is not approved by the order chain';
        }
        if (isEquity) {
          const requiredTier = campaignModel === 'private-equity' ? 'accredited' : 'basic';
          const kyc = await q.query(
            `SELECT 1 FROM kyc_attestations
              WHERE owner_hash=$1 AND status='active' AND expires_at > $2
                AND (tier=$3 OR tier='accredited')`,
            [fromHash, Date.now(), requiredTier],
          );
          if ((kyc.rowCount ?? 0) === 0) {
            return `KYC ${requiredTier} attestation required for equity pledges`;
          }
        }
        await q.query(
          `INSERT INTO pledges (campaign_id, backer_hash, backer_did, amount, currency, tx_ref, anon, status, units, txid, ts)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
           ON CONFLICT (campaign_id, backer_hash) DO UPDATE
             SET amount=EXCLUDED.amount, currency=EXCLUDED.currency,
                 tx_ref=EXCLUDED.tx_ref, anon=EXCLUDED.anon,
                 status=EXCLUDED.status, units=EXCLUDED.units,
                 txid=EXCLUDED.txid, ts=EXCLUDED.ts`,
          [
            r.to,
            fromHash,
            r.from,
            number(r.amount),
            text(r.currency, 'BIG'),
            text(r.txRef),
            r.anon === true,
            'pending',
            r.units === undefined || r.units === null ? null : number(r.units),
            txid,
            ts,
          ],
        );
        return null;
      }

      case 'social.group-invite': {
        const groupId = String(r.groupId ?? '');
        const invitee = String(r.inviteeDid ?? r.to);
        const status = String(r.status ?? 'pending');
        const project = await q.query(
          'SELECT owner_did, roles FROM projects WHERE project_id=$1 FOR UPDATE',
          [groupId],
        );
        if ((project.rowCount ?? 0) === 0) return 'unknown project';
        const owner = String(project.rows[0].owner_did);
        const roles = (project.rows[0].roles ?? {}) as Record<string, string>;

        if (status === 'pending') {
          if (
            r.from !== owner &&
            !['owner', 'maintainer'].includes(String(roles[r.from] ?? ''))
          ) {
            return 'only project leads may invite';
          }
        } else if (r.from !== invitee) {
          return 'only the invitee may respond to an invitation';
        }

        if (status === 'accepted') {
          // Never trust the role claimed by the acceptance record. Reuse the
          // role from the pending invitation signed by the project lead.
          const pending = await q.query(
            `SELECT record FROM idif_records
              WHERE type='social.group-invite' AND to_ref=$1
                AND record->>'groupId'=$2 AND record->>'status'='pending'
              ORDER BY created_at DESC LIMIT 1`,
            [invitee, groupId],
          );
          if ((pending.rowCount ?? 0) === 0) return 'invitation not found';
          const invited = pending.rows[0].record as SocialRecord;
          roles[invitee] = String(invited.role ?? 'contributor');
          await q.query('UPDATE projects SET roles=$2 WHERE project_id=$1', [
            groupId,
            JSON.stringify(roles),
          ]);
        }
        return null;
      }

      case 'social.group-create':
        // Group state is already represented by the project row; keep the
        // record for audit/replay.
        return null;

      default:
        return `unsupported IDIF record type (${r.type})`;
    }
  }

  private async ipOwner(q: pg.PoolClient, ipId: string): Promise<string | null> {
    const asset = await q.query(
      'SELECT owner_did FROM ip_assets WHERE ip_id=$1 FOR UPDATE',
      [ipId],
    );
    const transfer = await q.query('SELECT to_did FROM ip_transfers WHERE ip_id=$1', [ipId]);
    if ((transfer.rowCount ?? 0) > 0) return transfer.rows[0].to_did;
    return (asset.rowCount ?? 0) > 0 ? asset.rows[0].owner_did : null;
  }

  // ── reads ────────────────────────────────────────────────────────────────

  async ipList({
    ownerDid,
    licensedDid,
    kind,
    q,
    docHash,
    limit,
  }: {
    ownerDid?: string;
    licensedDid?: string;
    kind?: string;
    q?: string;
    docHash?: string;
    limit: number;
  }) {
    const conds: string[] = [];
    const params: unknown[] = [];
    if (ownerDid) {
      params.push(hashDid(ownerDid));
      params.push(ownerDid);
      // "mine" means owned or co-authored. A co-author still needs the asset
      // on the phone even though the page is scoped to this DID.
      conds.push(
        `(owner_hash=$${params.length - 1} OR authors ? $${params.length})`,
      );
    }
    if (licensedDid) {
      params.push(licensedDid);
      conds.push(
        `EXISTS (
           SELECT 1 FROM ip_licenses l
            WHERE l.ip_id=a.ip_id AND l.licensee_did=$${params.length}
              AND l.status='active'
         )`,
      );
    }
    if (kind) {
      params.push(kind);
      conds.push(`ip_kind=$${params.length}`);
    }
    if (q) {
      params.push(`%${q}%`);
      conds.push(`(title ILIKE $${params.length} OR license ILIKE $${params.length})`);
    }
    if (docHash) {
      params.push(docHash.toLowerCase());
      conds.push(`doc_hash=$${params.length}`);
    }
    const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
    const res = await this.pool.query(
      `SELECT a.*, r.confirmed_at, r.chain_txid, r.chain_confirmed_at,
              EXTRACT(EPOCH FROM a.ts)*1000 AS ts
         FROM ip_assets a JOIN idif_records r ON r.txid=a.txid AND r.to_ref=a.ip_id
           AND r.type='social.ip-register' AND r.chain_status='confirmed' AND r.confirmed_at IS NOT NULL
         ${where} ORDER BY a.ts DESC LIMIT ${limit}`,
      params,
    );
    return res.rows.map(ipAssetRow);
  }

  async ipDetail(ipId: string) {
    const asset = await this.pool.query(
      `SELECT a.*, r.confirmed_at, r.chain_txid, r.chain_confirmed_at,
              EXTRACT(EPOCH FROM a.ts)*1000 AS ts
         FROM ip_assets a JOIN idif_records r ON r.txid=a.txid AND r.to_ref=a.ip_id
           AND r.type='social.ip-register' AND r.chain_status='confirmed' AND r.confirmed_at IS NOT NULL
         WHERE ip_id=$1`,
      [ipId],
    );
    if ((asset.rowCount ?? 0) === 0) return null;
    const licenses = await this.pool.query(
      `SELECT ip_id, licensor_did, licensee_did, terms_cid, scope, royalty, exclusive, status, txid, EXTRACT(EPOCH FROM ts)*1000 AS ts
         FROM ip_licenses WHERE ip_id=$1 ORDER BY ts DESC`,
      [ipId],
    );
    const transfer = await this.pool.query(
      `SELECT ip_id, from_did, to_did, txid, EXTRACT(EPOCH FROM ts)*1000 AS ts FROM ip_transfers WHERE ip_id=$1`,
      [ipId],
    );
    return {
      asset: ipAssetRow(asset.rows[0]),
      licenses: licenses.rows.map(ipLicenseRow),
      transfer: (transfer.rowCount ?? 0) > 0 ? ipTransferRow(transfer.rows[0]) : null,
    };
  }

  /** Pending group invitations addressed to one DID, newest first. */
  async invitesFor(did: string): Promise<
    Array<{ txid: string; record: SocialRecord; ts: number }>
  > {
    const res = await this.pool.query(
      `SELECT i.txid, i.record, EXTRACT(EPOCH FROM i.created_at)*1000 AS ts
         FROM idif_records i
        WHERE i.type='social.group-invite'
          AND i.to_ref=$1
          AND i.record->>'status'='pending'
          AND NOT EXISTS (
            SELECT 1 FROM idif_records x
             WHERE x.type='social.group-invite'
               AND x.from_did=$1
               AND x.record->>'groupId'=i.record->>'groupId'
               AND x.record->>'status' IN ('accepted','declined')
               AND x.created_at > i.created_at
          )
        ORDER BY i.created_at DESC LIMIT 50`,
      [did],
    );
    return res.rows.map((row) => ({
      txid: row.txid,
      record: row.record as SocialRecord,
      ts: Number(row.ts),
    }));
  }

  async projectList({
    ownerDid,
    viewerDid,
    q,
    limit,
  }: {
    ownerDid?: string;
    viewerDid?: string;
    q?: string;
    limit: number;
  }) {
    const conds: string[] = [];
    const params: unknown[] = [];
    if (ownerDid) {
      params.push(hashDid(ownerDid));
      params.push(ownerDid);
      // "mine" means owned or a project member. Filtering only on owner_hash
      // silently dropped collaborations from the mobile projection cache.
      conds.push(
        `(owner_hash=$${params.length - 1} OR roles ? $${params.length})`,
      );
    }
    if (viewerDid) {
      params.push(hashDid(viewerDid));
      params.push(viewerDid);
      conds.push(
        `(visibility='public' OR owner_hash=$${params.length - 1} OR roles ? $${params.length})`,
      );
    } else if (!ownerDid) {
      conds.push(`visibility='public'`);
    }
    if (q) {
      params.push(`%${q}%`);
      conds.push(`title ILIKE $${params.length}`);
    }
    const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
    const res = await this.pool.query(
      `SELECT project_id, owner_did, title, stage, summary_cid, ip_id, roles, visibility, status, txid, EXTRACT(EPOCH FROM ts)*1000 AS ts
         FROM projects ${where} ORDER BY ts DESC LIMIT ${limit}`,
      params,
    );
    return res.rows.map(projectRow);
  }

  async projectAdmin(projectId: string, did: string): Promise<boolean> {
    const res = await this.pool.query(
      'SELECT owner_did, roles FROM projects WHERE project_id=$1',
      [projectId],
    );
    if ((res.rowCount ?? 0) === 0) return false;
    const row = res.rows[0];
    if (row.owner_did === did) return true;
    const role = (row.roles ?? {})[did];
    return role === 'owner' || role === 'maintainer';
  }

  async projectDetail(projectId: string, viewerDid?: string) {
    const project = await this.pool.query(
      `SELECT project_id, owner_did, title, stage, summary_cid, ip_id, roles, visibility, status, txid, EXTRACT(EPOCH FROM ts)*1000 AS ts
         FROM projects WHERE project_id=$1`,
      [projectId],
    );
    if ((project.rowCount ?? 0) === 0) return null;
    const row = project.rows[0];
    const roles = (row.roles ?? {}) as Record<string, string>;
    const visible =
      row.visibility === 'public' ||
      row.owner_did === viewerDid ||
      (viewerDid !== undefined && Object.prototype.hasOwnProperty.call(roles, viewerDid));
    if (!visible) return null;
    const worklogs = await this.pool.query(
      `SELECT id, project_id, contributor_did, hours, description, period_start, period_end, status, EXTRACT(EPOCH FROM ts)*1000 AS ts
         FROM worklogs WHERE project_id=$1 ORDER BY ts DESC`,
      [projectId],
    );
    const payouts = await this.pool.query(
      `SELECT id, project_id, payer_did, payee_did, amount, currency, tx_ref, worklog_ids, status,
              EXTRACT(EPOCH FROM settled_at)*1000 AS settled_at, matched_amount, EXTRACT(EPOCH FROM ts)*1000 AS ts
         FROM payouts WHERE project_id=$1 ORDER BY ts DESC`,
      [projectId],
    );
    const admin = viewerDid && (viewerDid === row.owner_did || ['owner', 'maintainer'].includes(roles[viewerDid]));
    const applications = viewerDid ? await this.projectApplications({ projectId, applicantDid: admin ? undefined : viewerDid }) : [];
    return {
      project: projectRow(project.rows[0]),
      worklogs: worklogs.rows.map(worklogRow),
      payouts: payouts.rows.map(payoutRow),
      applications,
    };
  }

  async projectApplications(opts: { projectId?: string; applicantDid?: string }) {
    const params: unknown[] = [];
    const where: string[] = [];
    if (opts.projectId) {
      params.push(opts.projectId);
      where.push(`project_id=$${params.length}`);
    }
    if (opts.applicantDid) {
      params.push(hashDid(opts.applicantDid));
      where.push(`applicant_hash=$${params.length}`);
    }
    if (!where.length) return [];
    const res = await this.pool.query(
      `SELECT project_id, applicant_did, apply_role, description, status, EXTRACT(EPOCH FROM ts)*1000 AS ts
         FROM project_applications WHERE ${where.join(' AND ')} ORDER BY ts DESC LIMIT 200`,
      params,
    );
    return res.rows.map(projectApplicationRow);
  }

  async payoutById(id: string) {
    const res = await this.pool.query(
      `SELECT p.id, p.project_id, p.payer_did, p.payee_did, p.amount, p.currency, p.tx_ref, p.worklog_ids,
              p.status, EXTRACT(EPOCH FROM p.settled_at)*1000 AS settled_at, p.matched_amount,
              EXTRACT(EPOCH FROM p.ts)*1000 AS ts, v.verified_at, v.amount AS verified_amount
         FROM payouts p LEFT JOIN payout_verifications v ON v.txid=p.id WHERE p.id=$1`,
      [id],
    );
    if ((res.rowCount ?? 0) === 0) return null;
    const row = res.rows[0];
    return { ...payoutRow(row), status: row.verified_at ? 'settled' : 'recorded' };
  }

  /** Trusted settlement relay: only this path can mark a payout settled. */
  async settlePayout(input: { txid: string; amount: number; currency: string; payeeDid: string; txRef?: string }): Promise<boolean> {
    const payout = await this.payoutById(input.txid);
    if (!payout) return false;
    if (payout.amount !== input.amount || payout.currency !== input.currency || payout.payee !== input.payeeDid) return false;
    await this.pool.query(
      `INSERT INTO payout_verifications (txid, amount, currency, payee_did, tx_ref)
       VALUES ($1,$2,$3,$4,$5) ON CONFLICT (txid) DO UPDATE
         SET amount=EXCLUDED.amount, currency=EXCLUDED.currency,
             payee_did=EXCLUDED.payee_did, tx_ref=EXCLUDED.tx_ref, verified_at=now()`,
      [input.txid, input.amount, input.currency, input.payeeDid, input.txRef ?? null],
    );
    await this.pool.query(
      `UPDATE payouts SET status='settled', settled_at=now(), matched_amount=$2 WHERE id=$1`,
      [input.txid, String(input.amount)],
    );
    return true;
  }

  async settlePledge(input: {
    campaignId: string;
    backerDid: string;
    txRef: string;
    amount: number;
    currency: string;
    payeeDid: string;
  }): Promise<{ settled: boolean; reason?: string }> {
    const backerHash = hashDid(input.backerDid);
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const campaign = await client.query(
        'SELECT owner_did FROM campaigns WHERE campaign_id=$1',
        [input.campaignId],
      );
      if ((campaign.rowCount ?? 0) === 0) {
        await client.query('ROLLBACK');
        return { settled: false, reason: 'unknown campaign' };
      }
      if (campaign.rows[0].owner_did !== input.payeeDid) {
        await client.query('ROLLBACK');
        return { settled: false, reason: 'payee is not the campaign owner' };
      }
      const pledge = await client.query(
        `SELECT amount, currency, tx_ref, status FROM pledges
          WHERE campaign_id=$1 AND backer_hash=$2 FOR UPDATE`,
        [input.campaignId, backerHash],
      );
      if ((pledge.rowCount ?? 0) === 0) {
        await client.query('ROLLBACK');
        return { settled: false, reason: 'unknown pledge' };
      }
      const row = pledge.rows[0];
      if (row.status !== 'pending') {
        await client.query('ROLLBACK');
        return { settled: false, reason: `pledge is ${row.status}` };
      }
      if (Number(row.amount) !== input.amount) {
        await client.query('ROLLBACK');
        return { settled: false, reason: 'amount mismatch' };
      }
      if (String(row.currency).toUpperCase() !== input.currency.toUpperCase()) {
        await client.query('ROLLBACK');
        return { settled: false, reason: 'currency mismatch' };
      }
      if (!row.tx_ref) {
        await client.query('ROLLBACK');
        return { settled: false, reason: 'pledge has no transfer reference' };
      }
      if (row.tx_ref !== input.txRef) {
        await client.query('ROLLBACK');
        return { settled: false, reason: 'receipt does not match the pledge transfer' };
      }
      const receipt = await client.query(
        `INSERT INTO pledge_verifications
           (tx_ref, campaign_id, backer_hash, amount, currency, payee_did)
         VALUES ($1,$2,$3,$4,$5,$6)
         ON CONFLICT (tx_ref) DO NOTHING
         RETURNING tx_ref`,
        [input.txRef, input.campaignId, backerHash, input.amount, input.currency, input.payeeDid],
      );
      if ((receipt.rowCount ?? 0) === 0) {
        const existing = await client.query(
          `SELECT campaign_id, backer_hash, amount, currency
             FROM pledge_verifications WHERE tx_ref=$1`,
          [input.txRef],
        );
        const e = existing.rows[0];
        if (
          !e ||
          e.campaign_id !== input.campaignId ||
          e.backer_hash !== backerHash ||
          Number(e.amount) !== input.amount ||
          String(e.currency).toUpperCase() !== input.currency.toUpperCase()
        ) {
          await client.query('ROLLBACK');
          return { settled: false, reason: 'receipt already used for a different pledge' };
        }
      }
      await client.query(
        `UPDATE pledges
            SET status='settled', settled_at=now(), matched_amount=$3
          WHERE campaign_id=$1 AND backer_hash=$2`,
        [input.campaignId, backerHash, String(input.amount)],
      );
      await client.query('COMMIT');
      return { settled: true };
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Automatically settle confirmed pledges and payouts.
   *
   * The signed records only request a transfer. Settlement is therefore gated
   * on an external payment verifier checking that the referenced transfer
   * exists, to the correct payee, for the recorded amount and currency. The
   * verifier's answer is the trusted receipt; the store's own row is never
   * treated as proof. Without a configured verifier nothing is settled
   * automatically.
   */
  async settlePending(limit = 50): Promise<{ pledges: number; payouts: number }> {
    if (!this.payments || this.settling) return { pledges: 0, payouts: 0 };
    this.settling = true;
    let pledges = 0;
    let payouts = 0;
    try {
      const pendingPledges = await this.pool.query(
        `SELECT p.campaign_id, p.backer_did, p.tx_ref, p.amount, p.currency,
                c.owner_did
           FROM pledges p
           JOIN campaigns c ON c.campaign_id = p.campaign_id
           JOIN idif_records r ON r.txid = p.txid
            AND r.chain_status='confirmed' AND r.confirmed_at IS NOT NULL
          WHERE p.status='pending'
            AND p.tx_ref IS NOT NULL AND p.tx_ref <> ''
          ORDER BY p.ts ASC
          LIMIT $1`,
        [limit],
      );
      for (const row of pendingPledges.rows) {
        const verified = await this.payments.verify({
          kind: 'pledge',
          txRef: String(row.tx_ref),
          amount: Number(row.amount),
          currency: String(row.currency),
          payeeDid: String(row.owner_did),
          payerDid: String(row.backer_did),
        });
        if (!verified) continue;
        const result = await this.settlePledge({
          campaignId: String(row.campaign_id),
          backerDid: String(row.backer_did),
          txRef: String(row.tx_ref),
          amount: Number(row.amount),
          currency: String(row.currency),
          payeeDid: String(row.owner_did),
        });
        if (result.settled) pledges += 1;
      }

      const pendingPayouts = await this.pool.query(
        `SELECT p.id, p.amount, p.currency, p.payee_did, p.payer_did, p.tx_ref
           FROM payouts p
           JOIN idif_records r ON r.txid = p.txid
            AND r.chain_status='confirmed' AND r.confirmed_at IS NOT NULL
          WHERE p.status <> 'settled'
          ORDER BY p.ts ASC
          LIMIT $1`,
        [limit],
      );
      for (const row of pendingPayouts.rows) {
        const txRef = row.tx_ref ? String(row.tx_ref) : '';
        if (!txRef) continue;
        const verified = await this.payments.verify({
          kind: 'payout',
          txRef,
          amount: Number(row.amount),
          currency: String(row.currency),
          payeeDid: String(row.payee_did),
          payerDid: String(row.payer_did),
        });
        if (!verified) continue;
        const settled = await this.settlePayout({
          txid: String(row.id),
          amount: Number(row.amount),
          currency: String(row.currency),
          payeeDid: String(row.payee_did),
          txRef,
        });
        if (settled) payouts += 1;
      }
    } finally {
      this.settling = false;
    }
    return { pledges, payouts };
  }

  /** Poll confirmed requests and apply settlement without an operator call. */
  startSettlementWorker(intervalMs = 6000): () => void {
    const kick = () => {
      void this.settlePending().catch((error) => {
        console.error('settlement pass failed', error);
      });
    };
    kick();
    this.settlementTimer = setInterval(kick, intervalMs);
    this.settlementTimer.unref?.();
    return () => {
      if (this.settlementTimer) clearInterval(this.settlementTimer);
      this.settlementTimer = null;
    };
  }

  async paymentRequests(did: string, limit: number) {
    const res = await this.pool.query(
      `SELECT id, issuer_did, payer_did, amount, currency, description, due, status, tx_ref, txid, EXTRACT(EPOCH FROM ts)*1000 AS ts
         FROM payment_requests WHERE issuer_hash=$1 OR payer_did=$2 ORDER BY ts DESC LIMIT ${limit}`,
      [hashDid(did), did],
    );
    return res.rows.map(paymentRequestRow);
  }

  async subscriptionPlans(limit: number) {
    const res = await this.pool.query(
      `SELECT plan_id, publisher_did, tier, price_monthly, price_yearly, currency, features_cid, status, txid, EXTRACT(EPOCH FROM ts)*1000 AS ts
         FROM subscription_plans ORDER BY ts DESC LIMIT ${limit}`,
    );
    return res.rows.map(planRow);
  }

  async subscriptions(did: string) {
    const res = await this.pool.query(
      `SELECT s.plan_id, s.subscriber_did, s.period_end, s.tx_ref, s.status, p.billing_period,
              EXTRACT(EPOCH FROM s.ts)*1000 AS ts FROM subscriptions s
         LEFT JOIN payment_verifications p ON p.subscription_txid=s.txid AND p.tx_ref=s.tx_ref
         WHERE s.subscriber_hash=$1 ORDER BY s.ts DESC`,
      [hashDid(did)],
    );
    const now = Date.now();
    return res.rows.map((row) => {
      const sub = subscriptionRow(row);
      return {
        ...sub,
        active:
          sub.status === 'active' &&
          (!sub.periodEnd || Date.parse(sub.periodEnd) > now),
      };
    });
  }

  async kycAttestation(did: string) {
    const res = await this.pool.query(
      `SELECT owner_did, tier, issuer, expires_at, attestation_hash, status, txid, EXTRACT(EPOCH FROM ts)*1000 AS ts
         FROM kyc_attestations WHERE owner_hash=$1`,
      [hashDid(did)],
    );
    return (res.rowCount ?? 0) === 0 ? null : kycAttestationRow(res.rows[0]);
  }

  async beginEquityIssuance(input: {
    campaignId: string;
    tokenId: string;
    ownerDid: string;
    ownerPubkey: string;
    model: string;
    name: string;
    symbol: string;
    legalDocHash: string;
    totalUnits: number;
  }): Promise<{ issuance: EquityIssuance | null; conflict?: string }> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const campaign = await client.query(
        `SELECT owner_did, campaign_model, goal, summary_cid, title
           FROM campaigns WHERE campaign_id=$1 FOR UPDATE`,
        [input.campaignId],
      );
      if ((campaign.rowCount ?? 0) === 0) {
        await client.query('ROLLBACK');
        return { issuance: null, conflict: 'unknown campaign' };
      }
      const row = campaign.rows[0];
      const expectedUnits = Math.max(1, Math.round(Number(row.goal) * 2));
      const termsCid = text(row.summary_cid);
      const expectedTokenId = sha256Hex(
        `equity:${input.campaignId}:${input.ownerDid}`,
      );
      if (row.owner_did !== input.ownerDid) {
        await client.query('ROLLBACK');
        return { issuance: null, conflict: 'issuance owner does not match the campaign' };
      }
      if (String(row.campaign_model) !== input.model) {
        await client.query('ROLLBACK');
        return { issuance: null, conflict: 'issuance model does not match the campaign' };
      }
      if (expectedUnits !== input.totalUnits) {
        await client.query('ROLLBACK');
        return { issuance: null, conflict: 'issuance supply does not match the campaign goal' };
      }
      if (!termsCid || sha256Hex(`terms:${termsCid}`) !== input.legalDocHash) {
        await client.query('ROLLBACK');
        return { issuance: null, conflict: 'issuance legal document does not match the campaign terms' };
      }
      if (expectedTokenId !== input.tokenId) {
        await client.query('ROLLBACK');
        return { issuance: null, conflict: 'issuance token id does not match the campaign' };
      }

      const inserted = await client.query(
        `INSERT INTO equity_issuances
           (campaign_id, token_id, owner_did, owner_pubkey, model, name, symbol,
            legal_doc_hash, total_units)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
         ON CONFLICT (campaign_id) DO NOTHING
         RETURNING *`,
        [
          input.campaignId,
          input.tokenId,
          input.ownerDid,
          input.ownerPubkey,
          input.model,
          input.name,
          input.symbol,
          input.legalDocHash,
          input.totalUnits,
        ],
      );
      const issuanceRow =
        inserted.rows[0] ??
        (
          await client.query(
            'SELECT * FROM equity_issuances WHERE campaign_id=$1',
            [input.campaignId],
          )
        ).rows[0];
      if (!issuanceRow) {
        await client.query('ROLLBACK');
        return { issuance: null, conflict: 'could not persist issuance' };
      }
      if (
        issuanceRow.token_id !== input.tokenId ||
        issuanceRow.owner_did !== input.ownerDid ||
        issuanceRow.owner_pubkey !== input.ownerPubkey ||
        issuanceRow.legal_doc_hash !== input.legalDocHash ||
        Number(issuanceRow.total_units) !== input.totalUnits
      ) {
        await client.query('ROLLBACK');
        return { issuance: null, conflict: 'issuance terms do not match the existing request' };
      }
      await client.query(
        'UPDATE campaigns SET token_id=$2 WHERE campaign_id=$1',
        [input.campaignId, input.tokenId],
      );
      await client.query('COMMIT');
      return { issuance: equityIssuanceRow(issuanceRow) };
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined);
      return {
        issuance: null,
        conflict: error instanceof Error ? error.message : String(error),
      };
    } finally {
      client.release();
    }
  }

  /** Record a failed read-only lookup without disturbing an active claim. */
  async markEquityLookupFailure(campaignId: string, error: string): Promise<void> {
    await this.pool.query(
      `UPDATE equity_issuances
          SET status='failed', error=$2, updated_at=now()
        WHERE campaign_id=$1
          AND (submission_started_at IS NULL
               OR submission_started_at < now() - interval '2 minutes')`,
      [campaignId, error.slice(0, 500)],
    );
  }

  /** Persist a discovered pending proposal without stealing an active claim. */
  async noteEquityProposal(
    campaignId: string,
    txid: string,
    digest: string | null,
  ): Promise<void> {
    await this.pool.query(
      `UPDATE equity_issuances
          SET txid=COALESCE($2,txid),
              proposal_digest=COALESCE($3,proposal_digest),
              status=CASE
                WHEN submission_started_at IS NULL
                  OR submission_started_at < now() - interval '2 minutes'
                THEN 'submitted' ELSE status END,
              error='awaiting order domain co-signature',
              updated_at=now()
        WHERE campaign_id=$1`,
      [campaignId, txid, digest],
    );
  }

  /**
   * Atomically claim the one order-chain submission for a campaign. The caller
   * supplies the claim id, so a stale request can never release or overwrite a
   * newer request's submission. A claim older than two minutes may be retried
   * after a crash.
   */
  async claimEquitySubmission(
    campaignId: string,
    claimId: string,
  ): Promise<EquityIssuance | null> {
    const res = await this.pool.query(
      `UPDATE equity_issuances
          SET status='submitting', submission_claim=$2,
              submission_started_at=now(), updated_at=now()
        WHERE campaign_id=$1
          AND approved_at IS NULL
          AND (submission_started_at IS NULL
               OR submission_started_at < now() - interval '2 minutes')
        RETURNING *`,
      [campaignId, claimId],
    );
    return res.rows[0] ? equityIssuanceRow(res.rows[0]) : null;
  }

  async releaseEquitySubmission(campaignId: string, claimId: string): Promise<boolean> {
    const res = await this.pool.query(
      `UPDATE equity_issuances
          SET submission_started_at=NULL, submission_claim=NULL, updated_at=now()
        WHERE campaign_id=$1 AND submission_claim=$2`,
      [campaignId, claimId],
    );
    return (res.rowCount ?? 0) > 0;
  }

  async equityIssuance(campaignId: string): Promise<EquityIssuance | null> {
    const res = await this.pool.query(
      'SELECT * FROM equity_issuances WHERE campaign_id=$1',
      [campaignId],
    );
    return res.rows[0] ? equityIssuanceRow(res.rows[0]) : null;
  }

  async equityIssuanceByToken(tokenId: string): Promise<EquityIssuance | null> {
    const res = await this.pool.query(
      'SELECT * FROM equity_issuances WHERE token_id=$1',
      [tokenId],
    );
    return res.rows[0] ? equityIssuanceRow(res.rows[0]) : null;
  }

  /**
   * Record an operator-verified share delivery for one pledge. Distribution is
   * kept per backer so a later sale of already-delivered units cannot make the
   * original allocation look pending again.
   */
  async recordEquityDistribution(input: {
    tokenId: string;
    campaignId: string;
    backerDid: string;
    units: number;
    txid: string;
  }): Promise<{ ok: boolean; reason?: string }> {
    const issuance = await this.equityIssuanceByToken(input.tokenId);
    if (!issuance || issuance.campaignId !== input.campaignId || !issuance.approved) {
      return { ok: false, reason: 'equity issuance is not approved for this campaign' };
    }
    if (!Number.isSafeInteger(input.units) || input.units <= 0) {
      return { ok: false, reason: 'units must be a positive integer' };
    }
    const backerHash = hashDid(input.backerDid);
    const pledge = await this.pool.query(
      'SELECT units FROM pledges WHERE campaign_id=$1 AND backer_hash=$2',
      [input.campaignId, backerHash],
    );
    if ((pledge.rowCount ?? 0) === 0) {
      return { ok: false, reason: 'unknown pledge for this backer' };
    }
    const allocated = Number(pledge.rows[0].units ?? 0);
    const delivered = await this.pool.query(
      `SELECT COALESCE(SUM(units),0)::bigint AS units
         FROM equity_distributions
        WHERE campaign_id=$1 AND backer_hash=$2`,
      [input.campaignId, backerHash],
    );
    if (Number(delivered.rows[0]?.units ?? 0) + input.units > allocated) {
      return { ok: false, reason: 'distribution exceeds the pledge allocation' };
    }
    await this.pool.query(
      `INSERT INTO equity_distributions
         (txid, campaign_id, backer_hash, backer_did, units)
       VALUES ($1,$2,$3,$4,$5)
       ON CONFLICT (txid) DO NOTHING`,
      [
        input.txid,
        input.campaignId,
        backerHash,
        input.backerDid,
        input.units,
      ],
    );
    return { ok: true };
  }

  async updateEquityIssuance(
    campaignId: string,
    patch: {
      status?: string;
      txid?: string | null;
      genesisHash?: string | null;
      proposalDigest?: string | null;
      approved?: boolean;
      error?: string | null;
      claimId?: string;
    },
  ): Promise<boolean> {
    const res = await this.pool.query(
      `UPDATE equity_issuances
          SET status=COALESCE($2,status),
              txid=COALESCE($3,txid),
              genesis_hash=COALESCE($4,genesis_hash),
              proposal_digest=COALESCE($5,proposal_digest),
              error=$6,
              approved_at=CASE WHEN $7::boolean THEN now() ELSE approved_at END,
              submission_started_at=CASE WHEN $7::boolean THEN NULL ELSE submission_started_at END,
              submission_claim=CASE WHEN $7::boolean THEN NULL ELSE submission_claim END,
              updated_at=now()
        WHERE campaign_id=$1
          AND ($8::text IS NULL OR submission_claim=$8)
        RETURNING token_id`,
      [
        campaignId,
        patch.status ?? null,
        patch.txid ?? null,
        patch.genesisHash ?? null,
        patch.proposalDigest ?? null,
        patch.error ?? null,
        patch.approved === true,
        patch.claimId ?? null,
      ],
    );
    const tokenId = res.rows[0]?.token_id;
    if (tokenId) {
      await this.pool.query(
        'UPDATE campaigns SET token_id=$2 WHERE campaign_id=$1',
        [campaignId, tokenId],
      );
    }
    return (res.rowCount ?? 0) > 0;
  }

  /** Operator-verified mismatch closes funding again. */
  async clearEquityApproval(campaignId: string, error: string): Promise<void> {
    await this.pool.query(
      `UPDATE equity_issuances
          SET status='failed', approved_at=NULL, error=$2, updated_at=now()
        WHERE campaign_id=$1`,
      [campaignId, error.slice(0, 500)],
    );
  }

  async campaignList({ ownerDid, status, q, limit }: { ownerDid?: string; status?: string; q?: string; limit: number }) {
    const conds: string[] = [];
    const params: unknown[] = [];
    if (ownerDid) {
      params.push(hashDid(ownerDid));
      conds.push(`c.owner_hash=$${params.length}`);
    }
    if (status) {
      params.push(status);
      conds.push(`c.status=$${params.length}`);
    }
    if (q) {
      params.push(`%${q}%`);
      conds.push(`c.title ILIKE $${params.length}`);
    }
    const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
    const res = await this.pool.query(
      `SELECT c.campaign_id, c.owner_did, c.group_id, c.title, c.campaign_model, c.goal, c.currency,
              c.value_usd, c.token_id, c.deadline, c.summary_cid, c.ip_id, c.status, c.txid,
              EXTRACT(EPOCH FROM c.ts)*1000 AS ts,
              COALESCE((SELECT SUM(p.amount) FROM pledges p WHERE p.campaign_id=c.campaign_id AND p.status='settled'),0) AS raised,
              COALESCE((SELECT SUM(p.amount) FROM pledges p WHERE p.campaign_id=c.campaign_id AND p.status='pending'),0) AS pending_raised,
              COALESCE((SELECT COUNT(*) FROM pledges p WHERE p.campaign_id=c.campaign_id AND p.status<>'refunded'),0) AS backers,
              e.status AS equity_status,
              (e.approved_at IS NOT NULL AND e.status='approved') AS token_approved
         FROM campaigns c LEFT JOIN equity_issuances e ON e.campaign_id=c.campaign_id
         ${where} ORDER BY c.ts DESC LIMIT ${limit}`,
      params,
    );
    return res.rows.map(campaignRow);
  }

  async campaignDetail(campaignId: string, viewerDid?: string) {
    const campaign = await this.pool.query(
      `SELECT c.campaign_id, c.owner_did, c.group_id, c.title, c.campaign_model, c.goal, c.currency,
              c.value_usd, c.token_id, c.deadline, c.summary_cid, c.ip_id, c.status, c.txid,
              EXTRACT(EPOCH FROM c.ts)*1000 AS ts,
              COALESCE((SELECT SUM(p.amount) FROM pledges p WHERE p.campaign_id=c.campaign_id AND p.status='settled'),0) AS raised,
              COALESCE((SELECT SUM(p.amount) FROM pledges p WHERE p.campaign_id=c.campaign_id AND p.status='pending'),0) AS pending_raised,
              COALESCE((SELECT COUNT(*) FROM pledges p WHERE p.campaign_id=c.campaign_id AND p.status<>'refunded'),0) AS backers,
              e.status AS equity_status,
              (e.approved_at IS NOT NULL AND e.status='approved') AS token_approved
         FROM campaigns c LEFT JOIN equity_issuances e ON e.campaign_id=c.campaign_id
         WHERE c.campaign_id=$1`,
      [campaignId],
    );
    if ((campaign.rowCount ?? 0) === 0) return null;
    const milestones = await this.pool.query(
      `SELECT campaign_id, idx, title, amount, currency, status, evidence_cid, tx_ref, txid, EXTRACT(EPOCH FROM ts)*1000 AS ts
         FROM campaign_milestones WHERE campaign_id=$1 ORDER BY idx ASC`,
      [campaignId],
    );
    const updates = await this.pool.query(
      `SELECT id, campaign_id, author_did, body, cid, status, txid, EXTRACT(EPOCH FROM ts)*1000 AS ts
         FROM campaign_updates WHERE campaign_id=$1 ORDER BY ts DESC`,
      [campaignId],
    );
    const pledges = await this.pool.query(
      `SELECT p.campaign_id, p.backer_did, p.amount, p.currency, p.tx_ref, p.anon, p.status,
              p.units, COALESCE((SELECT SUM(d.units) FROM equity_distributions d
                                  WHERE d.campaign_id=p.campaign_id
                                    AND d.backer_hash=p.backer_hash),0) AS distributed_units,
              EXTRACT(EPOCH FROM p.settled_at)*1000 AS settled_at, p.matched_amount,
              EXTRACT(EPOCH FROM p.ts)*1000 AS ts
         FROM pledges p WHERE p.campaign_id=$1 ORDER BY p.ts DESC`,
      [campaignId],
    );
    return {
      campaign: campaignRow(campaign.rows[0]),
      milestones: milestones.rows.map(campaignMilestoneRow),
      updates: updates.rows.map(campaignUpdateRow),
      pledges: pledges.rows.map((row) =>
        pledgeRow(row, viewerDid, campaign.rows[0].owner_did),
      ),
    };
  }

  async pledgesByBacker(did: string) {
    const res = await this.pool.query(
      `SELECT p.campaign_id, p.backer_did, p.amount, p.currency, p.tx_ref, p.anon, p.status,
              p.units, COALESCE((SELECT SUM(d.units) FROM equity_distributions d
                                  WHERE d.campaign_id=p.campaign_id
                                    AND d.backer_hash=p.backer_hash),0) AS distributed_units,
              EXTRACT(EPOCH FROM p.settled_at)*1000 AS settled_at, p.matched_amount,
              EXTRACT(EPOCH FROM p.ts)*1000 AS ts
         FROM pledges p WHERE p.backer_hash=$1 ORDER BY p.ts DESC`,
      [hashDid(did)],
    );
    return res.rows.map((row) => pledgeRow(row, did));
  }

  async recordCount(): Promise<number> {
    const res = await this.pool.query('SELECT COUNT(*)::int AS count FROM idif_records');
    return res.rows[0]?.count ?? 0;
  }

  async submissionStatus(
    txid: string,
    did: string,
  ): Promise<{
    status: 'pending' | 'confirmed';
    chainTxid: string | null;
    chainConfirmedAt: string | null;
  } | null> {
    const res = await this.pool.query(
      `SELECT chain_status, chain_txid, chain_confirmed_at
         FROM idif_records WHERE txid=$1 AND from_did=$2`,
      [txid, did],
    );
    const row = res.rows[0];
    if (!row) return null;
    return {
      status: row.chain_status,
      chainTxid: row.chain_txid ?? null,
      chainConfirmedAt: row.chain_confirmed_at
        ? new Date(row.chain_confirmed_at).toISOString()
        : null,
    };
  }

  // ── KYC provider sessions ────────────────────────────────────────────────

  async startKycSession(input: {
    did: string;
    tier: string;
    provider: string;
    reference: string;
  }): Promise<void> {
    await this.pool.query(
      `INSERT INTO kyc_sessions (did_hash, did, provider, reference, tier, status, expires_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,'pending',NULL,now())
       ON CONFLICT (did_hash) DO UPDATE
         SET provider=EXCLUDED.provider, reference=EXCLUDED.reference,
             tier=EXCLUDED.tier, status='pending', expires_at=NULL, updated_at=now()`,
      [hashDid(input.did), input.did, input.provider, input.reference, input.tier],
    );
  }

  async completeKycSession(input: {
    did: string;
    reference: string;
    tier: string;
    decision: 'active' | 'rejected';
    expiresAt: number | null;
  }): Promise<boolean> {
    const res = await this.pool.query(
      `UPDATE kyc_sessions
          SET status=$4, expires_at=$5, updated_at=now()
        WHERE did_hash=$1 AND reference=$2 AND tier=$3`,
      [
        hashDid(input.did),
        input.reference,
        input.tier,
        input.decision,
        input.expiresAt,
      ],
    );
    return (res.rowCount ?? 0) > 0;
  }

  async kycStatus(did: string) {
    const res = await this.pool.query(
      `SELECT tier, status, expires_at, EXTRACT(EPOCH FROM updated_at)*1000 AS updated_at
         FROM kyc_sessions WHERE did_hash=$1`,
      [hashDid(did)],
    );
    if ((res.rowCount ?? 0) === 0) {
      return { tier: null, status: 'none', expiresAt: null, updatedAt: null };
    }
    const row = res.rows[0];
    return {
      tier: row.tier,
      status: row.status,
      expiresAt: row.expires_at === null ? null : Number(row.expires_at),
      updatedAt: row.updated_at === null ? null : Number(row.updated_at),
    };
  }

  async kycAttestationDraft(did: string): Promise<{
    tier: string;
    issuerRef: string;
    expiresAt: number;
    attestationHash: string;
  } | null> {
    const res = await this.pool.query(
      `SELECT reference, tier, expires_at FROM kyc_sessions
        WHERE did_hash=$1 AND status='active'`,
      [hashDid(did)],
    );
    if ((res.rowCount ?? 0) === 0) return null;
    const row = res.rows[0];
    const expiresAt = Number(row.expires_at ?? 0);
    if (!expiresAt || expiresAt <= Date.now()) return null;
    return {
      tier: row.tier,
      issuerRef: String(row.reference),
      expiresAt,
      attestationHash: sha256Hex(`${did}:${row.tier}:${row.reference}`),
    };
  }

  private async planPrice(planId: string, period: BillingPeriod): Promise<number> {
    const platform = platformPriceBig(planId, period);
    if (platform !== undefined) return platform;
    const plan = await this.pool.query(
      `SELECT tier, price_monthly, price_yearly FROM subscription_plans
        WHERE plan_id=$1 AND status='active' AND currency='BIG'`,
      [planId],
    );
    const quoted = plan.rows[0]?.[period === 'yearly' ? 'price_yearly' : 'price_monthly'];
    if (quoted == null) throw new Error('no price for this plan and period');
    const price = Number(quoted);
    const tierPrice = platformPriceBig(plan.rows[0].tier, period);
    if (tierPrice !== undefined && price < tierPrice) {
      throw new Error('plan price below platform tier price');
    }
    return price;
  }

  /** Trusted verifier callback: bind a verified plan payment to a DID. */
  async recordPaymentReceipt(input: {
    txRef: string;
    did: string;
    planId: string;
    amount: number;
    period?: BillingPeriod;
  }): Promise<void> {
    const didHash = hashDid(input.did);
    const period = input.period ?? 'monthly';
    const price = await this.planPrice(input.planId, period);
    if (input.amount !== price) throw new Error('payment does not match plan price');
    await this.pool.query(
      `INSERT INTO payment_verifications
         (tx_ref, did_hash, did, plan_id, amount, status, billing_period, price_big)
       VALUES ($1,$2,$3,$4,$5,'verified',$6,$7)
       ON CONFLICT (tx_ref) DO NOTHING`,
      [input.txRef, didHash, input.did, input.planId, input.amount, period, price],
    );
  }

  /** Check a receipt recorded by the trusted verifier; never records one. */
  async assertPaymentReceipt(input: {
    txRef: string;
    did: string;
    planId: string;
    amount: number;
    period?: BillingPeriod;
  }): Promise<void> {
    const didHash = hashDid(input.did);
    const period = input.period ?? 'monthly';
    const res = await this.pool.query(
      `SELECT did_hash, plan_id, amount, billing_period, status, consumed_at
         FROM payment_verifications WHERE tx_ref=$1`,
      [input.txRef],
    );
    const row = res.rows[0];
    if (
      !row ||
      row.did_hash !== didHash ||
      row.plan_id !== input.planId ||
      row.billing_period !== period ||
      Number(row.amount) !== input.amount ||
      row.status !== 'verified' ||
      row.consumed_at
    ) {
      throw new Error('payment reference is already used or mismatched');
    }
  }

  /** Development/test path: record and immediately check the receipt. */
  async verifyPayment(input: {
    txRef: string;
    did: string;
    planId: string;
    amount: number;
    period?: BillingPeriod;
  }): Promise<void> {
    await this.recordPaymentReceipt(input);
    await this.assertPaymentReceipt(input);
  }

  async registerPushToken(input: {
    did: string;
    token: string;
    platform: string;
  }): Promise<void> {    await this.pool.query(
      `INSERT INTO push_tokens (did_hash, did, token, platform, updated_at)
       VALUES ($1,$2,$3,$4,now())
       ON CONFLICT (did_hash, token) DO UPDATE
         SET platform=EXCLUDED.platform, updated_at=now()`,
      [hashDid(input.did), input.did, input.token, input.platform],
    );
  }

  async pushTokenCount(did: string): Promise<number> {
    const res = await this.pool.query(
      'SELECT COUNT(*)::int AS count FROM push_tokens WHERE did_hash=$1',
      [hashDid(did)],
    );
    return res.rows[0]?.count ?? 0;
  }

  async pushTokens(did: string): Promise<string[]> {
    const res = await this.pool.query(
      'SELECT token FROM push_tokens WHERE did_hash=$1',
      [hashDid(did)],
    );
    return res.rows.map((row) => String(row.token));
  }
}

// ── row mappers (DTO shapes consumed by the app) ───────────────────────────

const ipAssetRow = (r: Row) => ({
  confirmedAt: new Date(r.confirmed_at).toISOString(),
  chainTxid: r.chain_txid ?? null,
  chainConfirmedAt: r.chain_confirmed_at
    ? new Date(r.chain_confirmed_at).toISOString()
    : null,
  ipId: r.ip_id,
  owner: r.owner_did,
  ipKind: r.ip_kind,
  title: r.title,
  docCid: r.doc_cid,
  docHash: r.doc_hash,
  abstractCid: r.abstract_cid,
  authors: r.authors ?? [],
  license: r.license,
  jurisdictions: r.jurisdictions ?? [],
  status: r.status,
  txid: r.txid,
  ts: Number(r.ts),
});

const ipLicenseRow = (r: Row) => ({
  ipId: r.ip_id,
  licensor: r.licensor_did,
  licensee: r.licensee_did,
  termsCid: r.terms_cid,
  scope: r.scope,
  royalty: r.royalty === null || r.royalty === undefined ? null : Number(r.royalty),
  exclusive: r.exclusive === true,
  status: r.status,
  txid: r.txid,
  ts: Number(r.ts),
});

const ipTransferRow = (r: Row) => ({
  ipId: r.ip_id,
  from: r.from_did,
  to: r.to_did,
  txid: r.txid,
  ts: Number(r.ts),
});

const projectRow = (r: Row) => ({
  projectId: r.project_id,
  owner: r.owner_did,
  title: r.title,
  stage: r.stage,
  summaryCid: r.summary_cid,
  ipId: r.ip_id,
  roles: r.roles ?? {},
  visibility: r.visibility ?? 'private',
  status: r.status,
  txid: r.txid,
  ts: Number(r.ts),
});

const worklogRow = (r: Row) => ({
  id: r.id,
  projectId: r.project_id,
  contributor: r.contributor_did,
  hours: Number(r.hours),
  description: r.description,
  periodStart: r.period_start,
  periodEnd: r.period_end,
  status: r.status,
  ts: Number(r.ts),
});

const projectApplicationRow = (r: Row) => ({
  projectId: r.project_id,
  applicant: r.applicant_did,
  applyRole: r.apply_role,
  description: r.description,
  status: r.status,
  ts: Number(r.ts),
});

const payoutRow = (r: Row) => ({
  id: r.id,
  projectId: r.project_id,
  payer: r.payer_did,
  payee: r.payee_did,
  amount: Number(r.amount),
  currency: r.currency,
  txRef: r.tx_ref,
  worklogIds: r.worklog_ids ?? [],
  status: r.status,
  settledAt: r.settled_at ? Number(r.settled_at) : null,
  matchedAmount: r.matched_amount ?? null,
  ts: Number(r.ts),
});

const paymentRequestRow = (r: Row) => ({
  id: r.id,
  issuer: r.issuer_did,
  payer: r.payer_did,
  amount: Number(r.amount),
  currency: r.currency,
  description: r.description,
  due: r.due,
  status: r.status,
  txRef: r.tx_ref,
  txid: r.txid,
  ts: Number(r.ts),
});

const planRow = (r: Row) => ({
  planId: r.plan_id,
  publisher: r.publisher_did,
  tier: r.tier,
  priceMonthly: Number(r.price_monthly),
  priceYearly:
    r.price_yearly === null || r.price_yearly === undefined
      ? null
      : Number(r.price_yearly),
  currency: r.currency,
  featuresCid: r.features_cid,
  status: r.status,
  txid: r.txid,
  ts: Number(r.ts),
});

const subscriptionRow = (r: Row) => ({
  billingPeriod: r.billing_period ?? 'monthly',
  planId: r.plan_id,
  subscriber: r.subscriber_did,
  periodEnd: r.period_end,
  txRef: r.tx_ref,
  status: r.status,
  active: r.status === 'active',
  ts: Number(r.ts),
});

const kycAttestationRow = (r: Row) => ({
  owner: r.owner_did,
  tier: r.tier,
  issuer: r.issuer,
  expiresAt: Number(r.expires_at),
  attestationHash: r.attestation_hash,
  status: r.status,
  txid: r.txid,
  ts: Number(r.ts),
});

export interface EquityIssuance {
  campaignId: string;
  tokenId: string;
  ownerDid: string;
  ownerPubkey: string;
  model: string;
  name: string;
  symbol: string;
  legalDocHash: string;
  totalUnits: number;
  status: string;
  txid: string | null;
  genesisHash: string | null;
  proposalDigest: string | null;
  error: string | null;
  approved: boolean;
}

const equityIssuanceRow = (r: Row): EquityIssuance => ({
  campaignId: r.campaign_id,
  tokenId: r.token_id,
  ownerDid: r.owner_did,
  ownerPubkey: r.owner_pubkey,
  model: r.model,
  name: r.name,
  symbol: r.symbol,
  legalDocHash: r.legal_doc_hash,
  totalUnits: Number(r.total_units),
  status: r.status,
  txid: r.txid ?? null,
  genesisHash: r.genesis_hash ?? null,
  proposalDigest: r.proposal_digest ?? null,
  error: r.error ?? null,
  approved:
    r.status === 'approved' &&
    r.approved_at !== null &&
    r.approved_at !== undefined,
});

const campaignRow = (r: Row) => ({
  campaignId: r.campaign_id,
  owner: r.owner_did,
  groupId: r.group_id,
  title: r.title,
  campaignModel: r.campaign_model,
  goal: Number(r.goal),
  currency: r.currency,
  valueUsd:
    r.value_usd === null || r.value_usd === undefined ? null : Number(r.value_usd),
  tokenId: r.token_id,
  deadline:
    r.deadline === null || r.deadline === undefined ? null : Number(r.deadline),
  summaryCid: r.summary_cid,
  ipId: r.ip_id,
  status: r.status,
  raised: Number(r.raised ?? 0),
  pendingRaised: Number(r.pending_raised ?? 0),
  equityStatus: r.equity_status ?? null,
  tokenApproved: r.token_approved === true,
  backers: Number(r.backers ?? 0),
  txid: r.txid,
  ts: Number(r.ts),
});

const campaignMilestoneRow = (r: Row) => ({
  campaignId: r.campaign_id,
  index: Number(r.idx),
  title: r.title,
  amount: Number(r.amount),
  currency: r.currency,
  status: r.status,
  evidenceCid: r.evidence_cid,
  txRef: r.tx_ref,
  txid: r.txid,
  ts: Number(r.ts),
});

const campaignUpdateRow = (r: Row) => ({
  id: r.id,
  campaignId: r.campaign_id,
  author: r.author_did,
  body: r.body,
  cid: r.cid,
  status: r.status,
  txid: r.txid,
  ts: Number(r.ts),
});

const pledgeRow = (r: Row, viewerDid?: string, ownerDid?: string) => ({
  campaignId: r.campaign_id,
  backer:
    r.anon === true && viewerDid !== ownerDid && viewerDid !== r.backer_did
      ? null
      : r.backer_did,
  amount: Number(r.amount),
  currency: r.currency,
  txRef: r.tx_ref,
  anon: r.anon === true,
  status: r.status,
  units: r.units === null || r.units === undefined ? null : Number(r.units),
  distributedUnits: Number(r.distributed_units ?? 0),
  settledAt: r.settled_at ? Number(r.settled_at) : null,
  matchedAmount: r.matched_amount ?? null,
  ts: Number(r.ts),
});
