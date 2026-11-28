import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import test from 'node:test';
import {
  didFromSeed,
  recordDigestHex,
  signDigestHex,
} from '../../services/backend/did.ts';
import { validateEvent } from './records.ts';

function signedIpEvent(tamper = false) {
  const seed = randomBytes(32);
  const did = didFromSeed(seed);
  const record = {
    type: 'social.ip-register',
    from: did,
    to: randomBytes(16).toString('hex'),
    title: 'Test claim',
    ipKind: 'copyright',
    docHash: randomBytes(32).toString('hex'),
    jurisdictions: ['US'],
    authors: [did],
    ts: Date.now(),
  };
  const sig = signDigestHex(seed, recordDigestHex(record));
  const signed = { ...record, sig, sigScheme: 'ed25519' };
  if (tamper) signed.title = 'Tampered claim';
  return {
    txid: randomBytes(32).toString('hex'),
    memoKey: 'social.v1',
    memoValue: JSON.stringify(signed),
    final: true,
  };
}

test('accepts a correctly signed IDIF record', () => {
  const result = validateEvent(signedIpEvent());
  assert.equal(result.ok, true);
  if (result.ok) assert.equal(result.record.type, 'social.ip-register');
});

test('rejects a tampered IDIF record', () => {
  const result = validateEvent(signedIpEvent(true));
  assert.equal(result.ok, false);
  if (!result.ok) assert.match(result.error, /signature/);
});

test('rejects unknown record types', () => {
  const event = signedIpEvent();
  event.memoValue = event.memoValue.replace('social.ip-register', 'social.follow');
  const result = validateEvent(event);
  assert.equal(result.ok, false);
  if (!result.ok) assert.match(result.error, /unsupported IDIF record type/);
});
