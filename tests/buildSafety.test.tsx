/**
 * Production gating and network configuration.
 *
 * These tests run with `__DEV__ = true` by default; the production cases reload
 * the modules with `__DEV__ = false` so the build-time checks are exercised.
 */
import React from 'react';
import { Text } from 'react-native';
import { render, screen } from '@testing-library/react-native';

jest.mock('expo-router', () => {
  const { Text: MockText } = require('react-native');
  return {
    Redirect: ({ href }: { href: string }) => <MockText>{`redirect:${href}`}</MockText>,
  };
});

import { DevOnly } from '@/components/features/dev/DevOnly';
import { resolveDevToolsEnabled } from '@/constants/config';
import { resolveL1OrderUrl, L1_ORDER_MAINNET_URL, L1_ORDER_TESTNET_URL } from '@/constants/chains';

describe('developer tools gating', () => {
  it('is enabled only in dev or demo builds', () => {
    expect(resolveDevToolsEnabled(true, false)).toBe(true);
    expect(resolveDevToolsEnabled(false, true)).toBe(true);
    expect(resolveDevToolsEnabled(false, false)).toBe(false);
  });

  it('redirects dev-only screens home in production', () => {
    render(
      <DevOnly enabled={false}>
        <Text>state gallery</Text>
      </DevOnly>,
    );
    expect(screen.queryByText('state gallery')).toBeNull();
    expect(screen.getByText('redirect:/')).toBeTruthy();
  });

  it('renders dev-only screens when enabled', () => {
    render(
      <DevOnly enabled>
        <Text>state gallery</Text>
      </DevOnly>,
    );
    expect(screen.getByText('state gallery')).toBeTruthy();
  });
});

describe('L1 order-chain URL', () => {
  it('uses the configured host when present', () => {
    expect(
      resolveL1OrderUrl({ override: 'https://l1.bigt.ai/l1/', testnet: false, production: true }),
    ).toBe('https://l1.bigt.ai/l1');
  });

  it('keeps the private relay for development only', () => {
    expect(resolveL1OrderUrl({ testnet: false, production: false })).toBe(L1_ORDER_MAINNET_URL);
  });

  it('accepts the testnet relay in development', () => {
    expect(resolveL1OrderUrl({ testnet: true, production: false })).toBe(L1_ORDER_TESTNET_URL);
  });

  it('refuses the self-signed relay in a production build', () => {
    expect(() => resolveL1OrderUrl({ testnet: false, production: true })).toThrow(
      /EXPO_PUBLIC_L1_ORDER_URL/,
    );
  });
});

describe('distribution gating', () => {
  const ORIGINAL_ENV = { ...process.env };

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
    (globalThis as { __DEV__?: boolean }).__DEV__ = true;
    jest.resetModules();
  });

  it('disables the self-updater in a Play build', () => {
    process.env.EXPO_PUBLIC_DISTRIBUTION = 'play';
    (globalThis as { __DEV__?: boolean }).__DEV__ = false;
    jest.resetModules();
    const { APP_DISTRIBUTION, UPDATER_ENABLED } = require('@/constants/config');
    expect(APP_DISTRIBUTION).toBe('play');
    expect(UPDATER_ENABLED).toBe(false);
  });

  it('keeps the self-updater in an APK build', () => {
    process.env.EXPO_PUBLIC_DISTRIBUTION = 'apk';
    (globalThis as { __DEV__?: boolean }).__DEV__ = false;
    jest.resetModules();
    const { APP_DISTRIBUTION, UPDATER_ENABLED } = require('@/constants/config');
    expect(APP_DISTRIBUTION).toBe('apk');
    expect(UPDATER_ENABLED).toBe(true);
  });
});

describe('backend service URLs', () => {
  const ORIGINAL_ENV = { ...process.env };

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
    (globalThis as { __DEV__?: boolean }).__DEV__ = true;
    jest.resetModules();
  });

  it('falls back to the emulator loopback in development', () => {
    process.env.EXPO_PUBLIC_BACKEND_MODE = 'live';
    delete process.env.EXPO_PUBLIC_AUTH_URL;
    jest.resetModules();
    const { backendUrls } = require('@/services/backend/config');
    expect(backendUrls.auth).toMatch(/^http:\/\/(127\.0\.0\.1|10\.0\.2\.2):8101$/);
  });

  it('throws instead of using loopback in a production live build', () => {
    process.env.EXPO_PUBLIC_BACKEND_MODE = 'live';
    delete process.env.EXPO_PUBLIC_AUTH_URL;
    (globalThis as { __DEV__?: boolean }).__DEV__ = false;
    jest.resetModules();
    expect(() => {
      const { backendUrls } = require('@/services/backend/config');
      return backendUrls.auth;
    }).toThrow(/EXPO_PUBLIC_AUTH_URL/);
  });

  it('rejects plain HTTP in a production live build', () => {
    process.env.EXPO_PUBLIC_BACKEND_MODE = 'live';
    process.env.EXPO_PUBLIC_AUTH_URL = 'http://auth.bigt.ai';
    (globalThis as { __DEV__?: boolean }).__DEV__ = false;
    jest.resetModules();
    expect(() => {
      const { backendUrls } = require('@/services/backend/config');
      return backendUrls.auth;
    }).toThrow(/HTTPS/);
  });

  it('does not require URLs in mock mode', () => {
    process.env.EXPO_PUBLIC_BACKEND_MODE = 'mock';
    (globalThis as { __DEV__?: boolean }).__DEV__ = false;
    jest.resetModules();
    const { backendUrls } = require('@/services/backend/config');
    expect(backendUrls.auth).toMatch(/^http:\/\//);
  });
});
