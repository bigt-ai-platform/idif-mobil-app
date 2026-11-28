import assert from 'node:assert/strict';
import test from 'node:test';
import { anchorPayload, commitmentEnvelope } from './anchor.ts';

test('public records are anchored in full', () => {
  const record = {
    type: 'social.ip-register',
    from: 'did:key:zPublic',
    to: 'ip-1',
    title: 'Public registry entry',
    ipKind: 'copyright',
    ts: 1,
  };
  assert.deepEqual(anchorPayload(record), { record });
});

test('private project payload becomes a commitment envelope', () => {
  const record = {
    type: 'social.project',
    from: 'did:key:zOwner',
    to: 'group-1',
    title: 'Secret project',
    summaryCid: 'cid',
    visibility: 'private',
    ts: 2,
    sig: 'cafe',
    sigScheme: 'ed25519',
  };
  const { record: payload } = anchorPayload(record);
  assert.ok(payload);
  assert.equal(payload.type, 'social.anchor');
  assert.equal(payload.recordType, 'social.project');
  assert.equal(payload.title, undefined);
  assert.equal(payload.summaryCid, undefined);
  assert.equal(payload.sig, 'cafe');
  assert.match(String(payload.commitment), /^[0-9a-f]{64}$/);
});

test('anonymous pledges are not published', () => {
  const { record, reason } = anchorPayload({
    type: 'social.pledge',
    from: 'did:key:zBacker',
    to: 'campaign-1',
    amount: 10,
    anon: true,
    ts: 3,
  });
  assert.equal(record, null);
  assert.match(reason ?? '', /anonymous pledge/);
});

test('financial payloads are committed without amounts', () => {
  const { record } = anchorPayload({
    type: 'social.payout',
    from: 'did:key:zPayer',
    to: 'project-1',
    toDid: 'did:key:zPayee',
    amount: 500,
    currency: 'BIG',
    ts: 4,
  });
  assert.equal(record?.type, 'social.anchor');
  assert.equal(record?.amount, undefined);
  assert.equal(record?.toDid, undefined);
});

test('commitment is stable for the same record', () => {
  const record = {
    type: 'social.worklog',
    from: 'did:key:zMember',
    to: 'project-1',
    hours: 2,
    description: 'private work',
    ts: 5,
  };
  assert.equal(
    commitmentEnvelope(record).commitment,
    commitmentEnvelope({ ...record }).commitment,
  );
});
