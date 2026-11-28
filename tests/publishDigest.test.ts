/**
 * Metadata digests must be real 64-hex SHA-256 values because the dai record
 * builder only accepts that shape for `docHash` (an `0x…` or truncated value
 * is silently dropped and replaced server-side).
 */
import { computeFingerprint, estimateFee } from '@/services/publishService';
import type { PublishDraft } from '@/types/publish';

const draft: Pick<PublishDraft, 'title' | 'description' | 'category' | 'protection' | 'files'> = {
  title: 'AquaLoop',
  description: 'Atmospheric water harvester',
  category: 'Projects',
  protection: 'patent',
  files: [
    {
      id: 'f1',
      name: 'spec.pdf',
      uri: 'file:///cache/spec.pdf',
      sizeBytes: 1024,
      mimeType: 'application/pdf',
      status: 'done',
      progress: 100,
    },
  ],
};

describe('publish digests', () => {
  it('produces a deterministic 64-hex metadata digest', () => {
    const digest = computeFingerprint(draft);
    expect(digest).toMatch(/^[0-9a-f]{64}$/);
    expect(computeFingerprint(draft)).toBe(digest);
    expect(computeFingerprint({ ...draft, title: 'AquaLoop v2' })).not.toBe(digest);
  });

  it('prices protection plus files', () => {
    expect(estimateFee('patent', 2).tokens).toBe(30);
    expect(estimateFee(null, 0).tokens).toBe(8);
  });
});
