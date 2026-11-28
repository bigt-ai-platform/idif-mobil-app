import { PQKey } from 'bigt-ai-ts/dist/net/bigt-ai/crypto/pq/PQKey';
import { PQConstants } from 'bigt-ai-ts/dist/net/bigt-ai/crypto/pq/PQConstants';
import { Sha256Hash } from 'bigt-ai-ts/dist/net/bigt-ai/core/Sha256Hash';
import { Utils } from 'bigt-ai-ts/dist/net/bigt-ai/utils/Utils';

import { useWalletStore } from '@/store/walletStore';
import { issueEquityToken } from './backend/api';
import { sha256Hex, utf8 } from './backend/did';

/**
 * Dedicated domain for the campaign-owner issuance proof. It must match
 * `EQUITY_OWNER_PROOF_DOMAIN` in idif-backend/src/equity.ts exactly.
 */
export const EQUITY_OWNER_PROOF_DOMAIN = 'IDIF-EQUITY-OWNER-PROOF-v1';

export function equityTokenId(campaignId: string, ownerDid: string): string {
  return sha256Hex(utf8(`equity:${campaignId}:${ownerDid}`));
}

export function equityLegalDocHash(termsCid: string): string {
  return sha256Hex(utf8(`terms:${termsCid}`));
}

export function equityIssueMessage(input: {
  campaignId: string;
  tokenId: string;
  model: string;
  ownerPubkey: string;
  totalUnits: number;
  legalDocHash: string;
}): string {
  return `idif-equity:${input.campaignId}:${input.tokenId}:${input.model}:${input.ownerPubkey}:${input.totalUnits}:${input.legalDocHash}`;
}

/**
 * Wallet files persist `PQKey.getPrivateKeyHex()`, which is the expanded
 * private-key encoding, not a 32/64-byte seed. Accept both so app-created and
 * imported seed-format keys sign the same proof.
 */
export function pqKeyFromStoredPrivateKey(privateKeyHex: string): PQKey {
  const raw = Utils.HEX.decode(privateKeyHex.trim());
  if (raw.length === 32 || raw.length === 64) {
    return PQKey.fromPrivateKeyHex(privateKeyHex.trim());
  }
  return PQKey.fromPrivateKey(raw);
}

function withOwnerProofDomain<T>(fn: () => T): T {
  const constants = PQConstants as unknown as { TX_DOMAIN: string };
  const prior = constants.TX_DOMAIN;
  constants.TX_DOMAIN = EQUITY_OWNER_PROOF_DOMAIN;
  try {
    return fn();
  } finally {
    constants.TX_DOMAIN = prior;
  }
}

/** Sign the exact issuance message with the owner-proof domain. */
export function signEquityOwnerProof(key: PQKey, message: string): string {
  return withOwnerProofDomain(() =>
    Utils.HEX.encode(
      key.sign(Sha256Hash.of(utf8(message))).serialize(),
    ),
  );
}

/**
 * Sign the exact issuance terms with the campaign owner's PQ wallet and submit
 * the idempotent issuance request. Reusing the same campaign id resumes the
 * backend issuance row instead of minting a second token.
 */
export async function signAndIssueEquity(input: {
  campaignId: string;
  title: string;
  model: 'public-equity' | 'private-equity';
  goal: number;
  termsCid: string;
  ownerDid: string;
}): Promise<Awaited<ReturnType<typeof issueEquityToken>>> {
  const wallet = useWalletStore.getState().wallet;
  if (!wallet) throw new Error('Unlock your wallet to issue the equity token');
  if ((wallet.wallet.keyType ?? 'PQ') !== 'PQ') {
    throw new Error('The campaign owner key must be a post-quantum wallet key');
  }
  const key = pqKeyFromStoredPrivateKey(wallet.wallet.privateKey);
  const ownerPubkey = key.getPublicKeyAsHex();
  if (
    wallet.wallet.pubkey &&
    wallet.wallet.pubkey.toLowerCase() !== ownerPubkey.toLowerCase()
  ) {
    throw new Error('Stored wallet public key does not match its private key');
  }
  const tokenId = equityTokenId(input.campaignId, input.ownerDid);
  const totalUnits = Math.max(1, Math.round(input.goal * 2));
  const legalDocHash = equityLegalDocHash(input.termsCid);
  const message = equityIssueMessage({
    campaignId: input.campaignId,
    tokenId,
    model: input.model,
    ownerPubkey,
    totalUnits,
    legalDocHash,
  });
  const ownerSignature = signEquityOwnerProof(key, message);
  return issueEquityToken({
    campaignId: input.campaignId,
    tokenId,
    ownerPubkey,
    ownerSignature,
    legalDocHash,
    totalUnits,
  });
}
