import {
  buildSocialRecord,
  canonicalRecordJson,
  projectGroupDisplayName,
} from '@/services/backend/records';
import {
  base58Decode,
  base58Encode,
  didFromSeed,
  ed25519PublicKeyFromDid,
  isValidDidKey,
  recordDigestHex,
  signDigestHex,
  verifyDigestHex,
} from '@/services/backend/did';

const SEED = new Uint8Array(32).fill(9);
const DID = 'did:key:z6MkwVDfCg9LbbY6xjH3EZk8YSFQZujV5Y4y1ZWeER9tDiN3';

describe('project group privacy', () => {
  const groupId = 'ab'.repeat(32);

  it('keeps a public project title on its group', () => {
    expect(
      projectGroupDisplayName({ visibility: 'public' }, 'Open project', groupId),
    ).toBe('Open project');
  });

  it('does not publish a private or invite-only project title', () => {
    for (const visibility of ['private', 'invite'] as const) {
      const label = projectGroupDisplayName(
        { visibility },
        'Secret acquisition target',
        groupId,
      );
      expect(label).not.toContain('Secret');
      expect(label).toContain(groupId.slice(0, 8));
    }
  });
});

describe('did:key crypto', () => {
  it('derives the dai-compatible Ed25519 did:key', () => {
    expect(didFromSeed(SEED)).toBe(DID);
    expect(isValidDidKey(DID)).toBe(true);
    expect(ed25519PublicKeyFromDid(DID)).toHaveLength(32);
  });

  it('round-trips base58', () => {
    const bytes = new Uint8Array([0, 0, 1, 2, 3, 250, 251, 252]);
    expect(base58Decode(base58Encode(bytes))).toEqual(bytes);
  });

  it('signs and verifies a record digest', () => {
    const digest = recordDigestHex({ b: 1, a: [{ z: true, y: 'x' }] });
    const sig = signDigestHex(SEED, digest);
    expect(verifyDigestHex(DID, digest, sig)).toBe(true);
    expect(verifyDigestHex(DID, recordDigestHex({ a: 1 }), sig)).toBe(false);
  });
});

describe('canonical record JSON', () => {
  it('sorts keys at every level and strips sig fields', () => {
    expect(
      canonicalRecordJson({
        z: 1,
        a: { d: 2, c: [{ b: 3, a: 4 }] },
        sig: 'ignored',
        sigScheme: 'ignored',
      }),
    ).toBe('{"a":{"c":[{"a":4,"b":3}],"d":2},"z":1}');
  });
});

