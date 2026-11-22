import { getSimulateFailure } from '@/services/mockDelay';
import type { DraftFile, PublishDraft, PublishProtection, PublishResult } from '@/types/publish';

const MAX_FILE_SIZE = 100 * 1024 * 1024;

export async function uploadFile(file: DraftFile): Promise<DraftFile> {
  const shouldFail = getSimulateFailure();
  await new Promise((resolve) => setTimeout(resolve, 500 + Math.random() * 600));
  if (shouldFail) {
    throw new Error('Upload failed. Please retry.');
  }
  return {
    ...file,
    status: 'done',
    progress: 100,
    error: undefined,
  };
}

export function computeFingerprint(draft: Pick<PublishDraft, 'title' | 'description' | 'category' | 'protection' | 'files'>): string {
  const raw = JSON.stringify({
    title: draft.title,
    description: draft.description,
    category: draft.category,
    protection: draft.protection,
    files: draft.files.map((file) => ({ name: file.name, sizeBytes: file.sizeBytes, uri: file.uri })),
  });

  let hash = 0;
  for (let i = 0; i < raw.length; i += 1) {
    hash = (hash * 31 + raw.charCodeAt(i)) >>> 0;
  }

  return `0x${(hash >>> 0).toString(16).padStart(8, '0').slice(0, 16)}...${(hash >>> 0).toString(16).slice(-6)}`;
}

export function estimateFee(protection: PublishProtection | null, fileCount: number): { tokens: number; usd: number } {
  const base = protection === 'patent' ? 26 : protection === 'trademark' ? 14 : protection === 'copyright' ? 12 : protection === 'tradesecret' ? 18 : 8;
  const tokenEstimate = base + fileCount * 2;
  return {
    tokens: tokenEstimate,
    usd: tokenEstimate * 0.82,
  };
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function isSupportedFileType(name: string): boolean {
  const lower = name.toLowerCase();
  const supported = ['.pdf', '.doc', '.docx', '.jpg', '.jpeg', '.png', '.gif', '.mp4', '.mov', '.webm', '.txt', '.md', '.js', '.ts', '.tsx', '.py', '.json', '.zip'];
  return supported.some((ext) => lower.endsWith(ext));
}

export function validateDraftFile(file: { name: string; sizeBytes: number }): string | null {
  if (!isSupportedFileType(file.name)) return 'Unsupported file format.';
  if (file.sizeBytes > MAX_FILE_SIZE) return 'Files must be 100 MB or smaller.';
  return null;
}

export async function publishDraft(draft: PublishDraft): Promise<PublishResult> {
  const shouldFail = getSimulateFailure();
  if (shouldFail) {
    throw new Error('The blockchain write failed. Please try again.');
  }

  await new Promise((resolve) => setTimeout(resolve, 700));
  return {
    success: true,
    projectId: `project_${Date.now()}`,
    txId: `0x${Math.random().toString(16).slice(2, 10)}`,
    fingerprint: draft.fingerprint || '0xmock-hash',
    timestamp: new Date().toISOString(),
  };
}

export const publishService = {
  uploadFile,
  computeFingerprint,
  estimateFee,
  formatFileSize,
  isSupportedFileType,
  validateDraftFile,
  publishDraft,
};
