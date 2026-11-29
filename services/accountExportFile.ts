/**
 * services/accountExportFile.ts
 * Cross-platform delivery of an account export.
 *
 * Web gets a real browser download; native writes a JSON file into the cache
 * directory and opens the system share sheet. Native modules are loaded only on
 * the native branch via `require`, which keeps Jest/the web runtime from
 * evaluating them while still letting tests mock the modules.
 */

import { Platform } from 'react-native';
import type * as ExpoFileSystem from 'expo-file-system';
import type * as ExpoSharing from 'expo-sharing';
import type { AccountExportPayload } from './accountExport';

export interface AccountExportDelivery {
  uri: string;
  fileName: string;
  shared: boolean;
}

function deliverWeb(json: string, fileName: string): AccountExportDelivery {
  if (
    typeof document === 'undefined' ||
    typeof Blob === 'undefined' ||
    typeof URL === 'undefined' ||
    typeof URL.createObjectURL !== 'function'
  ) {
    throw new Error('File downloads are not available in this browser.');
  }

  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.rel = 'noopener';
  anchor.style.display = 'none';

  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  // Keep the object URL alive long enough for slow mobile browsers to start
  // the download, then release it.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);

  return { uri: url, fileName, shared: false };
}

export async function deliverAccountExport(
  payload: AccountExportPayload,
  fileName: string,
): Promise<AccountExportDelivery> {
  const json = JSON.stringify(payload, null, 2);

  if (Platform.OS === 'web') {
    return deliverWeb(json, fileName);
  }

  // eslint-disable-next-line @typescript-eslint/no-require-imports -- loaded only on native so Jest/web never evaluate it.
  const { File, Paths } = require('expo-file-system') as typeof ExpoFileSystem;
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- loaded only on native so Jest/web never evaluate it.
  const Sharing = require('expo-sharing') as typeof ExpoSharing;

  const file = new File(Paths.cache, fileName);
  if (file.exists) file.delete();
  file.create({ overwrite: true });
  file.write(json);

  if (!(await Sharing.isAvailableAsync())) {
    return { uri: file.uri, fileName, shared: false };
  }

  try {
    await Sharing.shareAsync(file.uri, {
      mimeType: 'application/json',
      UTI: 'public.json',
      dialogTitle: fileName,
    });
  } catch {
    // The export is already on disk; a dismissed/broken share sheet must not
    // turn a successful write into a failed export.
    return { uri: file.uri, fileName, shared: false };
  }

  return { uri: file.uri, fileName, shared: true };
}
