import { buildState } from '@/domain/projectors';
import type {
  ChainStatus,
  PayloadMap,
  RecordType,
  SignedRecord,
} from '@/types/records';
import {
  ACCOUNT_EXPORT_SCHEMA,
  ACCOUNT_EXPORT_SCHEMA_VERSION,
  accountExportFileName,
  buildAccountExportPayload,
  redactExportValue,
  selectAccountExportData,
} from '@/services/accountExport';

const ALICE = 'did:idif:alice';
const BOB = 'did:idif:bob';

const GROUP_ALICE = 'group-alice';
const GROUP_BOB = 'group-bob';
const GROUP_MEMBER = 'group-member';

const PROJECT_ALICE = 'project-alice';
const PROJECT_BOB = 'project-bob';
const PROJECT_MEMBER = 'project-member';

const CAMPAIGN_ALICE = 'campaign-alice';
const CAMPAIGN_BOB = 'campaign-bob';
const CAMPAIGN_MEMBER = 'campaign-member';

function record<T extends RecordType>(
  type: T,
  from: string,
  to: string,
  payload: PayloadMap[T],
  txid: string,
  status: ChainStatus = 'confirmed',
): SignedRecord<T> {
  return {
    type,
    from,
    to,
    payload,
    sig: `mock:${txid}`,
    sigScheme: 'mldsa-mock',
    txid,
    status,
    final: status === 'confirmed',
    ts: '2026-11-29T12:00:00.000Z',
  };
}

function fixtureRecords(): SignedRecord[] {
  return [
    record('project', ALICE, PROJECT_ALICE, {
      groupId: GROUP_ALICE,
      title: 'Alice project',
      stage: 'prototype',
      visibility: 'private',
    }, 'tx-project-alice'),
    record('project', BOB, PROJECT_BOB, {
      groupId: GROUP_BOB,
      title: 'Bob project',
      stage: 'idea',
      visibility: 'public',
    }, 'tx-project-bob'),
    record('project', BOB, PROJECT_MEMBER, {
      groupId: GROUP_MEMBER,
      title: 'Shared project',
      stage: 'idea',
      visibility: 'invite',
    }, 'tx-project-member'),

    record('group-create', ALICE, GROUP_ALICE, {
      groupId: GROUP_ALICE,
      title: 'Alice team',
      ownerDid: ALICE,
    }, 'tx-group-alice'),
    record('group-create', BOB, GROUP_BOB, {
      groupId: GROUP_BOB,
      title: 'Bob team',
      ownerDid: BOB,
    }, 'tx-group-bob'),
    record('group-create', BOB, GROUP_MEMBER, {
      groupId: GROUP_MEMBER,
      title: 'Shared team',
      ownerDid: BOB,
    }, 'tx-group-member'),
    record('group-invite', BOB, GROUP_MEMBER, {
      groupId: GROUP_MEMBER,
      inviteeDid: ALICE,
      role: 'Contributor',
      status: 'accepted',
    }, 'tx-invite-alice'),
    record('group-invite', BOB, GROUP_BOB, {
      groupId: GROUP_BOB,
      inviteeDid: BOB,
      role: 'Owner',
      status: 'accepted',
    }, 'tx-invite-bob'),

    record('campaign', ALICE, CAMPAIGN_ALICE, {
      projectId: PROJECT_ALICE,
      title: 'Alice campaign',
      model: 'reward',
      goal: 1000,
      currency: 'BIG',
      valueUsd: 500,
      deadline: '2027-01-01T00:00:00.000Z',
      termsCid: 'cid:alice',
      status: 'open',
    }, 'tx-campaign-alice'),
    record('campaign', BOB, CAMPAIGN_BOB, {
      projectId: PROJECT_BOB,
      title: 'Bob campaign',
      model: 'free',
      goal: 1000,
      currency: 'BIG',
      valueUsd: 500,
      deadline: '2027-01-01T00:00:00.000Z',
      termsCid: 'cid:bob',
      status: 'open',
    }, 'tx-campaign-bob'),
    record('campaign', BOB, CAMPAIGN_MEMBER, {
      projectId: PROJECT_MEMBER,
      title: 'Shared campaign',
      model: 'reward',
      goal: 1000,
      currency: 'BIG',
      valueUsd: 500,
      deadline: '2027-01-01T00:00:00.000Z',
      termsCid: 'cid:member',
      status: 'open',
    }, 'tx-campaign-member'),

    record('worklog', ALICE, PROJECT_ALICE, {
      projectId: PROJECT_ALICE,
      hours: 2,
      desc: 'Alice work',
      periodStart: '2026-11-01',
      periodEnd: '2026-11-08',
      status: 'settled',
      memberDid: ALICE,
    }, 'tx-worklog-alice'),
    record('worklog', BOB, PROJECT_MEMBER, {
      projectId: PROJECT_MEMBER,
      hours: 3,
      desc: 'Bob work on shared project',
      periodStart: '2026-11-01',
      periodEnd: '2026-11-08',
      status: 'settled',
      memberDid: BOB,
    }, 'tx-worklog-member'),
    record('worklog', BOB, PROJECT_BOB, {
      projectId: PROJECT_BOB,
      hours: 4,
      desc: 'Bob private work',
      periodStart: '2026-11-01',
      periodEnd: '2026-11-08',
      status: 'settled',
      memberDid: BOB,
    }, 'tx-worklog-bob'),

    record('pledge', BOB, CAMPAIGN_ALICE, {
      campaignId: CAMPAIGN_ALICE,
      amount: 100,
      currency: 'BIG',
      settlementVerified: true,
    }, 'tx-pledge-alice-campaign'),
    record('pledge', BOB, CAMPAIGN_MEMBER, {
      campaignId: CAMPAIGN_MEMBER,
      amount: 200,
      currency: 'BIG',
      settlementVerified: true,
    }, 'tx-pledge-member-campaign'),
    record('pledge', BOB, CAMPAIGN_BOB, {
      campaignId: CAMPAIGN_BOB,
      amount: 300,
      currency: 'BIG',
      settlementVerified: true,
    }, 'tx-pledge-bob-campaign'),

    record('payout', BOB, ALICE, {
      projectId: PROJECT_BOB,
      toDid: ALICE,
      amount: 390,
      token: 'BIG',
      worklogIds: ['tx-worklog-bob'],
      txRef: 'BIG-TX-390',
      settlementVerified: true,
    }, 'tx-payout-to-alice'),
    record('dai-task', BOB, 'task-1', {
      taskId: 'task-1',
      projectId: PROJECT_BOB,
      title: 'Bob private task',
      assignee: ALICE,
      status: 'open',
      createdBy: BOB,
    }, 'tx-task-assigned-alice'),

    record('profile', BOB, BOB, {
      displayName: 'Bob',
      role: 'creator',
    }, 'tx-profile-bob'),
  ];
}

