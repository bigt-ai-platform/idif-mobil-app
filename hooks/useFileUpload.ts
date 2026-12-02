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
import {
  extensionForMime,
  isSupportedFileType,
  mimeForName,
  mimeFromHeader,
  normalizeFileName,
} from '@/utils/fileTypes';
import type { DraftFile } from '@/types/publish';

type PickedFile = { name: string; uri: string; mimeType?: string; size?: number };

/** Read the leading bytes when Android exposes no MIME type or extension. */
async function detectMimeType(uri: string): Promise<string | undefined> {
  try {
    const handle = new File(uri).open();
    try {
      return mimeFromHeader(handle.readBytes(16));
    } finally {
      handle.close();
    }
  } catch {
    // Some content providers do not implement random-access handles; the
    // whole-file read already powers hashing, so reuse it as a fallback.
    try {
      const bytes = await new File(uri).bytes();
      return mimeFromHeader(bytes.slice(0, 16));
    } catch {
      return undefined;
    }
  }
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
  const rawName = file.name || 'file';
  let mimeType = file.type || mimeForName(rawName);
  // Huawei's DocumentsUI returns a document id (`msf:1000017921`) rather than
  // the display name. If both the name and MIME type are unusable, sniff the
  // file header so a PDF is still accepted.
  if (!isSupportedFileType(rawName) && !extensionForMime(mimeType)) {
    mimeType = (await detectMimeType(file.uri)) ?? mimeType;
  }
  return [
    {
      name: normalizeFileName(rawName, mimeType),
      uri: file.uri,
      size: file.size ?? 0,
      mimeType,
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
      const validationError = validateDraftFile({
        name: item.name,
        sizeBytes: item.size ?? 0,
        mimeType: item.mimeType,
      });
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
        mimeType: asset.mimeType || mimeForName(asset.name),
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
