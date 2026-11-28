import assert from 'node:assert/strict';
import test from 'node:test';
import { parseCrashReport } from './crash.ts';

function report(overrides: Record<string, unknown> = {}) {
  return {
    message: 'render boom',
    stack: 'Error: render boom\n    at App',
    componentStack: '\n    in App',
    source: 'error-boundary',
    ts: '2026-11-28T10:00:00.000Z',
    appVersion: '1.0.4',
    build: '1000004',
    platform: 'android',
    appEnv: 'production',
    ...overrides,
  };
}

test('accepts the mobile crash report shape', () => {
  const result = parseCrashReport(report());
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.report.source, 'error-boundary');
    assert.equal(result.report.message, 'render boom');
    assert.equal(result.report.ts, '2026-11-28T10:00:00.000Z');
  }
});

test('accepts optional stack fields when omitted', () => {
  const result = parseCrashReport(report({ stack: undefined, componentStack: undefined, build: null }));
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.report.stack, null);
    assert.equal(result.report.componentStack, null);
    assert.equal(result.report.build, null);
  }
});

test('rejects missing, empty and oversized messages', () => {
  assert.equal(parseCrashReport(report({ message: undefined })).ok, false);
  assert.equal(parseCrashReport(report({ message: '   ' })).ok, false);
  assert.equal(parseCrashReport(report({ message: 'x'.repeat(2_001) })).ok, false);
  assert.equal(parseCrashReport(report({ message: 42 })).ok, false);
});

test('rejects unknown crash sources', () => {
  const result = parseCrashReport(report({ source: 'console' }));
  assert.equal(result.ok, false);
  if (!result.ok) assert.match(result.error, /source/);
});

test('rejects invalid timestamps', () => {
  assert.equal(parseCrashReport(report({ ts: 'not-a-date' })).ok, false);
  assert.equal(parseCrashReport(report({ ts: 123 })).ok, false);
});

test('rejects non-object bodies and oversized stacks', () => {
  assert.equal(parseCrashReport(null).ok, false);
  assert.equal(parseCrashReport([]).ok, false);
  assert.equal(parseCrashReport('crash').ok, false);
  assert.equal(parseCrashReport(report({ stack: 'x'.repeat(20_001) })).ok, false);
});
