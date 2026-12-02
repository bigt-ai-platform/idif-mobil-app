import assert from 'node:assert/strict';
import test from 'node:test';
import { chainStatusUrls, mergeChainStatuses } from './chain.ts';

test('a confirmation from any node wins', () => {
  assert.equal(mergeChainStatuses(['pending', 'confirmed']), 'confirmed');
  assert.equal(mergeChainStatuses(['confirmed', 'unknown']), 'confirmed');
});

test('poll while any node still sees the transaction', () => {
  assert.equal(mergeChainStatuses(['pending', 'unknown']), 'pending');
  assert.equal(mergeChainStatuses(['pending']), 'pending');
});

test('only unknown when no node has the transaction', () => {
  assert.equal(mergeChainStatuses(['unknown', 'unknown']), 'unknown');
  assert.equal(mergeChainStatuses([]), 'unknown');
});

test('status URLs fall back to the submit endpoint', () => {
  assert.deepEqual(chainStatusUrls('https://socialeu1.bigtangle.org/', ''), [
    'https://socialeu1.bigtangle.org/',
  ]);
});

test('status URLs accept a deduplicated list with normalized slashes', () => {
  assert.deepEqual(
    chainStatusUrls('https://socialeu1.bigtangle.org/', [
      'https://socialeu1.bigtangle.org',
      ' https://socialeu2.bigtangle.org/ ',
      'https://socialeu1.bigtangle.org/',
    ].join(',')),
    ['https://socialeu1.bigtangle.org/', 'https://socialeu2.bigtangle.org/'],
  );
});
