/**
 * IDIF-owned backend service.
 *
 * Owns the IDIF record schema, signed-record ingestion (`POST /events`) and
 * the IDIF read API (`/ip`, `/projects`, `/campaigns`, ...). Generic social
 * graph/auth/blob services remain separate; this service is the IDIF domain
 * boundary and stores its projections in the `idif` Postgres schema.
 */
import Fastify from 'fastify';
import { randomBytes } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { createPool, ensureSchema } from './db.ts';
import { IdifStore } from './store.ts';
import { isValidDid, IP_KINDS, verifyMessageSignature } from './records.ts';
import { bearerDid } from './session.ts';
import { chainRelayFromEnv } from './chain.ts';
import { paymentVerifierFromEnv } from './payments.ts';
import { parseCrashReport } from './crash.ts';
import {
  approveEquityToken,
  equityIssueMessage,
  equityLegalDocHash,
  equityMintConfig,
  equityTokenId,
  inspectEquityIssuance,
  mintEquityToken,
  verifyEquityOwnerSignature,
} from './equity.ts';

const PORT = Number(process.env.PORT ?? 8110);
const HOST = process.env.HOST ?? '127.0.0.1';
const CORS_ORIGINS = new Set(
  (
    process.env.CORS_ORIGIN ??
    'http://localhost:19006,http://127.0.0.1:19006,http://localhost:3000,http://127.0.0.1:3000'
  )
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean),
);

