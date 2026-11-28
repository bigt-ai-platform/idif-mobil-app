import { PQKey } from 'bigt-ai-ts/dist/net/bigt-ai/crypto/pq/PQKey';
import { PQConstants } from 'bigt-ai-ts/dist/net/bigt-ai/crypto/pq/PQConstants';
import { SignatureBundle } from 'bigt-ai-ts/dist/net/bigt-ai/crypto/pq/SignatureBundle';
import { Sha256Hash } from 'bigt-ai-ts/dist/net/bigt-ai/core/Sha256Hash';
import { Utils } from 'bigt-ai-ts/dist/net/bigt-ai/utils/Utils';

import {
  EQUITY_OWNER_PROOF_DOMAIN,
  equityIssueMessage,
  equityLegalDocHash,
  pqKeyFromStoredPrivateKey,
  signEquityOwnerProof,
} from '@/services/equityClient';

function verifyProof(message: string, pubkey: string, signature: string): boolean {
  const constants = PQConstants as unknown as { TX_DOMAIN: string };
  const prior = constants.TX_DOMAIN;
  constants.TX_DOMAIN = EQUITY_OWNER_PROOF_DOMAIN;
  try {
    return PQKey.verify(
      Sha256Hash.of(new TextEncoder().encode(message)),
      SignatureBundle.deserialize(Utils.HEX.decode(signature)),
      Utils.HEX.decode(pubkey),
    );
  } finally {
    constants.TX_DOMAIN = prior;
  }
}

describe('equity owner proof', () => {
  it('loads the expanded private key stored by the app wallet', () => {
    const seedKey = PQKey.fromPrivateKeyHex('03'.repeat(32));
    const stored = seedKey.getPrivateKeyHex();
    expect(stored.length).toBeGreaterThan(128);
    const restored = pqKeyFromStoredPrivateKey(stored);
    expect(restored.getPublicKeyAsHex()).toBe(seedKey.getPublicKeyAsHex());
  });

  it('still accepts seed-format imported keys', () => {
    const key = pqKeyFromStoredPrivateKey('03'.repeat(32));
    expect(key.getPublicKeyAsHex()).toMatch(/^05[0-9a-f]+$/);
  });

  it('signs the exact terms under the dedicated proof domain', () => {
    const key = pqKeyFromStoredPrivateKey(
      PQKey.fromPrivateKeyHex('03'.repeat(32)).getPrivateKeyHex(),
    );
    const pubkey = key.getPublicKeyAsHex();
    const message = equityIssueMessage({
      campaignId: 'campaign-1',
      tokenId: 'ab'.repeat(32),
      model: 'public-equity',
      ownerPubkey: pubkey,
      totalUnits: 2000,
      legalDocHash: equityLegalDocHash('34'.repeat(32)),
    });
    const signature = signEquityOwnerProof(key, message);
    expect(verifyProof(message, pubkey, signature)).toBe(true);
    expect(verifyProof(`${message}:tampered`, pubkey, signature)).toBe(false);

    // The chain transaction domain is a different proof domain.
    const chainSignature = Utils.HEX.encode(
      key.sign(Sha256Hash.of(new TextEncoder().encode(message))).serialize(),
    );
    expect(verifyProof(message, pubkey, chainSignature)).toBe(false);
  });
});
