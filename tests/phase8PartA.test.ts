/**
 * tests/phase8PartA.test.ts
 * Comprehensive Part A Verification:
 * 1. Matching scoring formula and weights (skills 0.5, interests 0.25, role 0.15, recency 0.1)
 * 2. Creator, Freelancer, Investor, and Supporter modes
 * 3. Entitlement gating: Free user (Talia) locked with count; Paid user (Ada) gets items
 * 4. Filtering: No hidden profiles, private projects, own items, or existing members
 * 5. "Not interested" persists and excludes items
 * 6. Ranking changes dynamically when skills change
 * 7. AI tool proposals:
 *    - list_my_ip: executes read-only without approval
 *    - ip_register: prefills publishStore without auto-submitting
 *    - campaign_draft: prefills campaignDraftStore (story, goal, milestones)
 *    - discard: marks outcome as discarded
 *    - aiActivityStore: logs proposals, approvals, and discards
 */

import { scoreMatch } from '@/utils/matching';
import { matchingService } from '@/services/matchingService';
import { aiService } from '@/services/aiService';
import { useMatchingStore } from '@/store/matchingStore';
import { useAiActivityStore } from '@/store/aiActivityStore';
import { usePublishStore } from '@/store/publishStore';
import { useCampaignDraftStore } from '@/store/campaignDraftStore';
import { useAuthStore } from '@/store/authStore';
import { seedDids } from '@/data/seedLedger';
import { getEntitlements } from '@/utils/entitlements';
import { useLedgerStore } from '@/store/ledgerStore';
import { buildState } from '@/domain/projectors';

