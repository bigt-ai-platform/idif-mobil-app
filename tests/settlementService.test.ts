import { settlementService } from '@/services/settlementService';
import { useSettingsStore } from '@/store/settingsStore';
describe('settlementService fixtures', () => {
  it('verifies an exact fixture transaction', async () => {
    await expect(settlementService.verify({ txRef: 'TALIA-BIG-5000-VERIFIED', toAddress: 'did:idif:ada-okoye', token: 'BIG', amount: 5000, memo: 'AquaLoop campaign pledge' })).resolves.toMatchObject({ settled: true });
  });
  it('returns unsettled when simulator failure is enabled', async () => {
    useSettingsStore.setState({ simulateFailure: true });
    await expect(settlementService.verify({ txRef: 'TALIA-BIG-5000-VERIFIED', toAddress: 'did:idif:ada-okoye', token: 'BIG', amount: 5000, memo: 'AquaLoop campaign pledge' })).resolves.toMatchObject({ settled: false });
    useSettingsStore.setState({ simulateFailure: false });
  });
  it('does not verify an unknown transaction reference', async () => {
    await expect(settlementService.verify({ txRef: 'not-found', toAddress: 'did:idif:ada-okoye', token: 'BIG', amount: 5000, memo: 'AquaLoop campaign pledge' })).resolves.toMatchObject({ settled: false });
  });
});
