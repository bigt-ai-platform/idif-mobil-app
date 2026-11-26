/**
 * `crypto.getRandomValues` polyfill for React Native.
 *
 * Hermes does not expose a Web Crypto `crypto` global, but the post-quantum
 * wallet SDK (`bigt-ai-ts` → PQKey.createNew) and `@noble/post-quantum` call
 * `crypto.getRandomValues(...)` directly. Route it to expo-crypto, which uses
 * the platform CSPRNG (SecureRandom / SecRandomCopyBytes / Web Crypto).
 *
 * Import this before the wallet SDK modules (see services/walletFileService).
 */
import * as Crypto from 'expo-crypto';

type RandomValues = <T extends ArrayBufferView>(array: T) => T;

const globalObject = globalThis as unknown as {
  crypto?: { getRandomValues?: RandomValues };
};

if (!globalObject.crypto) {
  globalObject.crypto = {};
}

if (typeof globalObject.crypto.getRandomValues !== 'function') {
  globalObject.crypto.getRandomValues = ((array: ArrayBufferView) =>
    Crypto.getRandomValues(array as never)) as RandomValues;
}
