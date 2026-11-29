import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Platform } from 'react-native';
import type { AccountExportSelection } from '@/services/accountExport';

const mockShow = jest.fn();
const mockAuthenticateDevice = jest.fn();
const mockDeliverAccountExport = jest.fn();
const mockGetIdentity = jest.fn();
const mockAccountExport = jest.fn();
const mockAccountExportFileName = jest.fn();

const mockSelection: AccountExportSelection = {
  projects: [
    {
      id: 'project-alice',
      title: 'Alice project',
      ownerDid: 'did:idif:alice',
      groupId: 'group-alice',
      role: 'owner',
    },
  ],
  records: [],
  counts: { projects: 1, records: 2 },
};

const mockFileName = 'idif-export-alice-20261129-1305.json';

jest.mock('@/hooks/useT', () => ({
  useT: () => ({
    t: (key: string, fallbackOrOptions?: unknown, options?: Record<string, unknown>) => {
      const template = typeof fallbackOrOptions === 'string' ? fallbackOrOptions : key;
      return template.replace(/\{\{(\w+)\}\}/g, (_match, name: string) =>
        String(options?.[name] ?? ''),
      );
    },
    locale: 'en',
  }),
}));

jest.mock('@/hooks/useToast', () => ({
  useToast: () => ({ show: mockShow }),
}));

jest.mock('@/store/authStore', () => ({
  useAuthStore: (selector: (state: Record<string, unknown>) => unknown) =>
    selector({
      user: { name: 'Session Alice', username: 'alice' },
      activeDid: 'did:idif:alice',
    }),
}));

jest.mock('@/store/ledgerStore', () => ({
  useLedgerStore: (selector: (state: Record<string, unknown>) => unknown) =>
    selector({ records: [] }),
}));

jest.mock('@/store/settingsStore', () => ({
  useSettingsStore: {
    getState: () => ({
      locale: 'en',
      smartIdEnabled: true,
      autoLockMinutes: 5,
      simulateFailure: true,
    }),
  },
}));

jest.mock('@/hooks/useIdifState', () => ({
  useIdifState: () => ({ projects: [], members: [], campaigns: [] }),
}));

jest.mock('@/services/deviceAuth', () => ({
  authenticateDevice: (...args: unknown[]) => mockAuthenticateDevice(...args),
}));

jest.mock('@/services/backend/identity', () => ({
  getIdentity: (...args: unknown[]) => mockGetIdentity(...args),
}));

jest.mock('@/services/accountExport', () => ({
  selectAccountExportData: () => mockSelection,
  accountExportFileName: (...args: unknown[]) => mockAccountExportFileName(...args),
}));

jest.mock('@/services/accountExportFile', () => ({
  deliverAccountExport: (...args: unknown[]) => mockDeliverAccountExport(...args),
}));

jest.mock('@/services/accountService', () => ({
  __esModule: true,
  default: {
    export: (...args: unknown[]) => mockAccountExport(...args),
  },
}));

jest.mock('lucide-react-native', () => ({
  Download: () => null,
  ShieldCheck: () => null,
}));

jest.mock('@/components/ui/Button', () => {
  const ReactModule = require('react');
  const { Pressable, Text } = require('react-native');
  return {
    Button: ({
      label,
      onPress,
      testID,
    }: {
      label: string;
      onPress: () => void;
      testID?: string;
    }) =>
      ReactModule.createElement(
        Pressable,
        { onPress, testID },
        ReactModule.createElement(Text, null, label),
      ),
  };
});

import { ExportPanel } from '@/components/features/account/ExportPanel';

const originalPlatformDescriptor = Object.getOwnPropertyDescriptor(Platform, 'OS');

function setPlatform(os: 'ios' | 'web'): void {
  Object.defineProperty(Platform, 'OS', {
    configurable: true,
    value: os,
  });
}

