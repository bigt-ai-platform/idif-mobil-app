import { Platform } from 'react-native';
import type { AccountExportPayload } from '@/services/accountExport';

const mockFile = {
  exists: false,
  uri: 'file:///cache/idif-export.json',
  create: jest.fn(),
  write: jest.fn(),
  delete: jest.fn(),
};

jest.mock('expo-file-system', () => ({
  Paths: { cache: 'cache-dir' },
  File: jest.fn(() => mockFile),
}));

jest.mock('expo-sharing', () => ({
  isAvailableAsync: jest.fn(),
  shareAsync: jest.fn(),
}));

import { deliverAccountExport } from '@/services/accountExportFile';

const fileSystem = jest.requireMock('expo-file-system') as {
  File: jest.Mock;
  Paths: { cache: string };
};
const sharing = jest.requireMock('expo-sharing') as {
  isAvailableAsync: jest.Mock;
  shareAsync: jest.Mock;
};

const originalPlatformDescriptor = Object.getOwnPropertyDescriptor(Platform, 'OS');
const originalDocumentDescriptor = Object.getOwnPropertyDescriptor(
  globalThis,
  'document',
);
const originalCreateObjectUrl = Object.getOwnPropertyDescriptor(
  URL,
  'createObjectURL',
);
const originalRevokeObjectUrl = Object.getOwnPropertyDescriptor(
  URL,
  'revokeObjectURL',
);

function setPlatform(os: 'ios' | 'android' | 'web'): void {
  Object.defineProperty(Platform, 'OS', {
    configurable: true,
    value: os,
  });
}

/** Restore globals replaced by the web download test so later tests stay clean. */
function restoreBrowserGlobals(): void {
  if (originalDocumentDescriptor) {
    Object.defineProperty(globalThis, 'document', originalDocumentDescriptor);
  } else {
    Reflect.deleteProperty(globalThis as unknown as Record<string, unknown>, 'document');
  }
  if (originalCreateObjectUrl) {
    Object.defineProperty(URL, 'createObjectURL', originalCreateObjectUrl);
  } else {
    Reflect.deleteProperty(URL, 'createObjectURL');
  }
  if (originalRevokeObjectUrl) {
    Object.defineProperty(URL, 'revokeObjectURL', originalRevokeObjectUrl);
  } else {
    Reflect.deleteProperty(URL, 'revokeObjectURL');
  }
}

const payload: AccountExportPayload = {
  schema: 'idif.account-export',
  schemaVersion: 1,
  exportedAt: '2026-11-29T13:05:00.000Z',
  did: 'did:idif:alice',
  profile: { name: 'Alice' },
  projects: [],
  ledgerRecords: [],
  settings: {},
  counts: { projects: 0, records: 0 },
  note: 'Export',
};

const fileName = 'idif-export-alice-20261129-1305.json';

describe('deliverAccountExport', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockFile.exists = false;
    mockFile.create.mockClear();
    mockFile.write.mockClear();
    mockFile.delete.mockClear();
  });

  afterAll(() => {
    if (originalPlatformDescriptor) {
      Object.defineProperty(Platform, 'OS', originalPlatformDescriptor);
    }
    restoreBrowserGlobals();
  });

  it('writes a JSON file and opens the native share sheet', async () => {
    setPlatform('ios');
    sharing.isAvailableAsync.mockResolvedValue(true);
    sharing.shareAsync.mockResolvedValue(undefined);

    const result = await deliverAccountExport(payload, fileName);

    expect(fileSystem.File).toHaveBeenCalledWith('cache-dir', fileName);
    expect(mockFile.create).toHaveBeenCalledWith({ overwrite: true });
    expect(mockFile.write).toHaveBeenCalledWith(JSON.stringify(payload, null, 2));
    expect(sharing.shareAsync).toHaveBeenCalledWith(
      mockFile.uri,
      expect.objectContaining({
        mimeType: 'application/json',
        UTI: 'public.json',
      }),
    );
    expect(result).toEqual({
      uri: mockFile.uri,
      fileName,
      shared: true,
    });
  });

  it('replaces an existing file before writing', async () => {
    setPlatform('ios');
    mockFile.exists = true;
    sharing.isAvailableAsync.mockResolvedValue(true);
    sharing.shareAsync.mockResolvedValue(undefined);

    await deliverAccountExport(payload, fileName);

    expect(mockFile.delete).toHaveBeenCalled();
    expect(mockFile.create).toHaveBeenCalledWith({ overwrite: true });
  });

  it('writes and shares the export on Android', async () => {
    setPlatform('android');
    sharing.isAvailableAsync.mockResolvedValue(true);
    sharing.shareAsync.mockResolvedValue(undefined);

    const result = await deliverAccountExport(payload, fileName);

    expect(fileSystem.File).toHaveBeenCalledWith('cache-dir', fileName);
    expect(mockFile.write).toHaveBeenCalledWith(JSON.stringify(payload, null, 2));
    expect(sharing.shareAsync).toHaveBeenCalledWith(
      mockFile.uri,
      expect.objectContaining({ mimeType: 'application/json' }),
    );
    expect(result).toEqual({
      uri: mockFile.uri,
      fileName,
      shared: true,
    });
  });

  it('keeps a written file when the share sheet rejects', async () => {
    setPlatform('android');
    sharing.isAvailableAsync.mockResolvedValue(true);
    sharing.shareAsync.mockRejectedValue(new Error('share cancelled'));

    const result = await deliverAccountExport(payload, fileName);

    expect(mockFile.write).toHaveBeenCalled();
    expect(result).toEqual({
      uri: mockFile.uri,
      fileName,
      shared: false,
    });
  });

  it('keeps the file when sharing is unavailable', async () => {
    setPlatform('ios');
    sharing.isAvailableAsync.mockResolvedValue(false);

    const result = await deliverAccountExport(payload, fileName);

    expect(result.shared).toBe(false);
    expect(sharing.shareAsync).not.toHaveBeenCalled();
  });

  it('triggers a browser download on web', async () => {
    jest.useFakeTimers();
    setPlatform('web');

    const anchor = {
      href: '',
      download: '',
      rel: '',
      style: { display: '' },
      click: jest.fn(),
      remove: jest.fn(),
    };
    const createElement = jest.fn(() => anchor);
    const appendChild = jest.fn();

    Object.defineProperty(globalThis, 'document', {
      configurable: true,
      value: { createElement, body: { appendChild } },
    });
    const createObjectURL = jest.fn(() => 'blob:idif-export');
    const revokeObjectURL = jest.fn();
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      value: createObjectURL,
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      value: revokeObjectURL,
    });

    try {
      const result = await deliverAccountExport(payload, fileName);

      expect(createElement).toHaveBeenCalledWith('a');
      expect(appendChild).toHaveBeenCalledWith(anchor);
      expect(anchor.href).toBe('blob:idif-export');
      expect(anchor.download).toBe(fileName);
      expect(anchor.click).toHaveBeenCalled();
      expect(anchor.remove).toHaveBeenCalled();
      expect(result).toEqual({
        uri: 'blob:idif-export',
        fileName,
        shared: false,
      });

      jest.runAllTimers();
      expect(revokeObjectURL).toHaveBeenCalledWith('blob:idif-export');
    } finally {
      jest.useRealTimers();
      restoreBrowserGlobals();
    }
  });
});
