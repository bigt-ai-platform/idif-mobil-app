/**
 * File-type helpers shared by the picker and the publish validation.
 *
 * Android content:// URIs often expose a document id (for example
 * `msf:1000017921`) instead of a display name. Keep the extension logic in
 * one place so an extensionless pick can still be classified by MIME type or
 * by its magic bytes.
 */

export const SUPPORTED_EXTENSIONS = [
  '.pdf', '.doc', '.docx', '.jpg', '.jpeg', '.png', '.gif', '.mp4', '.mov',
  '.webm', '.txt', '.md', '.js', '.ts', '.tsx', '.py', '.json', '.zip',
] as const;

const MIME_BY_EXTENSION: Record<string, string> = {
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

const EXTENSION_BY_MIME: Record<string, string> = {
  'application/pdf': 'pdf',
  'application/msword': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'text/plain': 'txt',
  'text/markdown': 'md',
  'application/json': 'json',
  'application/zip': 'zip',
  'application/x-zip-compressed': 'zip',
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/gif': 'gif',
  'video/mp4': 'mp4',
  'video/quicktime': 'mov',
  'video/webm': 'webm',
  'text/javascript': 'js',
  'application/javascript': 'js',
  'text/typescript': 'ts',
  'application/typescript': 'ts',
  'text/x-python': 'py',
};

export function extensionOf(name: string): string {
  const ext = name.toLowerCase().split('.').pop() ?? '';
  return name.includes('.') ? ext : '';
}

export function isSupportedFileType(name: string): boolean {
  const ext = extensionOf(name);
  return Boolean(ext) && (SUPPORTED_EXTENSIONS as readonly string[]).includes(`.${ext}`);
}

export function isSupportedMimeType(mime: string | undefined): boolean {
  if (!mime) return false;
  return Boolean(EXTENSION_BY_MIME[mime.toLowerCase().split(';')[0].trim()]);
}

export function extensionForMime(mime: string | undefined): string | undefined {
  if (!mime) return undefined;
  return EXTENSION_BY_MIME[mime.toLowerCase().split(';')[0].trim()];
}

export function mimeForName(name: string): string {
  const ext = extensionOf(name);
  return (ext && MIME_BY_EXTENSION[ext]) || 'application/octet-stream';
}

/**
 * Turn a picker's document id into a name the rest of the app can use.
 * `msf:1000017921` + `application/pdf` becomes `document.pdf`; a real
 * `AQUA-1.pdf` is returned unchanged.
 */
export function normalizeFileName(name: string, mime: string | undefined): string {
  if (isSupportedFileType(name)) return name;
  const ext = extensionForMime(mime);
  return ext ? `document.${ext}` : name;
}

/** Best-effort MIME detection from the first bytes of a file. */
export function mimeFromHeader(header: Uint8Array): string | undefined {
  const ascii = (start: number, end: number) =>
    String.fromCharCode(...header.slice(start, end));

  if (header.length >= 5 && ascii(0, 5) === '%PDF-') return 'application/pdf';
  if (
    header.length >= 4 &&
    header[0] === 0x89 && header[1] === 0x50 && header[2] === 0x4e && header[3] === 0x47
  ) {
    return 'image/png';
  }
  if (header.length >= 3 && header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff) {
    return 'image/jpeg';
  }
  if (header.length >= 4 && ascii(0, 4) === 'GIF8') return 'image/gif';
  if (
    header.length >= 4 &&
    header[0] === 0x50 && header[1] === 0x4b &&
    (header[2] === 0x03 || header[2] === 0x05 || header[2] === 0x07)
  ) {
    return 'application/zip';
  }
  if (header.length >= 8 && ascii(4, 8) === 'ftyp') return 'video/mp4';
  return undefined;
}
