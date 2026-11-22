import { executeSearch, type SearchResults } from '@/utils/search';
import { useLedgerStore } from '@/store/ledgerStore';
import { buildState } from '@/domain/projectors';
import { useAuthStore } from '@/store/authStore';

export const searchService = {
  async query(queryString: string): Promise<SearchResults> {
    // Simulated realistic search latency
    await new Promise((r) => setTimeout(r, 60));

    const records = useLedgerStore.getState().records;
    const state = buildState(records);
    const activeDid = useAuthStore.getState().activeDid;

    return executeSearch(queryString, state, activeDid);
  },
};
