/**
 * The app reporter and the self-hosted collector must agree on the JSON body.
 * The collector parser is the production ingestion contract; importing it here
 * catches a field rename on either side before a release.
 */
import { parseCrashReport } from '@/idif-backend/src/crash';

describe('crash report contract', () => {
  it('accepts the payload produced by services/crashReporter.ts', () => {
    const result = parseCrashReport({
      message: 'TypeError: cannot read property',
      stack: 'TypeError: cannot read property\n    at App',
      componentStack: '\n    in ErrorBoundary',
      source: 'error-boundary',
      ts: '2026-11-28T10:00:00.000Z',
      appVersion: '1.0.4',
      build: '1000004',
      platform: 'android',
      appEnv: 'production',
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.report.message).toContain('TypeError');
      expect(result.report.source).toBe('error-boundary');
      expect(result.report.appEnv).toBe('production');
    }
  });

  it('rejects a report missing the source field', () => {
    const result = parseCrashReport({
      message: 'boom',
      ts: '2026-11-28T10:00:00.000Z',
      appVersion: '1.0.4',
      platform: 'android',
      appEnv: 'production',
    });
    expect(result.ok).toBe(false);
  });
});