function collectKeys(value: unknown, out: string[] = []): string[] {
  if (Array.isArray(value)) {
    value.forEach((entry) => collectKeys(entry, out));
    return out;
  }
  if (value && typeof value === 'object') {
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      out.push(key);
      collectKeys(entry, out);
    }
  }
  return out;
}

describe('account export selection', () => {
  it('includes the user records, projects, memberships and linked campaigns only', () => {
    const records = fixtureRecords();
    const selection = selectAccountExportData({
      did: ALICE,
      records,
      state: buildState(records),
    });
    const txids = selection.records.map((entry) => entry.txid);

    expect(selection.projects.map((project) => project.id).sort()).toEqual([
      PROJECT_ALICE,
      PROJECT_MEMBER,
    ]);
    expect(selection.projects).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: PROJECT_ALICE, role: 'owner' }),
        expect.objectContaining({ id: PROJECT_MEMBER, role: 'member' }),
      ]),
    );

    expect(txids).toEqual(
      expect.arrayContaining([
        'tx-project-alice',
        'tx-worklog-alice',
        'tx-campaign-alice',
        'tx-pledge-alice-campaign',
        'tx-project-member',
        'tx-worklog-member',
        'tx-campaign-member',
        'tx-pledge-member-campaign',
        'tx-payout-to-alice',
        'tx-task-assigned-alice',
      ]),
    );
    expect(txids).not.toEqual(
      expect.arrayContaining([
        'tx-project-bob',
        'tx-worklog-bob',
        'tx-campaign-bob',
        'tx-pledge-bob-campaign',
        'tx-profile-bob',
        'tx-invite-bob',
      ]),
    );

    expect(selection.counts).toEqual({
      projects: selection.projects.length,
      records: selection.records.length,
    });
  });

  it('includes a record that names the DID without being authored by it', () => {
    const records = [
      record('worklog', BOB, PROJECT_BOB, {
        projectId: PROJECT_BOB,
        hours: 1,
        desc: 'Referenced collaborator',
        periodStart: '2026-11-01',
        periodEnd: '2026-11-02',
        status: 'submitted',
        memberDid: ALICE,
      }, 'tx-referenced-worklog'),
      record('profile', BOB, BOB, {
        displayName: 'Bob',
        role: 'creator',
      }, 'tx-unrelated-profile'),
    ];

    const selection = selectAccountExportData({
      did: ALICE,
      records,
      state: buildState(records),
    });

    expect(selection.records.map((entry) => entry.txid)).toEqual([
      'tx-referenced-worklog',
    ]);
  });
});

