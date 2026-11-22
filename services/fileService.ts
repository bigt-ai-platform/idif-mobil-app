import { mockDelay } from './mockDelay';
import { mockProjects, mockFolders, mockFiles } from '@/data/projects';
import type { StorageFolder, StoredFile } from '@/types/files';

let files = [...mockFiles];
const folders = [...mockFolders];

export const fileService = {
  async listFolders(): Promise<StorageFolder[]> {
    return mockDelay([...folders]);
  },

  async listFiles(folderId?: string): Promise<StoredFile[]> {
    const result = folderId ? files.filter((f) => f.folderId === folderId) : [...files];
    return mockDelay(result);
  },

  async listRecentFiles(limit = 10): Promise<StoredFile[]> {
    const sorted = [...files].sort(
      (a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()
    );
    return mockDelay(sorted.slice(0, limit));
  },

  async rename(fileId: string, newName: string): Promise<StoredFile> {
    const file = files.find((f) => f.id === fileId);
    if (!file) throw new Error('File not found.');
    const updated = { ...file, name: newName };
    files = files.map((f) => (f.id === fileId ? updated : f));
    return mockDelay(updated);
  },

  async move(fileId: string, targetFolderId: string): Promise<StoredFile> {
    const file = files.find((f) => f.id === fileId);
    if (!file) throw new Error('File not found.');
    const updated = { ...file, folderId: targetFolderId };
    files = files.map((f) => (f.id === fileId ? updated : f));
    return mockDelay(updated);
  },

  async remove(fileId: string): Promise<void> {
    files = files.filter((f) => f.id !== fileId);
    return mockDelay(undefined);
  },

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
    files = [newFile, ...files];
    return mockDelay(newFile, 800, 1500);
  },

  async storageUsed(): Promise<{ usedBytes: number; totalBytes: number }> {
    const used = files.reduce((sum, f) => sum + f.sizeBytes, 0);
    return mockDelay({ usedBytes: used, totalBytes: 10_737_418_240 }); // 10 GB
  },
};
