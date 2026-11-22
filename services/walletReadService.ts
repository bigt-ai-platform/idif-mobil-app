import { useAuthStore } from '@/store/authStore';
import { useLedgerStore } from '@/store/ledgerStore';
import { buildState } from '@/domain/projectors';

export interface WalletBalances {
  availableBig: number;
  availableUsd: number;
  projectTokens: Array<{
    tokenId: string;
    tokenName: string;
    units: number;
    campaignId: string;
    campaignTitle: string;
  }>;
}

const PERSONA_BASE_BALANCES: Record<string, number> = {
  'did:idif:ada-okoye': 12450,
  'did:idif:ben-iro': 3420,
  'did:idif:talia-osei': 85000,
  'did:idif:nimbusworks': 140000,
  'did:idif:neelesh-chaudhary': 6800,
  'did:idif:priya-sharma': 15200,
  'did:idif:kai-western': 92000,
};

export const walletReadService = {
  async getBalances(did?: string): Promise<WalletBalances> {
    const activeDid = did ?? useAuthStore.getState().activeDid;
    const records = useLedgerStore.getState().records;
    const state = buildState(records);

    const baseBig = PERSONA_BASE_BALANCES[activeDid] ?? 5000;
    const bigToUsdRate = 0.5;

    // Project tokens derived from confirmed equity pledges
    const projectTokens: WalletBalances['projectTokens'] = [];
    const myPledges = state.pledges.filter((p) => p.from === activeDid && p.status === 'confirmed');

    myPledges.forEach((pl) => {
      const camp = state.campaigns.find((c) => c.id === pl.to);
      if (camp && camp.tokenId) {
        const units = pl.payload.units ?? pl.payload.amount;
        const existing = projectTokens.find((t) => t.tokenId === camp.tokenId);
        if (existing) {
          existing.units += units;
        } else {
          projectTokens.push({
            tokenId: camp.tokenId,
            tokenName: camp.tokenId,
            units,
            campaignId: camp.id,
            campaignTitle: camp.title,
          });
        }
      }
    });

    return {
      availableBig: baseBig,
      availableUsd: Math.round(baseBig * bigToUsdRate),
      projectTokens,
    };
  },

  async getWallet(did?: string) {
    const activeDid = did ?? useAuthStore.getState().activeDid;
    const balances = await this.getBalances(activeDid);
    const baseBig = PERSONA_BASE_BALANCES[activeDid] ?? 0;
    return {
      address: activeDid,
      totalBig: baseBig,
      totalUsd: Math.round(baseBig * 0.5),
      projectTokens: balances.projectTokens,
    };
  },
};