describe('social record mapping', () => {
  const from = DID;
  const to = 'a'.repeat(32);

  it('maps and sanitises an ip-register payload', () => {
    const record = buildSocialRecord(
      'ip-register',
      {
        ipId: to,
        title: 'AquaLoop',
        kind: 'patent',
        docCid: 'cid:not-a-real-cid',
        docHash: '0xnot-a-real-hash',
        abstractCid: 'cid:also-bad',
        authors: [DID, 'did:idif:not-real'],
        license: 'proprietary',
        jurisdictions: ['US', 'EP'],
      } as never,
      from,
      to,
    );
    expect(record.type).toBe('social.ip-register');
    expect(record.ipKind).toBe('patent');
    expect(record.docCid).toBeUndefined();
    expect(record.abstractCid).toBeUndefined();
    expect(record.docHash).toMatch(/^[0-9a-f]{64}$/);
    expect(record.authors).toEqual([DID]);
  });

  it('maps dai board tasks to the chain lifecycle shape', () => {
    const taskId = 'd'.repeat(64);
    const created = buildSocialRecord(
      'dai-task',
      {
        taskId,
        title: 'Audit circuit constraints',
        description: 'Check the prover',
        status: 'open',
        tags: ['project:p1'],
      } as never,
      from,
      taskId,
    );
    expect(created).toMatchObject({
      type: 'social.dai-task',
      to: taskId,
      title: 'Audit circuit constraints',
      spec: 'Check the prover',
      status: 'pending',
      tags: ['project:p1'],
    });
    const done = buildSocialRecord(
      'dai-task',
      { taskId, title: '', status: 'done' } as never,
      from,
      taskId,
    );
    expect(done.status).toBe('done');
    expect(done.title).toBeUndefined();
  });

  it('maps blocks to the target DID', () => {
    const target = 'did:key:z6MkwVDfCg9LbbY6xjH3EZk8YSFQZujV5Y4y1ZWeER9tDiN3';
    expect(buildSocialRecord('block', { targetDid: target }, from, target)).toMatchObject({
      type: 'social.block',
      to: target,
    });
  });

  it('maps follows to the target DID', () => {
    const target = 'did:key:z6MkwVDfCg9LbbY6xjH3EZk8YSFQZujV5Y4y1ZWeER9tDiN3';
    expect(buildSocialRecord('follow', { targetDid: target }, from, target)).toMatchObject({
      type: 'social.follow',
      from,
      to: target,
    });
    expect(buildSocialRecord('unfollow', { targetDid: target }, from, target)).toMatchObject({
      type: 'social.unfollow',
      from,
      to: target,
    });
  });

  it('anchors a live post to its content cid, not a post id', () => {    const cid = 'c'.repeat(64);
    const record = buildSocialRecord(
      'post-anchor',
      {
        postId: cid,
        cid,
        body: 'hello world',
        mime: 'text/plain',
        images: [cid, 'not-a-cid'],
      } as never,
      from,
      cid,
    );
    expect(record.type).toBe('social.post-anchor');
    expect(record.to).toBe(cid);
    expect(record.mime).toBe('text/plain');
    expect(record.images).toEqual([cid]);
    // The body lives at the content blob; it is not duplicated on chain.
    expect(record.body).toBeUndefined();
  });

  it('omits invalid ISO worklog periods', () => {    const record = buildSocialRecord(
      'worklog',
      {
        projectId: 'b'.repeat(64),
        hours: 3,
        desc: 'CAD',
        periodStart: '',
        periodEnd: 'not-a-date',
        status: 'submitted',
        memberDid: from,
      } as never,
      from,
      'b'.repeat(64),
    );
    expect(record.periodStart).toBeUndefined();
    expect(record.periodEnd).toBeUndefined();
    expect(record.hours).toBe(3);
  });

  it('requires a 64-hex group id for a project', () => {
    expect(() =>
      buildSocialRecord(
        'project',
        { groupId: 'project-1', title: 'P', stage: 'idea', visibility: 'public' } as never,
        from,
        'project-1',
      ),
    ).toThrow(/group id/i);
  });

  it('keeps project visibility in the signed record', () => {
    const record = buildSocialRecord(
      'project',
      {
        groupId: 'b'.repeat(64),
        title: 'Public project',
        stage: 'idea',
        visibility: 'public',
      } as never,
      from,
      'b'.repeat(64),
    );
    expect(record.visibility).toBe('public');
  });

  it('does not anchor "open" milestone plans', () => {
    expect(() =>
      buildSocialRecord(
        'campaign-milestone',
        { campaignId: 'c'.repeat(32), index: 0, title: 'M', amount: 1, status: 'open' } as never,
        from,
        'c'.repeat(32),
      ),
    ).toThrow(/OPEN_MILESTONE_NOT_ON_CHAIN/);
  });

  it('maps campaign deadlines from ISO strings to epoch ms', () => {
    const record = buildSocialRecord(
      'campaign',
      {
        campaignId: 'c'.repeat(32),
        title: 'Campaign',
        model: 'reward',
        goal: 100,
        currency: 'BIG',
        valueUsd: 50,
        deadline: '2026-12-31T23:59:59.000Z',
        termsCid: 'cid:bad',
        status: 'open',
      } as never,
      from,
      'c'.repeat(32),
    );
    expect(record.deadline).toBe(Date.parse('2026-12-31T23:59:59.000Z'));
    expect(record.campaignModel).toBe('reward');
    expect(record.summaryCid).toBeUndefined();
  });
});