describe('ExportPanel', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setPlatform('ios');
    mockAuthenticateDevice.mockResolvedValue(true);
    mockGetIdentity.mockResolvedValue(null);
    mockAccountExportFileName.mockReturnValue(mockFileName);
    mockDeliverAccountExport.mockResolvedValue({
      uri: 'file:///cache/idif-export.json',
      fileName: mockFileName,
      shared: true,
    });
    mockAccountExport.mockImplementation(async (input: { did: string; profile: unknown }) => ({
      schema: 'idif.account-export',
      schemaVersion: 1,
      exportedAt: '2026-11-29T13:05:00.000Z',
      did: input.did,
      profile: input.profile,
      projects: mockSelection.projects,
      ledgerRecords: mockSelection.records,
      settings: {},
      counts: mockSelection.counts,
      note: 'Export',
    }));
  });

  afterAll(() => {
    if (originalPlatformDescriptor) {
      Object.defineProperty(Platform, 'OS', originalPlatformDescriptor);
    }
  });

  it('shows the export counts', () => {
    render(<ExportPanel />);

    expect(screen.getByText('1 projects · 2 ledger records')).toBeTruthy();
  });

  it('does not export when the native credential prompt is cancelled', async () => {
    mockAuthenticateDevice.mockResolvedValue(false);
    render(<ExportPanel />);

    fireEvent.press(screen.getByTestId('account-export-btn'));

    await waitFor(() =>
      expect(mockShow).toHaveBeenCalledWith('Export cancelled', 'info'),
    );
    expect(mockAuthenticateDevice).toHaveBeenCalledWith(
      'Authentication required to export your data.',
    );
    expect(mockAccountExport).not.toHaveBeenCalled();
    expect(mockDeliverAccountExport).not.toHaveBeenCalled();
  });

  it('creates and delivers the export after native authentication', async () => {
    mockGetIdentity.mockResolvedValue({
      did: 'did:idif:alice',
      profile: { name: 'Identity Alice' },
      seed: new Uint8Array(32),
    });
    render(<ExportPanel />);

    fireEvent.press(screen.getByTestId('account-export-btn'));

    await waitFor(() =>
      expect(mockShow).toHaveBeenCalledWith(
        `Export ready: ${mockFileName}`,
        'success',
      ),
    );
    expect(mockAccountExport).toHaveBeenCalledWith(
      expect.objectContaining({
        did: 'did:idif:alice',
        selection: mockSelection,
        profile: expect.objectContaining({
          name: 'Identity Alice',
          did: 'did:idif:alice',
        }),
      }),
    );
    expect(mockDeliverAccountExport).toHaveBeenCalledWith(
      expect.objectContaining({ did: 'did:idif:alice' }),
      mockFileName,
    );
    expect(mockAccountExportFileName).toHaveBeenCalledWith(
      'did:idif:alice',
      new Date('2026-11-29T13:05:00.000Z'),
    );
  });

  it('shows the native credential notice on device', () => {
    render(<ExportPanel />);

    expect(
      screen.getByText('Authentication required to export your data.'),
    ).toBeTruthy();
  });

  it('shows an error toast when creating the export fails', async () => {
    mockAccountExport.mockRejectedValue(new Error('backend unavailable'));
    render(<ExportPanel />);

    fireEvent.press(screen.getByTestId('account-export-btn'));

    await waitFor(() =>
      expect(mockShow).toHaveBeenCalledWith(
        'Could not create the export. Try again.',
        'error',
      ),
    );
    expect(mockDeliverAccountExport).not.toHaveBeenCalled();
  });

  it('relies on the signed-in session on web', async () => {
    setPlatform('web');
    render(<ExportPanel />);

    fireEvent.press(screen.getByTestId('account-export-btn'));

    await waitFor(() => expect(mockDeliverAccountExport).toHaveBeenCalled());
    expect(mockAuthenticateDevice).not.toHaveBeenCalled();
    expect(
      screen.queryByText('Authentication required to export your data.'),
    ).toBeNull();
  });
});
