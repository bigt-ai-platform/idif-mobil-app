import { getSimulateFailure } from '@/services/mockDelay';
import { isBackendLive } from '@/services/backend/config';
import { ensureIdentity } from '@/services/backend/identity';
import { uploadBlob } from '@/services/backend/records';
import { sha256Hex, utf8 } from '@/services/backend/did';
import { hashDocuments, readFileBytes, sha256BytesHex } from '@/services/fileDigest';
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

/** Files whose content is committed to by the signed record. */
function publishableFiles(files: DraftFile[]): DraftFile[] {
  return files.filter((file) => file.status === 'done');
}

/**
 * SHA-256 over the selected file contents (a Merkle-style root for multi-file
 * proofs). This is what the review screen shows and what the signed record
 * commits to.
 */
export async function computeContentFingerprint(
  files: DraftFile[],
): Promise<string> {
  const { root } = await hashDocuments(publishableFiles(files));
  return root;
}

/**
 * Hash the selected bytes again, then upload them (live mode) and return the
 * digest/CID pair for `social.ip-register`.
 *
 * `expectedRoot` is the value the user reviewed. Re-hashing here detects a
 * file that changed or was replaced by the OS cache after review.
 */
export async function uploadPublishDocuments(
  files: DraftFile[],
  expectedRoot?: string,
): Promise<{ docCid: string; docHash: string }> {
  const selected = publishableFiles(files);
  const { root, hashes } = await hashDocuments(selected);
  if (expectedRoot && expectedRoot !== root) {
    throw new Error(
      'A selected file changed after review. Go back and review the documents again.',
    );
  }

  if (!isBackendLive) {
    // Mock mode has no object store; the content digest still identifies the proof.
    return { docCid: root, docHash: root };
  }

  const did = (await ensureIdentity()).did;
  let primaryCid: string | undefined;
  for (let index = 0; index < selected.length; index += 1) {
    const file = selected[index];
    const bytes = await readFileBytes(file.uri);
    // Only upload bytes that still match the digest the record commits to.
    if ((await sha256BytesHex(bytes)) !== hashes[index].hash) {
      throw new Error(
        'A selected file changed while publishing. Go back and review the documents again.',
      );
    }
    const uploaded = await uploadBlob(
      did,
      bytes,
      file.mimeType || 'application/octet-stream',
      hashes[index].hash,
    );
    if (!primaryCid) primaryCid = uploaded.cid;
  }
  return { docCid: primaryCid ?? root, docHash: root };
}

/**
 * Deterministic metadata digest, used where no file bytes are available
 * (for example "add version" on an existing IP record).
 *
 * Always 64 lowercase hex so the dai record builder accepts it as `docHash`.
 */
export function computeFingerprint(draft: Pick<PublishDraft, 'title' | 'description' | 'category' | 'protection' | 'files'>): string {
  const raw = JSON.stringify({
    title: draft.title,
    description: draft.description,
    category: draft.category,
    protection: draft.protection,
    files: draft.files.map((file) => ({ name: file.name, sizeBytes: file.sizeBytes })),
  });
  return sha256Hex(utf8(raw));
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
  computeContentFingerprint,
  uploadPublishDocuments,
  estimateFee,
  formatFileSize,
  isSupportedFileType,
  validateDraftFile,
  publishDraft,
};
