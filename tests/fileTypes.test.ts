import {
  extensionForMime,
  isSupportedFileType,
  isSupportedMimeType,
  mimeForName,
  mimeFromHeader,
  normalizeFileName,
} from '@/utils/fileTypes';
import { validateDraftFile } from '@/services/publishService';

describe('file type helpers', () => {
  it('recognises supported names and MIME types', () => {
    expect(isSupportedFileType('AQUA-1.pdf')).toBe(true);
    expect(isSupportedFileType('proof.PDF')).toBe(true);
    expect(isSupportedFileType('msf:1000017921')).toBe(false);
    expect(isSupportedMimeType('application/pdf')).toBe(true);
    expect(isSupportedMimeType('application/octet-stream')).toBe(false);
    expect(extensionForMime('application/pdf')).toBe('pdf');
    expect(mimeForName('AQUA-1.pdf')).toBe('application/pdf');
  });

  it('turns an Android document id into a usable file name', () => {
    expect(normalizeFileName('msf:1000017921', 'application/pdf')).toBe('document.pdf');
    expect(normalizeFileName('AQUA-1.pdf', 'application/pdf')).toBe('AQUA-1.pdf');
  });

  it('detects common formats from their magic bytes', () => {
    expect(mimeFromHeader(new TextEncoder().encode('%PDF-1.7'))).toBe('application/pdf');
    expect(mimeFromHeader(Uint8Array.from([0x89, 0x50, 0x4e, 0x47]))).toBe('image/png');
    expect(mimeFromHeader(Uint8Array.from([0xff, 0xd8, 0xff]))).toBe('image/jpeg');
  });

  it('accepts an extensionless pick when the MIME type is supported', () => {
    expect(
      validateDraftFile({ name: 'msf:1000017921', sizeBytes: 1024, mimeType: 'application/pdf' }),
    ).toBeNull();
    expect(
      validateDraftFile({ name: 'msf:1000017921', sizeBytes: 1024, mimeType: 'application/octet-stream' }),
    ).toBe('Unsupported file format.');
  });
});