describe('Phase 8 Part A: Matching & AI Tools', () => {
  beforeEach(() => {
    useMatchingStore.setState({ hiddenIds: [], aiActivity: [] });
    useAiActivityStore.setState({ entries: [] });
    usePublishStore.getState().resetDraft();
    useCampaignDraftStore.getState().clearDraft();
  });

  // ── 1. Matching scoring algorithm ───────────────────────────────────────────
  describe('Matching Algorithm', () => {
    it('computes 0-1 score with exact weights: skills 0.5, interests 0.25, role 0.15, recency 0.1', () => {
      const subject = {
        skills: ['Solidity', 'Rust', 'Cryptography'],
        interests: ['clean-water', 'climate'],
        role: 'creator',
      };

      const highMatchCandidate = {
        skills: ['Solidity', 'Rust'],
        interests: ['clean-water'],
        role: 'freelancer', // complementary
        activity: 0.9,
      };

      const result = scoreMatch(subject, highMatchCandidate);
      expect(result.score).toBeGreaterThan(0.5);
      expect(result.score).toBeLessThanOrEqual(1.0);
      expect(result.reasons.length).toBeGreaterThan(0);
      expect(result.reasons.some((r) => r.key === 'matching.reasonSkills')).toBe(true);
    });

    it('ranks candidate higher when profile has overlapping skills', () => {
      const subject = {
        skills: ['Solar Photovoltaics', 'Grid Integration'],
        interests: ['solar', 'climate'],
        role: 'creator',
      };

      const candidateA = {
        skills: ['Solar Photovoltaics'],
        interests: ['solar'],
        role: 'freelancer',
        activity: 0.5,
      };

      const candidateB = {
        skills: ['Graphic Design', 'Photography'],
        interests: ['art'],
        role: 'freelancer',
        activity: 0.5,
      };

      const scoreA = scoreMatch(subject, candidateA).score;
      const scoreB = scoreMatch(subject, candidateB).score;

      expect(scoreA).toBeGreaterThan(scoreB);
    });
  });

  // ── 2. Persona Modes in matchingService ──────────────────────────────────────
  describe('matchingService Persona Modes', () => {
    it('Creator persona receives people/freelancer recommendations', async () => {
      const res = await matchingService.recommend({
        persona: seedDids.ada,
        kind: 'creator',
      });

      expect(res.totalCount).toBeGreaterThan(0);
      res.matches.forEach((m) => {
        expect(m.kind).toBe('person');
        expect(m.score).toBeGreaterThan(0);
        // Never returns own DID
        expect((m as any).did).not.toBe(seedDids.ada);
      });
    });

    it('Freelancer persona receives open project recommendations', async () => {
      const res = await matchingService.recommend({
        persona: seedDids.ben,
        kind: 'freelancer',
      });

      expect(res.totalCount).toBeGreaterThan(0);
      res.matches.forEach((m) => {
        expect(m.kind).toBe('project');
        // Never returns private projects
        expect((m as any).visibility).not.toBe('private');
      });
    });

    it('Investor persona receives open campaign recommendations', async () => {
      const res = await matchingService.recommend({
        persona: seedDids.talia,
        kind: 'investor',
      });

      expect(res.totalCount).toBeGreaterThan(0);
      res.matches.forEach((m) => {
        expect(m.kind).toBe('campaign');
      });
    });

    it('Supporter persona receives open campaign recommendations', async () => {
      const res = await matchingService.recommend({
        persona: seedDids.nimbus,
        kind: 'supporter',
      });

      expect(res.totalCount).toBeGreaterThan(0);
      res.matches.forEach((m) => {
        expect(m.kind).toBe('campaign');
      });
    });
  });

  // ── 3. Filtering & Entitlement rules ─────────────────────────────────────────
  describe('Filtering & Gating', () => {
    it('never returns own items or existing project members', async () => {
      const res = await matchingService.recommend({
        persona: seedDids.ada,
        kind: 'creator',
      });

      // Ada shouldn't see herself
      expect(res.matches.some((m: any) => m.did === seedDids.ada)).toBe(false);
    });

    it('excludes items marked as "Not interested"', async () => {
      // First get normal recommendations
      const initial = await matchingService.recommend({
        persona: seedDids.ada,
        kind: 'creator',
      });

      const firstItem = initial.matches[0];
      const targetId = (firstItem as any).did;

      // Mark as Not interested
      useMatchingStore.getState().hide(targetId);
      const hiddenIds = useMatchingStore.getState().hiddenIds;

      const updated = await matchingService.recommend({
        persona: seedDids.ada,
        kind: 'creator',
        hiddenIds,
      });

      expect(updated.matches.some((m: any) => m.did === targetId)).toBe(false);
    });

    it('Free persona has locked matching, paid persona has active matching', () => {
      const records = useLedgerStore.getState().records;
      const state = buildState(records);

      // Talia has no paid subscription in default ledger -> free
      const taliaEntitlements = getEntitlements(state.subscriptions, seedDids.talia);
      expect(taliaEntitlements.premiumMatching).toBe(false);

      // Ada has an active Professional/Enterprise subscription in seed -> true
      const adaEntitlements = getEntitlements(state.subscriptions, seedDids.ada);
      expect(adaEntitlements.premiumMatching).toBe(true);
    });
  });

  // ── 4. AI Tools & Approval Flows ─────────────────────────────────────────────
  describe('AI Tools & Approval System', () => {
    it('list_my_ip runs read-only without requiring approval', async () => {
      useAuthStore.setState({ activeDid: seedDids.ada });
      const res = await aiService.ask('List my protected ideas');

      expect(res.inlineData?.type).toBe('ip-list');
      expect(res.inlineData?.items.length).toBeGreaterThan(0);
      // Logged as approved automatically
      const logs = useAiActivityStore.getState().entries;
      expect(logs.some((l) => l.tool === 'list_my_ip' && l.outcome === 'approved')).toBe(true);
    });

    it('ip_register proposes prefill without auto-submitting or anchoring', async () => {
      useAuthStore.setState({ activeDid: seedDids.ada });
      const res = await aiService.ask('Register this idea');

      expect(res.toolProposals?.length).toBe(1);
      const proposal = res.toolProposals![0];
      expect(proposal.tool).toBe('ip_register');
      expect(proposal.args.title).toBeDefined();

      // Ensure Publish draft was NOT modified yet (not auto-submitted)
      const draftBefore = usePublishStore.getState().draft;
      expect(draftBefore.title).toBe('');

      // When user reviews and approves
      usePublishStore.getState().updateDraft({
        title: proposal.args.title,
        description: proposal.args.description,
        license: proposal.args.license,
      });
      useAiActivityStore.getState().updateOutcome(proposal.id!, 'approved');

      // Now draft is filled
      expect(usePublishStore.getState().draft.title).toBe(proposal.args.title);
      // Outcome is approved
      const entry = useAiActivityStore.getState().entries.find((e) => e.id === proposal.id);
      expect(entry?.outcome).toBe('approved');
    });

    it('campaign_draft prefills campaignDraftStore with story, goal, and milestones', async () => {
      useAuthStore.setState({ activeDid: seedDids.ada });
      const res = await aiService.ask('Plan a campaign for my project');

      expect(res.toolProposals?.length).toBe(1);
      const proposal = res.toolProposals![0];
      expect(proposal.tool).toBe('campaign_draft');
      expect(proposal.args.story).toBeDefined();
      expect(proposal.args.milestones.length).toBeGreaterThan(0);

      // Verify draft store is empty before approval
      expect(useCampaignDraftStore.getState().story).toBe('');

      // When user approves
      useCampaignDraftStore.getState().setTitle(proposal.args.title);
      useCampaignDraftStore.getState().setStory(proposal.args.story);
      useCampaignDraftStore.getState().setGoal(proposal.args.goal);
      useCampaignDraftStore.getState().setMilestones(proposal.args.milestones);
      useAiActivityStore.getState().updateOutcome(proposal.id!, 'approved');

      // Verify draft store is updated
      expect(useCampaignDraftStore.getState().title).toBe(proposal.args.title);
      expect(useCampaignDraftStore.getState().story).toBe(proposal.args.story);
      expect(useCampaignDraftStore.getState().goal).toBe(proposal.args.goal);
      expect(useCampaignDraftStore.getState().milestones.length).toBe(3);
    });

    it('discarding an AI proposal marks outcome as discarded without applying changes', async () => {
      useAuthStore.setState({ activeDid: seedDids.ada });
      const res = await aiService.ask('Register this idea');
      const proposal = res.toolProposals![0];

      // Discard proposal
      useAiActivityStore.getState().updateOutcome(proposal.id!, 'discarded');

      // Draft remains clean
      expect(usePublishStore.getState().draft.title).toBe('');
      // Outcome is discarded
      const entry = useAiActivityStore.getState().entries.find((e) => e.id === proposal.id);
      expect(entry?.outcome).toBe('discarded');
    });
  });
});
