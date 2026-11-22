import { useSettingsStore } from '@/store/settingsStore';
import { useLedgerStore } from '@/store/ledgerStore';
import { buildState } from '@/domain/projectors';
import { useAuthStore } from '@/store/authStore';
import { useAiActivityStore } from '@/store/aiActivityStore';

export interface AiSource {
  title: string;
  type: string;
  recordTxid?: string;
  id?: string;
}

export type AiToolType = 'list_my_ip' | 'ip_register' | 'campaign_draft';

export interface ToolProposal {
  id?: string;
  tool: AiToolType;
  toolLabel: string;
  args: Record<string, any>;
  reason: string;
  targetRoute?: string;
}

export interface AiAnswerResponse {
  answer: string;
  sources: AiSource[];
  draft?: {
    type: 'campaign-story';
    targetField: 'story';
    targetRoute: string;
    content: string;
    title: string;
  };
  toolProposals?: ToolProposal[];
  inlineData?: any;
}

export const aiService = {
  async ask(prompt: string): Promise<AiAnswerResponse> {
    const simulateFailure = useSettingsStore.getState().simulateFailure;
    const delay = 700 + Math.floor(Math.random() * 800);
    await new Promise((r) => setTimeout(r, delay));

    if (simulateFailure) {
      throw new Error('AI processing failed due to simulation toggle. Please retry.');
    }

    const records = useLedgerStore.getState().records;
    const state = buildState(records);
    const activeDid = useAuthStore.getState().activeDid;
    const q = prompt.toLowerCase().trim();

    // ── Tool 1: list_my_ip (read-only, inline, no approval required) ─────────────
    if (
      q.includes('list') ||
      q.includes('my protected') ||
      q.includes('my ideas') ||
      q.includes('protected ideas') ||
      q.includes('my ip')
    ) {
      const myIp = state.ipAssets.filter((a) => a.ownerDid === activeDid);
      const count = myIp.length;

      // Log proposal to aiActivityStore
      useAiActivityStore.getState().logActivity({
        tool: 'list_my_ip',
        toolLabel: 'List protected ideas',
        fields: { count: String(count) },
        reason: 'Read-only ledger lookup for user-owned IP assets.',
        outcome: 'approved', // automatic execution since read-only
      });

      return {
        answer:
          count > 0
            ? `You have ${count} cryptographically anchored IP asset${count === 1 ? '' : 's'} registered under your DID:`
            : 'You do not have any registered IP assets yet. Use the Publish tab to timestamp your first innovation.',
        sources: myIp.map((a) => ({
          title: a.title,
          type: 'ip-register',
          recordTxid: a.txid,
        })),
        inlineData: {
          type: 'ip-list',
          items: myIp.map((a) => ({
            id: a.ipId,
            title: a.title,
            kind: a.kind,
            txid: a.txid,
            status: a.status,
          })),
        },
      };
    }

    // ── Tool 2: ip_register (approval-gated Publish prefill) ─────────────────────
    if (
      q.includes('register') ||
      q.includes('patent') ||
      q.includes('protect idea') ||
      q.includes('publish idea')
    ) {
      const toolArgs = {
        title: 'Atmospheric Desiccant Humidity Harvesting Mechanism',
        description:
          'Solid-matrix desiccant cycle utilizing low-grade solar thermal energy for autonomous clean water production in arid environments below 20% relative humidity.',
        kind: 'patent',
        license: 'proprietary',
        jurisdictions: 'US, EP, DE, GB',
      };

      const proposalId = useAiActivityStore.getState().logActivity({
        tool: 'ip_register',
        toolLabel: 'Start an IP registration',
        fields: toolArgs,
        reason: 'Prefills the Publish flow with title, technical description, license, and jurisdictions.',
        outcome: 'proposed',
      });

      return {
        answer:
          'I have prepared an IP registration proposal with technical descriptions and preliminary jurisdictions. You can review and apply this draft directly to the Publish flow.',
        sources: [
          { title: 'AquaLoop Phase 1 Lab Data', type: 'experiment-data' },
          { title: 'WIPO Patent Classification A61L', type: 'system-spec' },
        ],
        toolProposals: [
          {
            id: proposalId,
            tool: 'ip_register',
            toolLabel: 'Start an IP registration',
            args: toolArgs,
            reason:
              'Prefill the Publish flow with complete specification, license terms, and filing jurisdictions.',
            targetRoute: '/(tabs)/publish',
          },
        ],
      };
    }

    // ── Tool 3: campaign_draft (approval-gated Campaign prefill) ─────────────────
    if (
      q.includes('campaign') ||
      q.includes('crowdfunding') ||
      q.includes('plan a campaign') ||
      q.includes('raise')
    ) {
      const toolArgs = {
        title: 'AquaLoop Clean Water Pilot Deployment',
        story:
          'AquaLoop provides decentralized clean drinking water through solar thermal atmospheric moisture harvesting. Our pilot deploys 25 localized production units to rural off-grid cooperatives, backed by verifiable smart milestones on the IDIF ledger.',
        goal: '50000',
        model: 'reward',
        milestones: [
          'Phase 1: Precision tooling verification & laboratory thermal testing',
          'Phase 2: Community pilot deployment of 25 production units',
          'Phase 3: EU safety compliance certification and public ledger audit',
        ],
      };

      const proposalId = useAiActivityStore.getState().logActivity({
        tool: 'campaign_draft',
        toolLabel: 'Plan a campaign',
        fields: {
          title: toolArgs.title,
          goal: `${toolArgs.goal} BIG`,
          milestones: `${toolArgs.milestones.length} milestones`,
        },
        reason:
          'Prefills the campaign story, funding target, and sequential verification milestones in your campaign draft.',
        outcome: 'proposed',
      });

      return {
        answer:
          'I have prepared a complete crowdfunding campaign roadmap with realistic funding targets and three milestone deliverables. Review the proposal below to apply it to your campaign draft.',
        sources: [
          { title: 'Project AquaLoop Ledger', type: 'project', id: 'project-aqualoop' },
          { title: 'IDIF Milestone Escrow Guidelines', type: 'system-spec' },
        ],
        toolProposals: [
          {
            id: proposalId,
            tool: 'campaign_draft',
            toolLabel: 'Plan a campaign',
            args: toolArgs,
            reason:
              'Prefill campaign story, 50,000 BIG goal, and 3 sequential verification milestones into campaign draft storage.',
            targetRoute: '/funding/create',
          },
        ],
      };
    }

    // ── Default general answer ───────────────────────────────────────────────────
    return {
      answer:
        'IDIF anchors durable intellectual property, milestone verifications, and peer agreements directly to an immutable cryptographic ledger. Value remains securely in your custody, and AI proposals always require your explicit review before anything is staged.',
      sources: [{ title: 'IDIF Cryptographic Specification', type: 'system-spec' }],
    };
  },
};
