import assert from 'node:assert/strict';
import test from 'node:test';
import { PQKey } from 'bigt-ai-ts/dist/net/bigt-ai/crypto/pq/PQKey.js';
import { Sha256Hash } from 'bigt-ai-ts/dist/net/bigt-ai/core/Sha256Hash.js';
import { Utils } from 'bigt-ai-ts/dist/net/bigt-ai/core/Utils.js';
import {
  approveEquityToken,
  buildEquityToken,
  equityIssueMessage,
  equityLegalDocHash,
  signEquityOwnerProof,
  validateEquityMint,
  verifyEquityOwnerSignature,
} from './equity.ts';

const VALID = {
  tokenId: 'ab'.repeat(32),
  name: 'Acme equity',
  symbol: 'EQ-ABC123',
  totalUnits: 1000,
  ownerPubkey: `05${'cd'.repeat(64)}`,
  ownerDid: 'did:key:z6MkwVDfCg9LbbY6xjH3EZk8YSFQZujV5Y4y1ZWeER9tDiN3',
  legalDocHash: 'ef'.repeat(32),
};

test('accepts a fixed-supply equity mint request', () => {
  assert.equal(validateEquityMint(VALID), null);
});

test('rejects malformed equity mint requests', () => {
  assert.match(
    validateEquityMint({ ...VALID, tokenId: 'not-hex' }) ?? '',
    /tokenId/,
  );
  assert.match(
    validateEquityMint({ ...VALID, totalUnits: 0 }) ?? '',
    /totalUnits/,
  );
  assert.match(
    validateEquityMint({ ...VALID, totalUnits: 1.5 }) ?? '',
    /totalUnits/,
  );
  assert.match(
    validateEquityMint({ ...VALID, ownerPubkey: '02deadbeef' }) ?? '',
    /ownerPubkey/,
  );
  assert.match(
    validateEquityMint({ ...VALID, name: '' }) ?? '',
    /token name/,
  );
});

test('approval requires operator configuration', async () => {
  const expected = {
    tokenId: VALID.tokenId,
    ownerPubkey: VALID.ownerPubkey,
    ownerDid: VALID.ownerDid,
    legalDocHash: VALID.legalDocHash,
    totalUnits: VALID.totalUnits,
  };
  await assert.rejects(
    approveEquityToken(expected, null),
    /not configured/,
  );
  await assert.rejects(
    approveEquityToken(expected, {
      url: 'http://127.0.0.1:1',
      issuerKeyHex: '03'.repeat(32),
      network: 'test',
    }),
    /unreachable/,
  );
});

test('mints the token with the equity security profile', () => {
  const token = buildEquityToken(VALID, 'ab'.repeat(32));
  const entries = token.getTokenKeyValues()?.getKeyvalues() ?? [];
  const values = new Map(
    entries.map((entry: { getKey(): string; getValue(): string }) => [
      entry.getKey(),
      entry.getValue(),
    ]),
  );
  assert.equal(values.get('asset.class'), 'equity');
  assert.equal(values.get('asset.issuer'), VALID.ownerDid);
  assert.equal(values.get('asset.legalDocHash'), VALID.legalDocHash);
  assert.equal(values.get('asset.authorizedShares'), String(VALID.totalUnits));
  assert.equal(token.getAmount(), BigInt(VALID.totalUnits));
  assert.equal(token.isTokenstop(), true);
});

test('owner signature binds the wallet to the exact issuance terms', () => {
  const key = PQKey.fromPrivateKeyHex('03'.repeat(32));
  const ownerPubkey = Utils.HEX.encode(key.getPublicKeyBytes());
  const message = equityIssueMessage({
    campaignId: 'ab'.repeat(16),
    tokenId: VALID.tokenId,
    model: 'public-equity',
    ownerPubkey,
    totalUnits: VALID.totalUnits,
    legalDocHash: VALID.legalDocHash,
  });
  const signature = signEquityOwnerProof(key, message);
  assert.equal(verifyEquityOwnerSignature(message, ownerPubkey, signature), true);
  assert.equal(
    verifyEquityOwnerSignature(`${message}:tampered`, ownerPubkey, signature),
    false,
  );
});

test('owner proof uses a dedicated domain and does not depend on seed format', () => {
  const expanded = PQKey.fromPrivateKeyHex('03'.repeat(32));
  const expandedKey = PQKey.fromPrivateKey(expanded.getPrivateKeyBytes());
  const message = 'idif-equity:proof-vector';
  const signature = signEquityOwnerProof(expandedKey, message);
  assert.equal(
    verifyEquityOwnerSignature(
      message,
      Utils.HEX.encode(expandedKey.getPublicKeyBytes()),
      signature,
    ),
    true,
  );
  // A proof signed under the chain transaction domain must not verify.
  const chainSignature = Utils.HEX.encode(
    expandedKey
      .sign(Sha256Hash.of(new TextEncoder().encode(message)))
      .serialize(),
  );
  assert.equal(
    verifyEquityOwnerSignature(
      message,
      Utils.HEX.encode(expandedKey.getPublicKeyBytes()),
      chainSignature,
    ),
    false,
  );
});

test('legal document hash mirrors the app terms commitment', () => {
  assert.equal(
    equityLegalDocHash('bafy-terms'),
    '698f6972c6cc9c871a967c8e2f3da7d3f094e5019769b86aa1561572518be6de',
  );
});
