import AsyncStorage from '@react-native-async-storage/async-storage';
import { mockDelay } from './mockDelay';
import { mockFolders, mockFiles } from '@/data/projects';
import type { StorageFolder, StoredFile } from '@/types/files';
import { isBackendLive } from './backend/config';
import { ensureIdentity } from './backend/identity';
import { uploadBlob } from './backend/records';
import { readFileBytes } from './fileDigest';
import {
  loadUserState,
  saveUserState,
  USER_STATE_KEYS,
} from './backend/userState';

const STORAGE_KEY = 'idif-files-v1';
/** Fallback quota; the files screen replaces it with the user's plan quota. */
const DEFAULT_TOTAL_BYTES = 5 * 1024 * 1024 * 1024;

/**
 * Default vault folders for a live account. They are a stable product default,
 * not demo fixtures, so a reinstall starts from the same structure without
 * importing the seeded project catalog.
 */
const DEFAULT_FOLDERS: StorageFolder[] = [
  { id: 'folder_001', name: 'AI & Robotics', color: 'amber', iconName: 'Cpu', itemCount: 0, sizeBytes: 0, lastModified: new Date(0).toISOString() },
  { id: 'folder_002', name: 'Hardware & HSM', color: 'green', iconName: 'Microchip', itemCount: 0, sizeBytes: 0, lastModified: new Date(0).toISOString() },
  { id: 'folder_003', name: 'Protocols & EVM', color: 'orange', iconName: 'Network', itemCount: 0, sizeBytes: 0, lastModified: new Date(0).toISOString() },
  { id: 'folder_004', name: 'Patents & Deeds', color: 'rose', iconName: 'Award', itemCount: 0, sizeBytes: 0, lastModified: new Date(0).toISOString() },
];

let mockFileRows = [...mockFiles];
let liveRows: StoredFile[] | null = null;

async function loadLive(): Promise<StoredFile[]> {
  if (liveRows) return liveRows;
  try {
    const remote = await loadUserState<StoredFile[]>(USER_STATE_KEYS.vaultFiles);
    if (Array.isArray(remote)) {
      liveRows = remote;
      return liveRows;
    }
  } catch {
    // Fall through to the local cache when the backend is unreachable.
  }
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    liveRows = raw ? (JSON.parse(raw) as StoredFile[]) : [];
  } catch {
    liveRows = [];
  }
  return liveRows;
}

async function saveLive(rows: StoredFile[]): Promise<void> {
  liveRows = rows;
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(rows));
  await saveUserState(USER_STATE_KEYS.vaultFiles, rows);
}

function withFolderCounts(files: StoredFile[]): StorageFolder[] {
  return DEFAULT_FOLDERS.map((folder) => {
    const inFolder = files.filter((file) => file.folderId === folder.id);
    return {
      ...folder,
      itemCount: inFolder.length,
      sizeBytes: inFolder.reduce((sum, file) => sum + file.sizeBytes, 0),
      lastModified: inFolder[0]?.uploadedAt ?? folder.lastModified,
    };
  });
}

export interface PickedFile {
  uri: string;
  name: string;
  sizeBytes: number;
  mimeType?: string;
}

export const fileService = {
  async listFolders(): Promise<StorageFolder[]> {
    if (isBackendLive) return withFolderCounts(await loadLive());
    return mockDelay([...mockFolders]);
  },

  async listFiles(folderId?: string): Promise<StoredFile[]> {
    if (isBackendLive) {
      const files = await loadLive();
      return folderId ? files.filter((f) => f.folderId === folderId) : [...files];
    }
    const result = folderId
      ? mockFileRows.filter((f) => f.folderId === folderId)
      : [...mockFileRows];
    return mockDelay(result);
  },

  async listRecentFiles(limit = 10): Promise<StoredFile[]> {
    const files = isBackendLive ? await loadLive() : mockFileRows;
    const sorted = [...files].sort(
      (a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime(),
    );
    if (isBackendLive) return sorted.slice(0, limit);
    return mockDelay(sorted.slice(0, limit));
  },

  async rename(fileId: string, newName: string): Promise<StoredFile> {
    const rows = isBackendLive ? await loadLive() : mockFileRows;
    const file = rows.find((f) => f.id === fileId);
    if (!file) throw new Error('File not found.');
    const updated = { ...file, name: newName };
    const next = rows.map((f) => (f.id === fileId ? updated : f));
    if (isBackendLive) await saveLive(next);
    else mockFileRows = next;
    return isBackendLive ? updated : mockDelay(updated);
  },

  async move(fileId: string, targetFolderId: string): Promise<StoredFile> {
    const rows = isBackendLive ? await loadLive() : mockFileRows;
    const file = rows.find((f) => f.id === fileId);
    if (!file) throw new Error('File not found.');
    const updated = { ...file, folderId: targetFolderId };
    const next = rows.map((f) => (f.id === fileId ? updated : f));
    if (isBackendLive) await saveLive(next);
    else mockFileRows = next;
    return isBackendLive ? updated : mockDelay(updated);
  },

  async remove(fileId: string): Promise<void> {
    const rows = isBackendLive ? await loadLive() : mockFileRows;
    const next = rows.filter((f) => f.id !== fileId);
    if (isBackendLive) {
      await saveLive(next);
      return;
    }
    mockFileRows = next;
    return mockDelay(undefined);
  },

  /** Mock/demo upload (name + size only). */
  async upload(folderId: string, name: string, sizeBytes: number): Promise<StoredFile> {
    const newFile: StoredFile = {
      id: 'file_' + Math.random().toString(36).slice(2),
      folderId,
      name,
      extension: '.' + name.split('.').pop()!,
      sizeBytes,
      uploadedAt: new Date().toISOString(),
      status: 'sealed',
      projectId: null,
    };
    mockFileRows = [newFile, ...mockFileRows];
    return mockDelay(newFile, 800, 1500);
  },

  /**
   * Live upload: the bytes go to the content gateway (content-addressed by
   * SHA-256) and the vault keeps the local metadata row with its CID.
   */
  async uploadPicked(folderId: string, picked: PickedFile): Promise<StoredFile> {
    if (!isBackendLive) {
      return fileService.upload(folderId, picked.name, picked.sizeBytes);
    }
    const did = (await ensureIdentity()).did;
    const bytes = await readFileBytes(picked.uri);
    const blob = await uploadBlob(
      did,
      bytes,
      picked.mimeType || 'application/octet-stream',
    );
    const row: StoredFile = {
      id: `file_${blob.cid.slice(0, 16)}`,
      folderId,
      name: picked.name,
      extension: picked.name.includes('.')
        ? `.${picked.name.split('.').pop()}`
        : '',
      sizeBytes: bytes.length,
      uploadedAt: new Date().toISOString(),
      status: 'sealed',
      projectId: null,
      cid: blob.cid,
      mime: blob.mime,
    };
    const rows = await loadLive();
    await saveLive([row, ...rows.filter((file) => file.id !== row.id)]);
    return row;
  },

  async storageUsed(): Promise<{ usedBytes: number; totalBytes: number }> {
    const rows = isBackendLive ? await loadLive() : mockFileRows;
    const used = rows.reduce((sum, f) => sum + f.sizeBytes, 0);
    if (isBackendLive) return { usedBytes: used, totalBytes: DEFAULT_TOTAL_BYTES };
    return mockDelay({ usedBytes: used, totalBytes: DEFAULT_TOTAL_BYTES });
  },
};
