/**
 * Content hashing for proof-of-authorship records.
 *
 * A published record must commit to the bytes the user selected, not to the
 * file name or a local URI. `expo-file-system` reads the picker's cached copy
 * and `expo-crypto` hashes it with the platform SHA-256 implementation.
 */
import { Platform } from 'react-native';
import { File } from 'expo-file-system';
import * as Crypto from 'expo-crypto';
import { bytesToHex } from './backend/did';

/** Read a picker file. On web the URI is usually a blob/data URL. */
export async function readFileBytes(uri: string): Promise<Uint8Array> {
  if (Platform.OS === 'web') {
    const response = await fetch(uri);
    if (!response.ok) throw new Error(`Could not read the selected file (${response.status}).`);
    return new Uint8Array(await response.arrayBuffer());
  }
  return new File(uri).bytes();
}

/** SHA-256 of raw bytes as lowercase hexadecimal. */
export async function sha256BytesHex(bytes: Uint8Array): Promise<string> {
  // `Crypto.digest` accepts a BufferSource; the DOM type wants an ArrayBuffer
  // view over a non-shared ArrayBuffer, so normalise the view first.
  const data =
    bytes.byteOffset === 0 && bytes.byteLength === bytes.buffer.byteLength
      ? (bytes.buffer as ArrayBuffer)
      : (bytes.slice().buffer as ArrayBuffer);
  const digest = await Crypto.digest(Crypto.CryptoDigestAlgorithm.SHA256, data);
  return bytesToHex(new Uint8Array(digest));
}

/**
 * Hash a document list. One file hashes to its own digest so a verifier can
 * compare the file directly; several files hash to a deterministic root over
 * their ordered digests.
 */
export async function hashDocuments(
  files: ReadonlyArray<{ id: string; name: string; uri: string }>,
): Promise<{ root: string; hashes: Array<{ id: string; name: string; hash: string }> }> {
  const hashes: Array<{ id: string; name: string; hash: string }> = [];
  for (const file of files) {
    let bytes: Uint8Array;
    try {
      bytes = await readFileBytes(file.uri);
    } catch {
      throw new Error(
        `“${file.name}” can no longer be read. Re-add it before publishing.`,
      );
    }
    hashes.push({ id: file.id, name: file.name, hash: await sha256BytesHex(bytes) });
  }
  if (hashes.length === 0) throw new Error('Add at least one file before publishing.');
  const root =
    hashes.length === 1
      ? hashes[0].hash
      : await sha256BytesHex(new TextEncoder().encode(hashes.map((item) => item.hash).join('')));
  return { root, hashes };
}