describe('account export payload', () => {
  it('builds a versioned payload with counts and only safe settings', () => {
    const records = fixtureRecords();
    const selection = selectAccountExportData({
      did: ALICE,
      records,
      state: buildState(records),
    });
    const now = new Date('2026-11-29T13:05:00.000Z');

    const payload = buildAccountExportPayload({
      did: ALICE,
      profile: { name: 'Alice', did: ALICE },
      settings: {
        locale: 'en',
        smartIdEnabled: true,
        simulateFailure: true,
        settlementFailureReason: 'timeout',
      },
      selection,
      now,
    });

    expect(payload.schema).toBe(ACCOUNT_EXPORT_SCHEMA);
    expect(payload.schemaVersion).toBe(ACCOUNT_EXPORT_SCHEMA_VERSION);
    expect(payload.exportedAt).toBe(now.toISOString());
    expect(payload.did).toBe(ALICE);
    expect(payload.profile).toEqual({ name: 'Alice', did: ALICE });
    expect(payload.counts).toEqual({
      projects: selection.projects.length,
      records: selection.records.length,
    });
    expect(payload.settings).toEqual({ locale: 'en', smartIdEnabled: true });
    expect(payload.note).toMatch(/does not include secrets/i);
  });

  it('recursively removes secret keys but keeps a payout token', () => {
    const records = [
      record('payout', ALICE, 'payout-1', {
        projectId: PROJECT_ALICE,
        toDid: ALICE,
        amount: 10,
        token: 'BIG',
        worklogIds: [],
        txRef: 'tx-ref',
        settlementVerified: true,
        privateKey: 'do-not-export',
        seed: 'also-secret',
        mnemonic: 'never',
        recoveryPhrase: 'never',
        password: 'never',
        passwordHash: 'never',
        walletPassword: 'never',
        pinHash: 'never',
        sessionToken: 'never',
        apiKey: 'never',
        keyMaterial: 'never',
        dek: 'never',
        secret: 'never',
        nested: {
          seedHex: 'never',
          private_key: 'never',
          token: 'KEEP',
          accessToken: 'never',
        },
      } as PayloadMap['payout'] & Record<string, unknown>, 'tx-secret'),
    ];
    const selection = selectAccountExportData({
      did: ALICE,
      records,
      state: buildState(records),
    });

    const payload = buildAccountExportPayload({
      did: ALICE,
      profile: { name: 'Alice', seed: 'secret', privateKey: 'secret' },
      settings: {
        locale: 'en',
        password: 'secret',
        sessionToken: 'secret',
      },
      selection,
      now: new Date('2026-11-29T13:05:00.000Z'),
    });

    const keys = collectKeys(payload);
    for (const key of [
      'seed',
      'seedHex',
      'privateKey',
      'private_key',
      'mnemonic',
      'recoveryPhrase',
      'password',
      'passwordHash',
      'walletPassword',
      'pinHash',
      'sessionToken',
      'accessToken',
      'apiKey',
      'keyMaterial',
      'dek',
      'secret',
    ]) {
      expect(keys).not.toContain(key);
    }

    expect(JSON.stringify(payload)).toContain('"token":"BIG"');
    expect(JSON.stringify(payload)).toContain('"token":"KEEP"');
  });

  it('redacts secret keys from arbitrary nested values', () => {
    expect(
      redactExportValue({
        keep: 1,
        token: 'BIG',
        walletFile: 'secret',
        walletPassword: 'secret',
        api_key: 'secret',
        keyMaterial: 'secret',
        dek: 'secret',
        children: [
          {
            accessToken: 'secret',
            refreshToken: 'secret',
            pinHash: 'secret',
            passwordHash: 'secret',
            keep: true,
          },
        ],
      }),
    ).toEqual({
      keep: 1,
      token: 'BIG',
      children: [{ keep: true }],
    });
  });
});

describe('account export filename', () => {
  it('uses a sanitized DID suffix and a deterministic UTC timestamp', () => {
    expect(
      accountExportFileName('did:key:z6MkExample', new Date('2026-11-29T13:05:00.000Z')),
    ).toBe('idif-export-z6MkExample-20261129-1305.json');
    expect(
      accountExportFileName('did:idif:Alice Smith', new Date('2026-01-02T03:04:59.000Z')),
    ).toBe('idif-export-Alice-Smith-20260102-0304.json');
    expect(
      accountExportFileName('did:idif:', new Date('2026-01-02T03:04:00.000Z')),
    ).toBe('idif-export-account-20260102-0304.json');
  });

  it('can be derived from the payload timestamp', () => {
    const records = fixtureRecords();
    const selection = selectAccountExportData({
      did: ALICE,
      records,
      state: buildState(records),
    });
    const payload = buildAccountExportPayload({
      did: ALICE,
      profile: {},
      settings: {},
      selection,
      now: new Date('2026-11-29T13:05:00.000Z'),
    });

    expect(accountExportFileName(payload.did, new Date(payload.exportedAt))).toBe(
      'idif-export-alice-20261129-1305.json',
    );
  });
});
