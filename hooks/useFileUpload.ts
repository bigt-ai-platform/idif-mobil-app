import { useEffect } from 'react';
import { Platform } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { useToast } from '@/hooks';
import { setSimulateFailure } from '@/services/mockDelay';
import { uploadFile, validateDraftFile } from '@/services/publishService';
import { usePublishStore } from '@/store/publishStore';
import { useSettingsStore } from '@/store/settingsStore';
import type { DraftFile } from '@/types/publish';

type PickedFile = { name: string; uri: string; mimeType?: string; size?: number };

function guessMime(name: string): string {
  const ext = name.toLowerCase().split('.').pop() ?? '';
  const map: Record<string, string> = {
    pdf: 'application/pdf',
    doc: 'application/msword',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    txt: 'text/plain',
    md: 'text/markdown',
    json: 'application/json',
    zip: 'application/zip',
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    gif: 'image/gif',
    mp4: 'video/mp4',
    mov: 'video/quicktime',
    webm: 'video/webm',
    js: 'text/javascript',
    ts: 'text/typescript',
    tsx: 'text/typescript',
    py: 'text/x-python',
  };
  return map[ext] ?? 'application/octet-stream';
}

/**
 * Android system picker via expo-file-system.
 *
 * expo-document-picker returns `canceled` on some Huawei/EMUI builds even after
 * a file is chosen. The FileSystem picker uses ACTION_OPEN_DOCUMENT directly
 * and returns a content:// File. Single-file mode is deliberate: the
 * multi-select DocumentsUI mode is what triggers the canceled result here.
 */
async function pickAndroidFile(mimeTypes?: string[]): Promise<PickedFile[]> {
  const result = await File.pickFileAsync(
    mimeTypes && mimeTypes.length ? { multipleFiles: false, mimeTypes } : { multipleFiles: false },
  );
  if (result.canceled || !result.result) return [];
  const file = result.result;
  const name = file.name || 'file';
  return [
    {
      name,
      uri: file.uri,
      size: file.size ?? 0,
      mimeType: file.type || guessMime(name),
    },
  ];
}

export function useFileUpload() {
  const toast = useToast();
  const simulateFailure = useSettingsStore((state) => state.simulateFailure);
  const draft = usePublishStore((state) => state.draft);
  const updateDraft = usePublishStore((state) => state.updateDraft);

  useEffect(() => {
    setSimulateFailure(simulateFailure);
  }, [simulateFailure]);

  function patchFile(id: string, update: Partial<DraftFile>) {
    const store = usePublishStore.getState();
    store.updateDraft({
      files: store.draft.files.map((file) => file.id === id ? { ...file, ...update } : file),
    });
  }

  async function processFile(file: DraftFile) {
    const progressTimer = setTimeout(() => patchFile(file.id, { progress: 62 }), 220);
    try {
      const result = await uploadFile(file);
      clearTimeout(progressTimer);
      patchFile(file.id, result);
    } catch (error) {
      clearTimeout(progressTimer);
      patchFile(file.id, {
        status: 'failed',
        progress: 100,
        error: error instanceof Error ? error.message : 'Upload failed.',
      });
    }
  }

  function addFiles(items: PickedFile[]) {
    const currentCount = usePublishStore.getState().draft.files.length;
    const accepted: DraftFile[] = [];

    for (const item of items) {
      const validationError = validateDraftFile({ name: item.name, sizeBytes: item.size ?? 0 });
      if (validationError) {
        toast.show(`${item.name}: ${validationError}`, 'info');
        continue;
      }
      if (currentCount + accepted.length >= 10) {
        toast.show('You can add up to 10 files.', 'info');
        break;
      }
      accepted.push({
        id: `file_${Date.now()}_${Math.random().toString(36).slice(2)}`,
        name: item.name,
        uri: item.uri,
        sizeBytes: item.size ?? 0,
        mimeType: item.mimeType || 'application/octet-stream',
        status: 'uploading',
        progress: 12,
      });
    }

    if (!accepted.length) return;
    updateDraft({ files: [...usePublishStore.getState().draft.files, ...accepted] });
    // The selected files render below the upload area; without this the
    // picker appears to have done nothing on a small phone.
    toast.show(
      `${accepted.length} file${accepted.length === 1 ? '' : 's'} added.`,
      'success',
    );
    accepted.forEach((file) => void processFile(file));
  }

  async function pickDocuments() {
    try {
      if (Platform.OS === 'android') {
        addFiles(await pickAndroidFile());
        return;
      }
      const result = await DocumentPicker.getDocumentAsync({ multiple: true, copyToCacheDirectory: true });
      if (result.canceled) return;
      addFiles(result.assets.map((asset) => ({
        name: asset.name,
        uri: asset.uri,
        mimeType: asset.mimeType || 'application/octet-stream',
        size: asset.size ?? 0,
      })));
    } catch (error) {
      toast.show(error instanceof Error ? error.message : 'Unable to open the document picker.', 'error');
    }
  }

  async function pickImages() {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, quality: 1 });
      if (result.canceled) return;
      addFiles(result.assets.map((asset) => ({
        name: asset.fileName || 'image.png',
        uri: asset.uri,
        mimeType: asset.mimeType || 'image/png',
        size: asset.fileSize ?? 0,
      })));
    } catch (error) {
      toast.show(error instanceof Error ? error.message : 'Unable to open the photo library.', 'error');
    }
  }

  async function pickVideos() {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['videos'], allowsMultipleSelection: true, quality: 1 });
      if (result.canceled) return;
      addFiles(result.assets.map((asset) => ({
        name: asset.fileName || 'video.mp4',
        uri: asset.uri,
        mimeType: asset.mimeType || 'video/mp4',
        size: asset.fileSize ?? 0,
      })));
    } catch (error) {
      toast.show(error instanceof Error ? error.message : 'Unable to open the video library.', 'error');
    }
  }

  async function pickCode() {
    try {
      const types = ['application/json', 'text/plain', 'text/markdown', 'text/javascript', 'text/typescript', 'application/javascript', 'application/typescript'];
      if (Platform.OS === 'android') {
        addFiles(await pickAndroidFile(types));
        return;
      }
      const result = await DocumentPicker.getDocumentAsync({
        multiple: true,
        copyToCacheDirectory: true,
        type: types,
      });
      if (result.canceled) return;
      addFiles(result.assets.map((asset) => ({
        name: asset.name,
        uri: asset.uri,
        mimeType: asset.mimeType || 'text/plain',
        size: asset.size ?? 0,
      })));
    } catch (error) {
      toast.show(error instanceof Error ? error.message : 'Unable to open the code picker.', 'error');
    }
  }

  function retryFile(id: string) {
    const file = usePublishStore.getState().draft.files.find((item) => item.id === id);
    if (!file) return;
    patchFile(id, { status: 'uploading', progress: 12, error: undefined });
    void processFile({ ...file, status: 'uploading', progress: 12, error: undefined });
  }

  function removeFile(id: string) {
    const store = usePublishStore.getState();
    store.updateDraft({ files: store.draft.files.filter((file) => file.id !== id) });
  }

  return { draft, pickDocuments, pickImages, pickVideos, pickCode, retryFile, removeFile };
}