const AUTO_CONFIRM = process.env.IDIF_AUTO_CONFIRM === '1';
const CONFIRM_SERVICE = process.env.IDIF_CONFIRM_SERVICE === '1';
const REQUIRE_CHAIN_CONFIRMATION = process.env.IDIF_CONFIRM_REQUIRE_CHAIN === '1';
const KYC_ISSUER = process.env.KYC_ISSUER ?? 'did:web:kyc.idif.local';
const KYC_PROVIDER_URL = process.env.KYC_PROVIDER_URL ?? '';
export function buildServer(store: IdifStore) {
  const app = Fastify({ logger: process.env.IDIF_LOG === '1' });

  app.addHook('onRequest', async (request, reply) => {
    const origin = request.headers.origin;
    if (!origin || !CORS_ORIGINS.has(origin)) return;
    reply.header('access-control-allow-origin', origin);
    reply.header('vary', 'origin');
    if (request.method === 'OPTIONS') {
      reply.header('access-control-allow-methods', 'GET,POST,PUT,OPTIONS');
      reply.header(
        'access-control-allow-headers',
        String(request.headers['access-control-allow-headers'] ?? 'content-type,authorization'),
      );
      reply.header('access-control-max-age', '600');
      return reply.code(204).send();
    }
  });

  const limitOf = (value: unknown, fallback = 50): number =>
    Math.min(Math.max(Number(value ?? fallback) || fallback, 1), 200);

  // Coarse in-process limiter for public write endpoints. A regional deploy
  // runs one API container, so a shared store is not required.
  const rateBuckets = new Map<string, { count: number; resetAt: number }>();
  const overRateLimit = (
    key: string,
    max: number,
    windowMs: number,
  ): boolean => {
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      return false;
    }
    bucket.count += 1;
    return bucket.count > max;
  };
  const clientKey = (request: { ip?: string; headers: Record<string, unknown> }, scope: string): string =>
    `${scope}:${request.ip ?? String(request.headers['x-forwarded-for'] ?? 'unknown')}`;

  app.get('/chain/status', async (request, reply) => {
    const expected = process.env.IDIF_CONFIRM_TOKEN;
    if (!expected || request.headers['x-idif-confirm-token'] !== expected) {
      return reply.code(401).send({ error: 'invalid confirmation token' });
    }
    return store.chainStatus();
  });

  app.get('/healthz', async () => ({ ok: true, records: await store.recordCount() }));

  /**
   * Self-hosted crash collector for the mobile app. The endpoint is public
   * because the app has no secret it could attach; validation bounds every
   * field and reports never contain user identifiers. Operators read them with
   * the shared confirmation token.
   */
  app.post('/crashes', { bodyLimit: 64 * 1024 }, async (request, reply) => {
    if (overRateLimit(clientKey(request, 'crashes'), 30, 60_000)) {
      return reply.code(429).send({ error: 'too many crash reports' });
    }
    const parsed = parseCrashReport(request.body);
    if (!parsed.ok) return reply.code(400).send({ error: parsed.error });
    try {
      const saved = await store.recordCrashReport(parsed.report);
      return reply.code(202).send({ accepted: true, id: saved.id });
    } catch {
      return reply.code(503).send({ error: 'crash store unavailable' });
    }
  });

  app.get<{ Querystring: { limit?: string } }>('/crashes', async (request, reply) => {
    const expected = process.env.IDIF_CONFIRM_TOKEN;
    if (!expected || request.headers['x-idif-confirm-token'] !== expected) {
      return reply.code(401).send({ error: 'invalid confirmation token' });
    }
    return { items: await store.crashReports(limitOf(request.query.limit)) };
  });

  /**
   * In-app content reporting. Play requires a reporting path for apps with
   * user-generated content; the authenticated record is reviewable through
   * GET /reports with the operator token.
   */
  const REPORT_TARGET_TYPES = ['post', 'profile', 'campaign', 'message'] as const;
  const REPORT_REASONS = [
    'spam',
    'harassment',
    'illegal',
    'stolen',
    'impersonation',
    'other',
  ] as const;

  app.post<{
    Body: {
      targetId?: string;
      targetType?: string;
      reason?: string;
      details?: string;
    };
  }>('/reports', async (request, reply) => {
    const did = bearerDid(request.headers);
    if (!did) return reply.code(401).send({ error: 'authentication required' });
    const targetId = String(request.body?.targetId ?? '').trim();
    const targetType = String(request.body?.targetType ?? '').trim();
    const reason = String(request.body?.reason ?? '').trim();
    const details = request.body?.details?.trim();
    if (!targetId || targetId.length > 256) {
      return reply.code(400).send({ error: 'invalid targetId' });
    }
    if (!(REPORT_TARGET_TYPES as readonly string[]).includes(targetType)) {
      return reply.code(400).send({ error: 'invalid targetType' });
    }
    if (!(REPORT_REASONS as readonly string[]).includes(reason)) {
      return reply.code(400).send({ error: 'invalid reason' });
    }
    if (details !== undefined && details.length > 500) {
      return reply.code(400).send({ error: 'details must be 500 characters or fewer' });
    }
    const saved = await store.recordContentReport({
      reporterDid: did,
      targetId,
      targetType,
      reason,
      details: details || null,
    });
    return reply.code(201).send({ ok: true, id: saved.id });
  });

  app.get<{ Querystring: { limit?: string } }>('/reports', async (request, reply) => {
    const expected = process.env.IDIF_CONFIRM_TOKEN;
    if (!expected || request.headers['x-idif-confirm-token'] !== expected) {
      return reply.code(401).send({ error: 'invalid confirmation token' });
    }
    return { items: await store.contentReports(limitOf(request.query.limit)) };
  });

  /** Delete the caller's projections and device tokens (Play data deletion). */
  app.post('/account/delete', async (request, reply) => {
    const did = bearerDid(request.headers);
    if (!did) return reply.code(401).send({ error: 'authentication required' });
    const result = await store.deleteAccount(did);
    return {
      ok: true,
      referenceId: result.reference,
      removedProjects: result.removedProjects,
      removedIps: result.removedIps,
      removedPushTokens: result.removedPush,
      redactedRecords: result.redactedRecords,
    };
  });

  /** Server-side data for the GDPR export, scoped to the signed-in DID. */
  app.get('/account/export', async (request, reply) => {
    const did = bearerDid(request.headers);
    if (!did) return reply.code(401).send({ error: 'authentication required' });
    return store.accountExport(did);
  });

  const USER_STATE_KEY = /^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,63}$/;

  /** Small user-scoped preferences (follows, blocks, read ids, vault folders). */
  app.get<{ Params: { key: string } }>(
    '/user-state/:key',
    async (request, reply) => {
      const did = bearerDid(request.headers);
      if (!did) return reply.code(401).send({ error: 'authentication required' });
      const key = request.params.key;
      if (!USER_STATE_KEY.test(key)) return reply.code(400).send({ error: 'invalid key' });
      return { value: await store.getUserState(did, key) };
    },
  );

  app.put<{ Params: { key: string }; Body: { value?: unknown } }>(
    '/user-state/:key',
    { bodyLimit: 256 * 1024 },
    async (request, reply) => {
      const did = bearerDid(request.headers);
      if (!did) return reply.code(401).send({ error: 'authentication required' });
      const key = request.params.key;
      if (!USER_STATE_KEY.test(key)) return reply.code(400).send({ error: 'invalid key' });
      if (!request.body || !Object.prototype.hasOwnProperty.call(request.body, 'value')) {
        return reply.code(400).send({ error: 'value required' });
      }
      return { value: await store.setUserState(did, key, request.body.value) };
    },
  );

  const expectationFor = async (issuance: {
    campaignId: string;
    tokenId: string;
    ownerDid: string;
    ownerPubkey: string;
    legalDocHash: string;
    totalUnits: number;
  }): Promise<
    | { expected: {
        tokenId: string;
        ownerPubkey: string;
        ownerDid: string;
        legalDocHash: string;
        totalUnits: number;
      } }
    | { error: string; status: number }
  > => {
    const detail = await store.campaignDetail(issuance.campaignId, issuance.ownerDid);
    if (!detail) return { error: 'campaign not found', status: 404 };
    const campaign = detail.campaign;
    if (campaign.owner !== issuance.ownerDid) {
      return { error: 'issuance owner does not match the campaign', status: 409 };
    }
    if (!['public-equity', 'private-equity'].includes(String(campaign.campaignModel))) {
      return { error: 'campaign is not an equity campaign', status: 409 };
    }
    if (equityTokenId(issuance.campaignId, issuance.ownerDid) !== issuance.tokenId) {
      return { error: 'issuance token id does not match the campaign', status: 409 };
    }
    const expectedUnits = Math.max(1, Math.round(campaign.goal * 2));
    if (expectedUnits !== issuance.totalUnits) {
      return { error: 'issuance supply does not match the campaign goal', status: 409 };
    }
    const termsCid = String(campaign.summaryCid ?? '').trim();
    if (!termsCid) return { error: 'campaign has no committed terms', status: 409 };
    if (equityLegalDocHash(termsCid) !== issuance.legalDocHash) {
      return { error: 'issuance legal document does not match the campaign terms', status: 409 };
    }
    return {
      expected: {
        tokenId: issuance.tokenId,
        ownerPubkey: issuance.ownerPubkey,
        ownerDid: issuance.ownerDid,
        legalDocHash: issuance.legalDocHash,
        totalUnits: issuance.totalUnits,
      },
    };
  };

  /**
   * Issue the one equity token for an existing campaign. The campaign owner
   * signs the exact terms with the wallet PQ key; the order-chain issuer submits
   * the token and (when configured) the domain key co-signs it. The request is
   * persisted by campaign id so retries resume instead of minting twice.
   */
  app.post<{
    Body: {
      campaignId?: string;
      tokenId?: string;
      ownerPubkey?: string;
      ownerSignature?: string;
      legalDocHash?: string;
      totalUnits?: number;
    };
  }>('/equity/issue', async (request, reply) => {
    const did = bearerDid(request.headers);
    if (!did) return reply.code(401).send({ error: 'authentication required' });
    const campaignId = request.body?.campaignId;
    if (!campaignId || !/^[0-9a-f]{16,64}$/i.test(campaignId)) {
      return reply.code(400).send({ error: 'invalid campaignId' });
    }
    const detail = await store.campaignDetail(campaignId, did);
    if (!detail) return reply.code(404).send({ error: 'campaign not found' });
    const campaign = detail.campaign;
    if (campaign.owner !== did) {
      return reply.code(403).send({ error: 'only the campaign owner may issue equity' });
    }
    const model = String(campaign.campaignModel);
    if (model !== 'public-equity' && model !== 'private-equity') {
      return reply.code(400).send({ error: 'campaign is not an equity campaign' });
    }
    if (campaign.status !== 'open') {
      return reply.code(409).send({ error: 'campaign is not open' });
    }
    const kyc = await store.kycStatus(did);
    const rank: Record<string, number> = { basic: 1, accredited: 2, institution: 3 };
    const required = model === 'private-equity' ? 'accredited' : 'basic';
    const kycLive =
      kyc.status === 'active' &&
      (kyc.expiresAt === null || Number(kyc.expiresAt) > Date.now());
    if (!kycLive || (rank[String(kyc.tier ?? '')] ?? 0) < rank[required]) {
      return reply.code(403).send({ error: `${required} KYC is required to issue equity` });
    }
    const config = equityMintConfig();
    if (!config) return reply.code(503).send({ error: 'equity minting is not configured' });

    const tokenId = String(request.body?.tokenId ?? '').toLowerCase();
    const expectedTokenId = equityTokenId(campaignId, did);
    if (tokenId !== expectedTokenId) {
      return reply.code(400).send({ error: 'tokenId does not match this campaign' });
    }
    const totalUnits = Number(request.body?.totalUnits);
    const expectedUnits = Math.max(1, Math.round(campaign.goal * 2));
    if (!Number.isSafeInteger(totalUnits) || totalUnits !== expectedUnits) {
      return reply.code(400).send({ error: 'totalUnits does not match this campaign' });
    }
    const legalDocHash = String(request.body?.legalDocHash ?? '').toLowerCase();
    const termsCid = String(campaign.summaryCid ?? '').trim();
    if (!termsCid) {
      return reply.code(409).send({ error: 'campaign has no committed terms' });
    }
    if (!/^[0-9a-f]{64}$/.test(legalDocHash) || legalDocHash !== equityLegalDocHash(termsCid)) {
      return reply.code(400).send({ error: 'legalDocHash does not match the campaign terms' });
    }
    const ownerPubkey = String(request.body?.ownerPubkey ?? '');
    const ownerSignature = String(request.body?.ownerSignature ?? '');
    const message = equityIssueMessage({
      campaignId,
      tokenId,
      model,
      ownerPubkey,
      totalUnits,
      legalDocHash,
    });
    if (!verifyEquityOwnerSignature(message, ownerPubkey, ownerSignature)) {
      return reply.code(403).send({ error: 'invalid campaign-owner signature' });
    }

    const begun = await store.beginEquityIssuance({
      campaignId,
      tokenId,
      ownerDid: did,
      ownerPubkey,
      model,
      name: campaign.title,
      symbol: `EQ-${tokenId.slice(0, 6).toUpperCase()}`,
      legalDocHash,
      totalUnits,
    });
    if (!begun.issuance) {
      return reply.code(409).send({ error: begun.conflict ?? 'issuance conflict' });
    }
    let issuance = begun.issuance;
    if (issuance.approved) {
      return {
        campaignId,
        tokenId,
        status: 'approved',
        approved: true,
        txid: issuance.txid,
      };
    }

    const expected = {
      tokenId,
      ownerPubkey,
      ownerDid: did,
      legalDocHash,
      totalUnits,
      proposalDigest: issuance.proposalDigest ?? undefined,
    };

    const settle = async (
      state: {
        tokenExists: boolean;
        profileOk: boolean;
        proposalDigest?: string | null;
      },
      txid: string | null,
      claimId?: string,
    ) => {
      const approved = state.tokenExists && state.profileOk;
      const updated = await store.updateEquityIssuance(
        campaignId,
        {
          status: approved ? 'approved' : 'submitted',
          txid,
          proposalDigest: state.proposalDigest ?? null,
          approved,
          error: approved
            ? null
            : state.tokenExists
              ? 'confirmed token profile does not match the issuance'
              : 'awaiting order domain co-signature',
          claimId,
        },
      );
      if (!updated) {
        return reply.code(409).send({
          error: 'issuance claim was lost; retry to resume reconciliation',
        });
      }
      return {
        campaignId,
        tokenId,
        status: approved ? 'approved' : 'submitted',
        approved,
        profileOk: state.profileOk,
        txid,
      };
    };

    // Read-only reconciliation always runs first. It never signs, so an
    // externally co-signed token can reopen funding without the domain key.
    let state;
    try {
      state = await inspectEquityIssuance(expected, config);
    } catch (error) {
      const messageText =
        error instanceof Error ? error.message : 'order chain is unreachable';
      await store.markEquityLookupFailure(campaignId, messageText);
      return reply.code(502).send({ error: messageText });
    }

    if (state.tokenExists) {
      return settle(state, issuance.txid ?? state.proposal?.txid ?? null);
    }
    if (state.proposal && !state.proposal.valid) {
      const reason = state.proposal.error ?? 'pending proposal does not match the issuance';
      await store.markEquityLookupFailure(campaignId, reason);
      return reply.code(409).send({ error: reason });
    }
    if (state.proposal) {
      await store.noteEquityProposal(
        campaignId,
        state.proposal.txid,
        state.proposal.proposalDigest,
      );
      issuance = {
        ...issuance,
        txid: state.proposal.txid,
        status: 'submitted',
        proposalDigest: issuance.proposalDigest ?? null,
      };
      if (!config.domainKeyHex) {
        return settle({ tokenExists: false, profileOk: false }, state.proposal.txid);
      }
      const approvalClaimId = randomBytes(16).toString('hex');
      const approvalClaim = await store.claimEquitySubmission(campaignId, approvalClaimId);
      if (!approvalClaim) {
        const current = await store.equityIssuance(campaignId);
        return reply.code(202).send({
          campaignId,
          tokenId,
          status: current?.status ?? 'submitting',
          approved: false,
          txid: current?.txid ?? state.proposal.txid,
        });
      }
      try {
        const approval = await approveEquityToken(
          { ...expected, proposalDigest: approvalClaim.proposalDigest ?? undefined },
          config,
        );
        const settled = await settle(
          approval.status,
          approval.txid ?? state.proposal.txid,
          approvalClaimId,
        );
        if (!approval.approved) {
          await store.releaseEquitySubmission(campaignId, approvalClaimId);
        }
        return settled;
      } catch (error) {
        await store.releaseEquitySubmission(campaignId, approvalClaimId);
        return reply.code(502).send({
          error: error instanceof Error ? error.message : 'equity approval failed',
        });
      }
    }

    // No proposal and no token: atomically claim this campaign's single
    // submission. A concurrent request gets 202 instead of minting again.
    const mintClaimId = randomBytes(16).toString('hex');
    const claimed = await store.claimEquitySubmission(campaignId, mintClaimId);
    if (!claimed) {
      const current = await store.equityIssuance(campaignId);
      return reply.code(202).send({
        campaignId,
        tokenId,
        status: current?.status ?? 'submitting',
        approved: false,
        txid: current?.txid ?? null,
      });
    }

    try {
      const result = await mintEquityToken(
        {
          tokenId,
          name: campaign.title,
          symbol: `EQ-${tokenId.slice(0, 6).toUpperCase()}`,
          totalUnits,
          ownerPubkey,
          ownerDid: did,
          legalDocHash,
        },
        config,
        async (prepared) => {
          const recorded = await store.updateEquityIssuance(
            campaignId,
            {
              status: 'submitting',
              txid: prepared.txid,
              proposalDigest: prepared.proposalDigest,
              genesisHash: prepared.genesisHash,
              error: null,
              claimId: mintClaimId,
            },
          );
          if (!recorded) throw new Error('issuance claim was lost before submission');
        },
      );
      await store.updateEquityIssuance(
        campaignId,
        {
          status: 'submitted',
          txid: result.txid,
          proposalDigest: result.proposalDigest ?? null,
          genesisHash: result.genesisHash,
          error: 'awaiting order domain co-signature',
          claimId: mintClaimId,
        },
      );
      // The mint submission is persisted; release the mint claim so approval
      // can claim the next (signing) step exactly once.
      await store.releaseEquitySubmission(campaignId, mintClaimId);
      if (!config.domainKeyHex) {
        const after = await inspectEquityIssuance(
          { ...expected, proposalDigest: result.proposalDigest ?? undefined },
          config,
        ).catch(() => null);
        return settle(
          after ?? { tokenExists: false, profileOk: false },
          result.txid,
        );
      }
      const approvalClaimId = randomBytes(16).toString('hex');
      const approvalClaim = await store.claimEquitySubmission(campaignId, approvalClaimId);
      if (!approvalClaim) {
        const current = await store.equityIssuance(campaignId);
        return reply.code(202).send({
          campaignId,
          tokenId,
          status: current?.status ?? 'submitting',
          approved: false,
          txid: current?.txid ?? result.txid,
        });
      }
      const approval = await approveEquityToken(
        { ...expected, proposalDigest: approvalClaim.proposalDigest ?? undefined },
        config,
      );
      const settled = await settle(
        approval.status,
        approval.txid ?? result.txid,
        approvalClaimId,
      );
      if (!approval.approved) {
        await store.releaseEquitySubmission(campaignId, approvalClaimId);
      }
      return settled;
    } catch (error) {
      const messageText = error instanceof Error ? error.message : 'equity minting failed';
      await store.updateEquityIssuance(
        campaignId,
        {
          status: 'failed',
          error: messageText.slice(0, 500),
          claimId: mintClaimId,
        },
      );
      await store.releaseEquitySubmission(campaignId, mintClaimId);
      return reply.code(502).send({ error: messageText });
    }
  });

  app.post('/events', { bodyLimit: 256 * 1024 }, async (request, reply) => {
    if (overRateLimit(clientKey(request, 'events'), 120, 60_000)) {
      return reply.code(429).send({ error: 'too many events' });
    }
    const result = await store.apply(request.body as never);
    return reply.code(result.applied ? 201 : 422).send(result);
  });

  app.get<{ Params: { txid: string } }>('/events/:txid', async (request, reply) => {
    const viewer = bearerDid(request.headers);
    if (!viewer) return reply.code(401).send({ error: 'authentication required' });
    const submission = await store.submissionStatus(
      request.params.txid.toLowerCase(),
      viewer,
    );
    return submission ?? reply.code(404).send({ error: 'submission not found' });
  });

  /**
   * Trusted chain relay confirmation. Requires the shared confirmation token;
   * the dev auto-confirm flag is the only shortcut and is never enabled in
   * production.
   */
  app.post<{ Params: { txid: string } }>('/events/:txid/confirm', async (request, reply) => {
    const expected = process.env.IDIF_CONFIRM_TOKEN;
    if (!expected || request.headers['x-idif-confirm-token'] !== expected) {
      return reply.code(401).send({ error: 'invalid confirmation token' });
    }
    const txid = request.params.txid;
    if (!/^[0-9a-fA-F]{64}$/.test(txid)) {
      return reply.code(400).send({ error: 'invalid txid' });
    }
    const confirmed = await store.confirm(txid);
    return { ok: true, confirmed };
  });

  // ── KYC provider stub + attestation draft ─────────────────────────────────

  const KYC_TIERS = ['basic', 'accredited', 'institution'] as const;
  const KYC_DEV_COMPLETE = process.env.KYC_DEV_COMPLETE === '1';

  app.post<{ Body: { did?: string; tier?: string } }>('/kyc/session', async (request, reply) => {
    const did = bearerDid(request.headers);
    if (!did) return reply.code(401).send({ error: 'authentication required' });
    if (request.body?.did !== undefined && request.body.did !== did) {
      return reply.code(403).send({ error: 'DID does not match session' });
    }
    const tier = request.body?.tier ?? 'basic';
    if (!did || !isValidDid(did)) return reply.code(400).send({ error: 'invalid did' });
    if (!(KYC_TIERS as readonly string[]).includes(tier)) {
      return reply.code(400).send({ error: `tier must be one of ${KYC_TIERS.join('|')}` });
    }
    if (KYC_DEV_COMPLETE) {
      const reference = randomBytes(16).toString('hex');
      await store.startKycSession({ did, tier, provider: 'stub', reference });
      return {
        reference,
        provider: 'stub',
        url: `${KYC_PROVIDER_URL || `http://localhost:${PORT}`}/kyc/complete?reference=${reference}&did=${encodeURIComponent(did)}&tier=${tier}`,
      };
    }
    if (!KYC_PROVIDER_URL) {
      return reply.code(503).send({ error: 'KYC provider not configured' });
    }
    try {
      const created = await createKycProviderSession(did, tier);
      await store.startKycSession({
        did,
        tier,
        provider: 'external',
        reference: created.reference,
      });
      return { ...created, provider: 'external' };
    } catch (error) {
      return reply.code(502).send({
        error: error instanceof Error ? error.message : 'KYC provider unavailable',
      });
    }
  });

  /**
   * Provider callback. The vendor (or its webhook relay) completes a session
   * with the shared confirmation token; the app then signs the attestation.
   */
  app.post<{
    Body: {
      did?: string;
      reference?: string;
      tier?: string;
      decision?: 'active' | 'rejected';
      expiresAt?: number;
    };
  }>('/kyc/callback', async (request, reply) => {
    const expected = process.env.IDIF_CONFIRM_TOKEN;
    if (!expected || request.headers['x-idif-confirm-token'] !== expected) {
      return reply.code(401).send({ error: 'invalid confirmation token' });
    }
    const { did, reference, tier } = request.body ?? {};
    const decision = request.body?.decision;
    if (!did || !isValidDid(did) || !reference || !tier) {
      return reply.code(400).send({ error: 'did, reference and tier are required' });
    }
    if (!(KYC_TIERS as readonly string[]).includes(tier)) {
      return reply.code(400).send({ error: `tier must be one of ${KYC_TIERS.join('|')}` });
    }
    if (decision !== 'active' && decision !== 'rejected') {
      return reply.code(400).send({ error: 'decision must be active or rejected' });
    }
    let expiresAt: number | null = null;
    if (decision === 'active') {
      expiresAt = request.body?.expiresAt ?? Date.now() + 365 * 24 * 60 * 60 * 1000;
      if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
        return reply.code(400).send({ error: 'expiresAt must be a future timestamp' });
      }
    }
    const ok = await store.completeKycSession({ did, reference, tier, decision, expiresAt });
    if (!ok) return reply.code(404).send({ error: 'unknown verification session' });
    return { ok: true, did, tier, status: decision, expiresAt };
  });

  app.get<{
    Querystring: { reference?: string; did?: string; tier?: string; decision?: string };
  }>('/kyc/complete', async (request, reply) => {
    if (!KYC_DEV_COMPLETE) {
      return reply.code(404).send({ error: 'not found' });
    }
    const { reference, did, tier } = request.query;
    if (!reference || !did || !isValidDid(did) || !tier || !(KYC_TIERS as readonly string[]).includes(tier)) {
      return reply.code(400).send({ error: 'reference, did and tier are required' });
    }
    if (
      request.query.decision !== undefined &&
      request.query.decision !== 'active' &&
      request.query.decision !== 'rejected'
    ) {
      return reply.code(400).send({ error: 'decision must be active or rejected' });
    }
    const decision = request.query.decision === 'rejected' ? 'rejected' : 'active';
    const expiresAt = decision === 'active' ? Date.now() + 365 * 24 * 60 * 60 * 1000 : null;
    const ok = await store.completeKycSession({ did, reference, tier, decision, expiresAt });
    if (!ok) return reply.code(404).send({ error: 'unknown verification session' });
    if ((request.headers.accept ?? '').includes('application/json')) {
      return { ok: true, did, tier, status: decision, expiresAt };
    }
    return reply
      .type('text/html')
      .send(
        `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">` +
          `<body style="font:16px system-ui;padding:32px;background:#14110C;color:#E9E1D8">` +
          `<h1>${decision === 'active' ? 'Verification complete' : 'Verification rejected'}</h1>` +
          `<p>Return to IDIF. The app will anchor the ${tier} attestation.</p></body>`,
      );
  });

  const loadEquityExpectation = async (tokenId: string) => {
    const issuance = await store.equityIssuanceByToken(tokenId);
    if (!issuance) return { status: 404, error: 'unknown equity issuance' as const };
    const resolved = await expectationFor(issuance);
    if ('error' in resolved) return resolved;
    return { issuance, expected: resolved.expected };
  };

  /**
   * Operator-only: complete a pending equity issuance with the order-chain
   * domain key. The app never calls this; the key stays on the operator host.
   */
  app.post<{ Params: { tokenId: string } }>(
    '/equity/:tokenId/approve',
    async (request, reply) => {
      const token = process.env.IDIF_ORDER_APPROVAL_TOKEN;
      if (!token || request.headers['x-idif-order-token'] !== token) {
        return reply.code(401).send({ error: 'invalid order approval token' });
      }
      const tokenId = request.params.tokenId.toLowerCase();
      if (!/^[0-9a-f]{64}$/.test(tokenId)) {
        return reply.code(400).send({ error: 'invalid tokenId' });
      }
      const loaded = await loadEquityExpectation(tokenId);
      if ('error' in loaded) {
        return reply.code(loaded.status).send({ error: loaded.error });
      }
      const { issuance, expected } = loaded;
      const config = equityMintConfig();
      if (!config) return reply.code(503).send({ error: 'equity minting is not configured' });
      try {
        // Reconcile first: a token co-signed outside this host is already
        // approved and must reopen funding without the domain private key.
        const state = await inspectEquityIssuance(
          { ...expected, proposalDigest: issuance.proposalDigest ?? undefined },
          config,
        );
        if (state.tokenExists) {
          if (!state.profileOk && issuance.approved) {
            await store.clearEquityApproval(
              issuance.campaignId,
              'confirmed token no longer matches the issuance',
            );
          } else {
            await store.updateEquityIssuance(issuance.campaignId, {
              status: state.profileOk ? 'approved' : 'submitted',
              txid: issuance.txid,
              proposalDigest:
              state.proposalDigest ?? state.proposal?.proposalDigest ?? null,
              approved: state.profileOk,
              error: state.profileOk
                ? null
                : 'confirmed token profile does not match the issuance',
            });
          }
          return {
            approved: state.profileOk,
            txid: issuance.txid,
            status: state.profileOk ? 'approved' : 'submitted',
            profileOk: state.profileOk,
          };
        }
        if (!config.domainKeyHex) {
          return reply.code(503).send({
            error:
              'order domain key is not configured; co-sign externally, then POST /equity/:tokenId/reconcile',
          });
        }
        if (state.proposal?.valid) {
          await store.noteEquityProposal(
            issuance.campaignId,
            state.proposal.txid,
            state.proposal.proposalDigest,
          );
        }
        const claimId = randomBytes(16).toString('hex');
        const claim = await store.claimEquitySubmission(issuance.campaignId, claimId);
        if (!claim) {
          const current = await store.equityIssuance(issuance.campaignId);
          return reply.code(202).send({
            approved: false,
            txid: current?.txid ?? issuance.txid,
            status: current?.status ?? 'submitting',
          });
        }
        let result;
        try {
          result = await approveEquityToken(
            { ...expected, proposalDigest: claim.proposalDigest ?? undefined },
            config,
          );
        } catch (error) {
          await store.releaseEquitySubmission(issuance.campaignId, claimId);
          throw error;
        }
        const updated = await store.updateEquityIssuance(issuance.campaignId, {
          status: result.approved ? 'approved' : 'submitted',
          txid: result.txid,
          proposalDigest: result.status.proposalDigest ?? null,
          approved: result.approved,
          error: result.approved ? null : 'awaiting order domain co-signature',
          claimId,
        });
        if (!result.approved) {
          await store.releaseEquitySubmission(issuance.campaignId, claimId);
        }
        if (!updated) {
          return reply.code(409).send({ error: 'issuance claim was lost; retry' });
        }
        return {
          approved: result.approved,
          txid: result.txid,
          status: result.approved ? 'approved' : 'submitted',
          profileOk: result.status.profileOk,
        };
      } catch (error) {
        return reply.code(502).send({
          error: error instanceof Error ? error.message : 'equity approval failed',
        });
      }
    },
  );

  /**
   * Operator-only: record a confirmed share delivery for one backer. The
   * wallet reconciles pending equity against these receipts, not against the
   * current balance, so selling delivered shares does not resurrect them as
   * pending.
   */
  app.post<{
    Params: { tokenId: string };
    Body: { backerDid?: string; units?: number; txid?: string };
  }>('/equity/:tokenId/distributions', async (request, reply) => {
    const token = process.env.IDIF_ORDER_APPROVAL_TOKEN;
    if (!token || request.headers['x-idif-order-token'] !== token) {
      return reply.code(401).send({ error: 'invalid order approval token' });
    }
    const tokenId = request.params.tokenId.toLowerCase();
    if (!/^[0-9a-f]{64}$/.test(tokenId)) {
      return reply.code(400).send({ error: 'invalid tokenId' });
    }
    const issuance = await store.equityIssuanceByToken(tokenId);
    if (!issuance) return reply.code(404).send({ error: 'unknown equity issuance' });
    if (!issuance.approved) {
      return reply.code(409).send({ error: 'equity issuance is not approved' });
    }
    const backerDid = String(request.body?.backerDid ?? '').trim();
    const units = Number(request.body?.units);
    const txid = String(request.body?.txid ?? '').trim().toLowerCase();
    if (!backerDid) return reply.code(400).send({ error: 'backerDid is required' });
    if (!Number.isSafeInteger(units) || units <= 0) {
      return reply.code(400).send({ error: 'units must be a positive integer' });
    }
    if (!/^[0-9a-f]{64}$/.test(txid)) {
      return reply.code(400).send({ error: 'txid must be 32 bytes of hex' });
    }
    const result = await store.recordEquityDistribution({
      tokenId,
      campaignId: issuance.campaignId,
      backerDid,
      units,
      txid,
    });
    if (!result.ok) return reply.code(409).send({ error: result.reason });
    return reply.code(201).send({ ok: true, tokenId, campaignId: issuance.campaignId });
  });

  /**
   * Operator-only read-only reconciliation: records a confirmed, correctly
   * profiled token without signing anything. External co-signing and funding
   * recovery both use this path.
   */
  app.post<{ Params: { tokenId: string } }>(
    '/equity/:tokenId/reconcile',
    async (request, reply) => {
      const token = process.env.IDIF_ORDER_APPROVAL_TOKEN;
      if (!token || request.headers['x-idif-order-token'] !== token) {
        return reply.code(401).send({ error: 'invalid order approval token' });
      }
      const tokenId = request.params.tokenId.toLowerCase();
      if (!/^[0-9a-f]{64}$/.test(tokenId)) {
        return reply.code(400).send({ error: 'invalid tokenId' });
      }
      const loaded = await loadEquityExpectation(tokenId);
      if ('error' in loaded) {
        return reply.code(loaded.status).send({ error: loaded.error });
      }
      const { issuance, expected } = loaded;
      const config = equityMintConfig();
      if (!config) return reply.code(503).send({ error: 'equity minting is not configured' });
      try {
        const state = await inspectEquityIssuance(
          { ...expected, proposalDigest: issuance.proposalDigest ?? undefined },
          config,
        );
        const approved = state.tokenExists && state.profileOk;
        if (!approved && issuance.approved) {
          await store.clearEquityApproval(
            issuance.campaignId,
            state.tokenExists
              ? 'confirmed token profile does not match the issuance'
              : 'confirmed token is no longer present',
          );
        } else {
          await store.updateEquityIssuance(issuance.campaignId, {
            status: approved
              ? 'approved'
              : state.proposal?.valid
                ? 'submitted'
                : 'requested',
            txid: state.proposal?.txid ?? issuance.txid,
            proposalDigest: state.proposalDigest ?? null,
            approved,
            error: approved
              ? null
              : state.tokenExists
                ? 'confirmed token profile does not match the issuance'
                : state.proposal?.valid
                  ? 'awaiting order domain co-signature'
                  : 'no pending issuance proposal',
          });
        }
        return {
          approved,
          status: approved ? 'approved' : 'submitted',
          tokenExists: state.tokenExists,
          profileOk: state.profileOk,
          proposal: state.proposal,
        };
      } catch (error) {
        return reply.code(502).send({
          error: error instanceof Error ? error.message : 'order chain is unreachable',
        });
      }
    },
  );

  app.get<{ Querystring: { did?: string } }>('/kyc/status', async (request, reply) => {
    const did = bearerDid(request.headers);
    if (!did) return reply.code(401).send({ error: 'authentication required' });
    if (request.query.did && request.query.did !== did) return reply.code(403).send({ error: 'DID does not match session' });
    return store.kycStatus(did);
  });

  app.get<{ Querystring: { did?: string } }>('/kyc/attestation', async (request, reply) => {
    const did = bearerDid(request.headers);
    if (!did) return reply.code(401).send({ error: 'authentication required' });
    if (request.query.did && request.query.did !== did) return reply.code(403).send({ error: 'DID does not match session' });
    const draft = await store.kycAttestationDraft(did);
    if (!draft) return reply.code(404).send({ error: 'no active attestation' });
    return {
      attestation: {
        type: 'social.kyc-attestation',
        from: did,
        to: did,
        tier: draft.tier,
        issuer: KYC_ISSUER,
        expiresAt: draft.expiresAt,
        attestationHash: draft.attestationHash,
        status: 'active',
      },
    };
  });

  // ── billing payment verification ──────────────────────────────────────────

  const BILLING_DEV_VERIFY = process.env.BILLING_DEV_VERIFY === '1';

  app.post<{
    Body: { txRef?: string; did?: string; planId?: string; amount?: number; period?: 'monthly' | 'yearly' };
  }>('/billing/verify', async (request, reply) => {
    const txRef = request.body?.txRef?.trim();
    const did = bearerDid(request.headers);
    if (!did) return reply.code(401).send({ error: 'authentication required' });
    if (request.body?.did && request.body.did !== did) return reply.code(403).send({ error: 'DID does not match session' });
    const period = request.body?.period ?? 'monthly';
    if (period !== 'monthly' && period !== 'yearly') return reply.code(400).send({ error: 'invalid billing period' });
    const planId = request.body?.planId?.trim();
    const amount = Number(request.body?.amount);
    if (!txRef || txRef.length > 256) return reply.code(400).send({ error: 'invalid txRef' });
    if (!did || !isValidDid(did)) return reply.code(400).send({ error: 'invalid did' });
    if (!planId || planId.length > 128) return reply.code(400).send({ error: 'invalid planId' });
    if (!Number.isFinite(amount) || amount < 0) {
      return reply.code(400).send({ error: 'invalid amount' });
    }
    try {
      if (BILLING_DEV_VERIFY) {
        // Local/dev fixture: record the receipt then check it.
        await store.verifyPayment({ txRef, did, planId, amount, period });
      } else {
        // Production: a trusted verifier must have posted the receipt.
        await store.assertPaymentReceipt({ txRef, did, planId, amount, period });
      }
    } catch (error) {
      return reply.code(409).send({
        error: error instanceof Error ? error.message : 'payment verification failed',
        code: 'receipt_required',
      });
    }
    return { verified: true, txRef, planId };
  });

  /**
   * Trusted payment-verifier callback. The external verifier checks the chain
   * transfer (amount, recipient, asset) and posts the resulting receipt here;
   * the app can then consume it through /billing/verify.
   */
  app.post<{
    Body: {
      txRef?: string;
      did?: string;
      planId?: string;
      amount?: number;
      period?: 'monthly' | 'yearly';
    };
  }>('/billing/receipt', async (request, reply) => {
    const expected = process.env.IDIF_CONFIRM_TOKEN;
    if (!expected || request.headers['x-idif-confirm-token'] !== expected) {
      return reply.code(401).send({ error: 'invalid confirmation token' });
    }
    const txRef = request.body?.txRef?.trim();
    const did = request.body?.did;
    const planId = request.body?.planId?.trim();
    const amount = Number(request.body?.amount);
    const period = request.body?.period ?? 'monthly';
    if (!txRef || txRef.length > 256) return reply.code(400).send({ error: 'invalid txRef' });
    if (!did || !isValidDid(did)) return reply.code(400).send({ error: 'invalid did' });
    if (!planId || planId.length > 128) return reply.code(400).send({ error: 'invalid planId' });
    if (!Number.isFinite(amount) || amount < 0) {
      return reply.code(400).send({ error: 'invalid amount' });
    }
    if (period !== 'monthly' && period !== 'yearly') {
      return reply.code(400).send({ error: 'invalid billing period' });
    }
    try {
      await store.recordPaymentReceipt({ txRef, did, planId, amount, period });
    } catch (error) {
      return reply.code(409).send({
        error: error instanceof Error ? error.message : 'receipt rejected',
      });
    }
    return { recorded: true, txRef, planId };
  });

  // ── push registration scaffolding ─────────────────────────────────────────

  const PUSH_PLATFORMS = ['android', 'ios', 'web', 'unknown'] as const;

  app.post<{
    Body: {
      did?: string;
      token?: string;
      platform?: string;
      ts?: number;
      sig?: string;
    };
  }>('/push/register', { bodyLimit: 16 * 1024 }, async (request, reply) => {
    if (overRateLimit(clientKey(request, 'push'), 30, 60_000)) {
      return reply.code(429).send({ error: 'too many registrations' });
    }
    const did = request.body?.did;
    const token = request.body?.token?.trim();
    const platform = request.body?.platform ?? 'unknown';
    const ts = Number(request.body?.ts);
    const sig = request.body?.sig;
    if (!did || !isValidDid(did)) return reply.code(400).send({ error: 'invalid did' });
    if (!token || token.length < 8 || token.length > 4096) {
      return reply.code(400).send({ error: 'invalid push token' });
    }
    if (!(PUSH_PLATFORMS as readonly string[]).includes(platform)) {
      return reply.code(400).send({ error: `platform must be one of ${PUSH_PLATFORMS.join('|')}` });
    }
    if (!Number.isFinite(ts) || Math.abs(Date.now() - ts) > 5 * 60 * 1000) {
      return reply.code(401).send({ error: 'stale or invalid timestamp' });
    }
    if (!sig || !verifyMessageSignature(did, `idif-push:${did}:${token}:${platform}:${ts}`, sig)) {
      return reply.code(401).send({ error: 'invalid signature' });
    }
    await store.registerPushToken({ did, token, platform });
    return { ok: true, devices: await store.pushTokenCount(did) };
  });

  app.post<{
    Body: { did?: string; title?: string; body?: string; data?: Record<string, unknown> };
  }>('/push/send', async (request, reply) => {
    const expected = process.env.IDIF_CONFIRM_TOKEN;
    if (!expected || request.headers['x-idif-confirm-token'] !== expected) {
      return reply.code(401).send({ error: 'invalid confirmation token' });
    }
    const did = request.body?.did;
    const title = request.body?.title;
    const body = request.body?.body;
    if (!did || !isValidDid(did)) return reply.code(400).send({ error: 'invalid did' });
    if (!title || title.length > 200 || !body || body.length > 1000) {
      return reply.code(400).send({ error: 'title/body required' });
    }
    const tokens = await store.pushTokens(did);
    if (tokens.length === 0) return { sent: 0 };
    const res = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify(tokens.map((to) => ({ to, title, body, data: request.body?.data }))),
    });
    return { sent: tokens.length, providerStatus: res.status };
  });

  app.get<{
    Querystring: {
      did?: string;
      kind?: string;
      q?: string;
      mine?: string;
      licensed?: string;
      docHash?: string;
      limit?: string;
    };
  }>(
    '/ip',
    async (request, reply) => {
      const mine = request.query.mine === '1';
      const licensed = request.query.licensed === '1';
      const authDid = bearerDid(request.headers);
      if ((mine || licensed) && !authDid) {
        return reply.code(401).send({ error: 'authentication required' });
      }
      const kind =
        request.query.kind && (IP_KINDS as readonly string[]).includes(request.query.kind)
          ? request.query.kind
          : undefined;
      const docHash = (request.query.docHash ?? '').trim().toLowerCase() || undefined;
      if (docHash && !/^[0-9a-f]{64}$/.test(docHash)) {
        return reply.code(400).send({ error: 'invalid docHash' });
      }
      return {
        items: await store.ipList({
          ownerDid: mine ? authDid! : undefined,
          licensedDid: licensed ? authDid! : undefined,
          kind,
          q: (request.query.q ?? '').trim() || undefined,
          docHash,
          limit: limitOf(request.query.limit),
        }),
      };
    },
  );

  app.get<{ Params: { id: string } }>('/ip/:id', async (request, reply) => {
    const id = request.params.id;
    if (!/^[0-9a-zA-Z_-]{1,128}$/.test(id)) return reply.code(400).send({ error: 'invalid ip id' });
    const detail = await store.ipDetail(id);
    if (!detail) return reply.code(404).send({ error: 'ip not found' });
    return detail;
  });

  app.get<{ Params: { id: string }; Querystring: { format?: string } }>(
    '/ip/:id/certificate',
    async (request, reply) => {
      const id = request.params.id;
      if (!/^[0-9a-zA-Z_-]{1,128}$/.test(id)) return reply.code(400).send({ error: 'invalid ip id' });
      const detail = await store.ipDetail(id);
      if (!detail) return reply.code(404).send({ error: 'ip not found' });
      const certificate = {
        title: detail.asset.title,
        ipId: detail.asset.ipId,
        owner: detail.asset.owner,
        ipKind: detail.asset.ipKind,
        docHash: detail.asset.docHash,
        txid: detail.asset.txid,
        anchorTxid: detail.asset.chainTxid,
        authoredAt: new Date(detail.asset.ts).toISOString(),
        anchoredAt: detail.asset.chainConfirmedAt ?? detail.asset.confirmedAt,
        chainConfirmedAt: detail.asset.chainConfirmedAt,
        authors: detail.asset.authors,
        licenses: detail.licenses.length,
        transfer: detail.transfer,
        issuer: 'IDIF',
      };
      if (request.query.format === 'json') return certificate;
      reply.header('content-type', 'text/html; charset=utf-8');
      return `<!doctype html>
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>IDIF certificate — ${escapeHtml(certificate.title)}</title>
  <body style="font:16px system-ui;background:#14110C;color:#E9E1D8;padding:32px;max-width:720px;margin:auto">
    <p style="color:#E0A01B;letter-spacing:.12em;text-transform:uppercase;font-size:12px">IDIF proof certificate</p>
    <h1>${escapeHtml(certificate.title)}</h1>
    <p>${escapeHtml(certificate.ipKind)} · ${escapeHtml(certificate.owner)}</p>
    <dl>
      <dt>IP id</dt><dd><code>${escapeHtml(certificate.ipId)}</code></dd>
      <dt>SHA-256 document hash</dt><dd><code>${escapeHtml(certificate.docHash ?? '—')}</code></dd>
      <dt>Anchor tx</dt><dd><code>${escapeHtml(certificate.anchorTxid ?? 'pending L1 confirmation')}</code></dd>
      <dt>Authored at</dt><dd>${escapeHtml(certificate.authoredAt)}</dd>
      <dt>Confirmed at</dt><dd>${escapeHtml(certificate.anchoredAt)}</dd>
      <dt>Licenses</dt><dd>${certificate.licenses}</dd>
    </dl>
  </body>`;
    },
  );

  app.get('/invites', async (request, reply) => {
    const viewer = bearerDid(request.headers);
    if (!viewer) return reply.code(401).send({ error: 'authentication required' });
    return { items: await store.invitesFor(viewer) };
  });

  app.get<{ Querystring: { did?: string; q?: string; mine?: string; limit?: string } }>(
    '/projects',
    async (request, reply) => {
      const mine = request.query.mine === '1';
      const authDid = bearerDid(request.headers);
      if (mine && !authDid) return reply.code(401).send({ error: 'authentication required' });
      return {
        items: await store.projectList({
          ownerDid: mine ? authDid! : undefined,
          viewerDid: authDid ?? undefined,
          q: (request.query.q ?? '').trim() || undefined,
          limit: limitOf(request.query.limit),
        }),
      };
    },
  );

  app.get<{ Params: { id: string } }>('/projects/:id', async (request, reply) => {
    const id = request.params.id;
    if (!/^[0-9a-f]{64}$/.test(id)) return reply.code(400).send({ error: 'invalid project id' });
    const detail = await store.projectDetail(id, bearerDid(request.headers) ?? undefined);
    if (!detail) return reply.code(404).send({ error: 'project not found' });
    return detail;
  });

  app.get<{ Querystring: { project?: string; did?: string; limit?: string } }>(
    '/project-applications',
    async (request, reply) => {
      const viewer = bearerDid(request.headers);
      if (!viewer) return reply.code(401).send({ error: 'authentication required' });
      const project = (request.query.project ?? '').trim();
      const requestedDid = (request.query.did ?? '').trim();
      if (requestedDid && requestedDid !== viewer) {
        return reply.code(403).send({ error: 'did does not match the session' });
      }
      if (project && !/^[0-9a-zA-Z_-]{1,128}$/.test(project)) {
        return reply.code(400).send({ error: 'invalid project id' });
      }
      if (!project && !requestedDid) {
        return reply.code(400).send({ error: 'project or did required' });
      }
      if (project && !(await store.projectAdmin(project, viewer))) {
        return reply.code(403).send({ error: 'project admin required' });
      }
      const items = await store.projectApplications({
        projectId: project || undefined,
        applicantDid: requestedDid || undefined,
      });
      return { items: items.slice(0, limitOf(request.query.limit)) };
    },
  );

  app.get('/payment-requests', async (request, reply) => {
    const viewer = bearerDid(request.headers);
    if (!viewer) return reply.code(401).send({ error: 'authentication required' });
    return { items: await store.paymentRequests(viewer, limitOf((request.query as { limit?: string }).limit)) };
  });

  app.get<{ Querystring: { limit?: string } }>('/plans', async (request) => ({
    items: await store.subscriptionPlans(limitOf(request.query.limit)),
  }));

  app.get('/subscriptions', async (request, reply) => {
    const viewer = bearerDid(request.headers);
    if (!viewer) return reply.code(401).send({ error: 'authentication required' });
    return { items: await store.subscriptions(viewer) };
  });

  app.get<{ Querystring: { did?: string } }>('/kyc', async (request, reply) => {
    const did = request.query.did;
    if (!did || !isValidDid(did)) return reply.code(400).send({ error: 'invalid did' });
    return { attestation: await store.kycAttestation(did) };
  });

  app.get<{ Querystring: { did?: string; status?: string; q?: string; mine?: string; limit?: string } }>(
    '/campaigns',
    async (request, reply) => {
      const mine = request.query.mine === '1';
      const viewer = bearerDid(request.headers);
      if (mine && !viewer) return reply.code(401).send({ error: 'authentication required' });
      return {
        items: await store.campaignList({
          ownerDid: mine ? viewer! : undefined,
          status: (request.query.status ?? '').trim() || undefined,
          q: (request.query.q ?? '').trim() || undefined,
          limit: limitOf(request.query.limit),
        }),
      };
    },
  );

  app.get<{ Params: { id: string } }>('/campaigns/:id', async (request, reply) => {
    const id = request.params.id;
    if (!/^[0-9a-zA-Z_-]{1,128}$/.test(id)) return reply.code(400).send({ error: 'invalid campaign id' });
    const detail = await store.campaignDetail(id, bearerDid(request.headers) ?? undefined);
    if (!detail) return reply.code(404).send({ error: 'campaign not found' });
    return detail;
  });

  app.get('/pledges', async (request, reply) => {
    const viewer = bearerDid(request.headers);
    if (!viewer) return reply.code(401).send({ error: 'authentication required' });
    return { items: await store.pledgesByBacker(viewer) };
  });

  /**
   * Trusted pledge settlement. The backer's signed record only requests the
   * payment; a verifier that matched the transfer to the campaign owner calls
   * this route. A client can never mark its own pledge settled.
   */
  app.post<{
    Params: { campaignId: string };
    Body: {
      backerDid?: string;
      txRef?: string;
      amount?: number;
      currency?: string;
      payeeDid?: string;
    };
  }>('/pledges/:campaignId/settle', async (request, reply) => {
    const expected = process.env.IDIF_CONFIRM_TOKEN;
    if (!expected || request.headers['x-idif-confirm-token'] !== expected) {
      return reply.code(401).send({ error: 'invalid confirmation token' });
    }
    const campaignId = request.params.campaignId;
    const backerDid = request.body?.backerDid;
    const payeeDid = request.body?.payeeDid;
    const txRef = request.body?.txRef?.trim();
    const currency = request.body?.currency;
    const amount = Number(request.body?.amount);
    if (!/^[0-9a-fA-F]{16,64}$/.test(campaignId)) {
      return reply.code(400).send({ error: 'invalid campaign id' });
    }
    if (!backerDid || !isValidDid(backerDid) || !payeeDid || !isValidDid(payeeDid)) {
      return reply.code(400).send({ error: 'backerDid and payeeDid are required' });
    }
    if (!txRef || txRef.length > 256) return reply.code(400).send({ error: 'invalid txRef' });
    if (!currency || currency.length > 8) return reply.code(400).send({ error: 'invalid currency' });
    if (!Number.isFinite(amount) || amount <= 0) {
      return reply.code(400).send({ error: 'invalid amount' });
    }
    const result = await store.settlePledge({
      campaignId,
      backerDid,
      txRef,
      amount,
      currency,
      payeeDid,
    });
    if (!result.settled) return reply.code(409).send({ error: result.reason ?? 'pledge not settled' });
    return { ok: true, settled: true };
  });

  app.post<{
    Params: { id: string };
    Body: { amount?: number; currency?: string; payeeDid?: string; txRef?: string };
  }>('/payouts/:id/settle', async (request, reply) => {
    const expected = process.env.IDIF_CONFIRM_TOKEN;
    if (!expected || request.headers['x-idif-confirm-token'] !== expected) {
      return reply.code(401).send({ error: 'invalid confirmation token' });
    }
    const id = request.params.id;
    if (!/^[0-9a-fA-F]{64}$/.test(id)) return reply.code(400).send({ error: 'invalid payout id (txid)' });
    const amount = Number(request.body?.amount);
    const currency = request.body?.currency;
    const payeeDid = request.body?.payeeDid;
    if (!Number.isFinite(amount) || amount < 0 || !currency || !payeeDid || !isValidDid(payeeDid)) {
      return reply.code(400).send({ error: 'amount, currency and payeeDid are required' });
    }
    const settled = await store.settlePayout({ txid: id.toLowerCase(), amount, currency, payeeDid, txRef: request.body?.txRef });
    return settled ? { ok: true, settled } : reply.code(409).send({ error: 'payout does not match the verified transfer' });
  });

  app.get<{ Params: { id: string } }>('/payouts/:id/verify', async (request, reply) => {
    const id = request.params.id;
    if (!/^[0-9a-fA-F]{64}$/.test(id)) return reply.code(400).send({ error: 'invalid payout id (txid)' });
    const payout = await store.payoutById(id.toLowerCase());
    if (!payout) return reply.code(404).send({ error: 'payout not found' });
    const settled = payout.status === 'settled';
    return { settled, payout, matchedAmount: payout.matchedAmount ?? null };
  });

  /** Premium matchmaking: term overlap over projects + IP assets. */
  app.get<{ Querystring: { q?: string; did?: string; limit?: string } }>('/idif/match', async (request, reply) => {
    const q = (request.query.q ?? '').trim();
    if (!q) return reply.code(400).send({ error: 'q required' });
    const did = bearerDid(request.headers);
    if (!did) return reply.code(401).send({ error: 'authentication required' });
    const active = (await store.subscriptions(did)).some((sub) => sub.active);
    if (!active) return reply.code(402).send({ error: 'subscription required' });

    const terms = q.toLowerCase().split(/\s+/).filter((term) => term.length > 1);
    const score = (value: string): number => {
      const haystack = value.toLowerCase();
      return terms.reduce((sum, term) => (haystack.includes(term) ? sum + 1 : sum), 0);
    };
    const [projects, ips] = await Promise.all([
      store.projectList({ limit: 200 }),
      store.ipList({ limit: 200 }),
    ]);
    const items = [
      ...projects.map((project) => ({
        kind: 'project' as const,
        id: project.projectId,
        title: project.title,
        score: score(`${project.title} ${project.stage ?? ''}`),
        ts: project.ts,
      })),
      ...ips.map((ip) => ({
        kind: 'ip' as const,
        id: ip.ipId,
        title: ip.title,
        score: score(`${ip.title} ${ip.ipKind} ${(ip.jurisdictions ?? []).join(' ')}`),
        ts: ip.ts,
      })),
    ]
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score || b.ts - a.ts)
      .slice(0, limitOf(request.query.limit, 20))
      .map(({ ts: _ts, ...item }) => item);
    return { items };
  });

  return app;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) =>
    char === '&'
      ? '&amp;'
      : char === '<'
        ? '&lt;'
        : char === '>'
          ? '&gt;'
          : char === '"'
            ? '&quot;'
            : '&#39;',
  );
}

