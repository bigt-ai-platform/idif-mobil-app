/**
 * Regional S3 selection: `/geo` returns the nearest endpoint and clients fetch
 * there directly (no redirects). The `apps` bucket is only replicated
 * EU↔Asia, so a US hint falls back to the EU origin.
 */
import {
  regionHintFromTimezone,
  regionalAssetUrl,
  resetRegionCache,
} from '@/services/regionService';

describe('regionService', () => {
  beforeEach(() => {
    resetRegionCache();
  });

  it('maps IANA timezones to S3 regions', () => {
    expect(regionHintFromTimezone('Asia/Shanghai')).toBe('asia');
    expect(regionHintFromTimezone('Australia/Sydney')).toBe('asia');
    expect(regionHintFromTimezone('Europe/Berlin')).toBe('eu');
    expect(regionHintFromTimezone('America/New_York')).toBe('us');
    expect(regionHintFromTimezone('UTC')).toBe('eu');
    expect(regionHintFromTimezone('')).toBe('eu');
  });

  it('uses the endpoint returned by /geo', async () => {
    globalThis.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ region: 'asia', endpoint: 'https://s3-asia.bigt.ai' }),
    }) as unknown as typeof fetch;
    await expect(regionalAssetUrl('/apps/idif/docs/guide/idif.pdf')).resolves.toBe(
      'https://s3-asia.bigt.ai/apps/idif/docs/guide/idif.pdf',
    );
  });

  it('keeps apps assets on the EU origin for US clients', async () => {
    globalThis.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ region: 'us', endpoint: 'https://s3-us.bigt.ai' }),
    }) as unknown as typeof fetch;
    await expect(regionalAssetUrl('/apps/idif/apk/x.apk')).resolves.toBe(
      'https://s3.bigt.ai/apps/idif/apk/x.apk',
    );
  });

  it('falls back to a reachable origin when /geo is unavailable', async () => {
    globalThis.fetch = jest.fn().mockRejectedValue(new Error('offline')) as unknown as typeof fetch;
    await expect(regionalAssetUrl('/apps/idif/docs/guide/idif.pdf')).resolves.toMatch(
      /^https:\/\/s3(-asia)?\.bigt\.ai\/apps\/idif\/docs\/guide\/idif\.pdf$/,
    );
  });
});
