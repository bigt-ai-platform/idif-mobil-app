import { buildState } from '@/domain/projectors';
import { seedLedger, seedIds } from '@/data/seedLedger';
describe('ledger projectors', () => {
  it('excludes pending pledges from raised totals', () => {
    const state = buildState(seedLedger);
    expect(state.campaigns.find((c) => c.id === seedIds.campaignId)?.raised).toBe(5000);
    expect(state.campaigns.find((c) => c.id === seedIds.campaignId)?.pending).toBe(1000);
  });
  it('rebuilds the same projection from the same ledger', () => {
    expect(buildState(seedLedger)).toEqual(buildState([...seedLedger]));
  });
  it('does not let rejected records affect IP state and surfaces the reason', () => {
    const state = buildState(seedLedger);
    expect(state.ipAssets).toHaveLength(3);
    expect(state.notifications.some((n) => n.reason?.includes('current IP owner'))).toBe(true);
  });
  it('counts only settlement-verified payouts', () => {
    expect(buildState(seedLedger).payouts.reduce((sum, p) => sum + p.payload.amount, 0)).toBe(390);
  });
});