async function createKycProviderSession(
  did: string,
  tier: string,
): Promise<{ reference: string; url: string }> {
  const base = KYC_PROVIDER_URL!.replace(/\/+$/, '');
  const path = process.env.KYC_PROVIDER_SESSION_PATH ?? '/sessions';
  const callbackUrl =
    process.env.KYC_CALLBACK_URL ??
    `${process.env.PUBLIC_BASE_URL ?? `http://localhost:${PORT}`}/kyc/callback`;
  const res = await fetch(`${base}${path}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      accept: 'application/json',
      ...(process.env.KYC_PROVIDER_API_KEY
        ? { authorization: `Bearer ${process.env.KYC_PROVIDER_API_KEY}` }
        : {}),
    },
    body: JSON.stringify({ did, tier, callbackUrl }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`KYC provider returned ${res.status}`);
  const body = (await res.json()) as { reference?: string; id?: string; url?: string };
  const reference = body.reference ?? body.id;
  if (!reference || !body.url) throw new Error('KYC provider response missing reference/url');
  return { reference, url: body.url };
}

async function main(): Promise<void> {
  if (!process.env.AUTH_SECRET) {
    throw new Error('AUTH_SECRET is required; refusing to start without session verification');
  }
  if (process.env.NODE_ENV === 'production' && AUTO_CONFIRM) {
    throw new Error('IDIF_AUTO_CONFIRM is not allowed in production');
  }
  if (process.env.NODE_ENV === 'production' && !CONFIRM_SERVICE) {
    throw new Error('IDIF_CONFIRM_SERVICE=1 is required in production');
  }
  const pool = createPool();
  const chain = chainRelayFromEnv();
  if (REQUIRE_CHAIN_CONFIRMATION && !chain) {
    throw new Error(
      'IDIF_CONFIRM_REQUIRE_CHAIN=1 requires an L1 relay (IDIF_CHAIN_ANCHOR=1)',
    );
  }
  const store = new IdifStore(pool, {
    autoConfirm: AUTO_CONFIRM,
    kycIssuer: KYC_ISSUER,
    chain,
    payments: paymentVerifierFromEnv(),
    requireChainConfirmation: REQUIRE_CHAIN_CONFIRMATION,
  });
  const app = buildServer(store);
  await ensureSchema(pool);
  // Start only after the schema exists so the recovery pass can read rows.
  const stopAnchors = store.startAnchorWorker();
  const stopConfirmation = CONFIRM_SERVICE
    ? store.startConfirmationWorker()
    : () => undefined;
  const stopSettlement = CONFIRM_SERVICE
    ? store.startSettlementWorker()
    : () => undefined;
  app.addHook('onClose', async () => {
    stopAnchors();
    stopConfirmation();
    stopSettlement();
    await pool.end();
  });
  await app.listen({ port: PORT, host: HOST });
  console.log(
    `idif-backend on :${PORT} (schema=idif, chain=${chain ? 'relay' : 'off'})`,
  );
  const shutdown = () => void app.close();
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main().catch((error) => {
  console.error(error);
  process.exit(1);
});
