import { compareVersions } from '@/utils/version';

describe('compareVersions', () => {
  it('orders dotted numeric versions', () => {
    expect(compareVersions('1.0.3', '1.0.0')).toBe(1);
    expect(compareVersions('1.0.0', '1.0.3')).toBe(-1);
    expect(compareVersions('1.0.0', '1.0')).toBe(0);
    expect(compareVersions('2.0', '1.99.99')).toBe(1);
  });
});
