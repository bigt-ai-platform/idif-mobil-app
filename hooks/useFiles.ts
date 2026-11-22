import { useState, useCallback, useMemo } from 'react';
import { fileService } from '@/services/fileService';
import type { StorageFolder, StoredFile, SortKey, ViewMode } from '@/types/files';
import { useSettingsStore } from '@/store/settingsStore';

export function useFiles() {
  const [folders, setFolders] = useState<StorageFolder[]>([]);
  const [files, setFiles] = useState<StoredFile[]>([]);
  const [storage, setStorage] = useState({ usedBytes: 0, totalBytes: 1 });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { filesSortKey: sortKey, filesViewMode: viewMode, setFilesSortKey: setSortKey, setFilesViewMode: setViewMode } = useSettingsStore();

  const fetchAll = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [fols, fils, stats] = await Promise.all([
        fileService.listFolders(),
        fileService.listFiles(),
        fileService.storageUsed(),
      ]);
      setFolders(fols);
      setFiles(fils);
      setStorage(stats);
    } catch {
      setError('Could not load storage data.');
    } finally {
      setLoading(false);
    }
  }, []);

  const refresh = useCallback(async () => {
    try {
      setRefreshing(true);
      const [fols, fils, stats] = await Promise.all([
        fileService.listFolders(),
        fileService.listFiles(),
        fileService.storageUsed(),
      ]);
      setFolders(fols);
      setFiles(fils);
      setStorage(stats);
    } catch {
      // ignore
    } finally {
      setRefreshing(false);
    }
  }, []);

  const sortedFiles = useMemo(() => {
    const sorted = [...files];
    if (sortKey === 'name') {
      sorted.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortKey === 'date') {
      sorted.sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime());
    } else if (sortKey === 'size') {
      sorted.sort((a, b) => b.sizeBytes - a.sizeBytes);
    }
    return sorted;
  }, [files, sortKey]);

  return {
    folders,
    files: sortedFiles,
    storage,
    loading,
    refreshing,
    error,
    sortKey,
    viewMode,
    setSortKey,
    setViewMode,
    fetchAll,
    refresh,
  };
}
