import {
  APP_PACKAGE,
  isUpdateAvailable,
  manifestName,
  manifestUrl,
  parseManifest,
} from '@/lib/ota';

const base = {
  versionName: '1.2.0',
  versionCode: 1002000,
  url: 'https://s3.bigt.ai/apps/idif/apk/idif-production-release-1.2.0.apk',
  sha256: 'A'.repeat(64),
  md5: 'B'.repeat(32),
  package: 'com.idif.app',
};

describe('OTA manifest', () => {
  it('names the manifest per channel', () => {
    expect(manifestName('production')).toBe('idif-production-release-latest.json');
    expect(manifestUrl('preview', 'https://s3.bigt.ai/apps/idif/apk/')).toBe(
      'https://s3.bigt.ai/apps/idif/apk/idif-preview-release-latest.json',
    );
  });

  it('parses a valid manifest and normalises hashes', () => {
    expect(parseManifest(base)).toMatchObject({
      versionCode: 1002000,
      versionName: '1.2.0',
      sha256: 'a'.repeat(64),
      md5: 'b'.repeat(32),
      package: APP_PACKAGE,
    });
  });

  it('rejects malformed manifests', () => {
    expect(parseManifest(null)).toBeNull();
    expect(parseManifest({ ...base, versionCode: 0 })).toBeNull();
    expect(parseManifest({ ...base, url: 'file:///data/app.apk' })).toBeNull();
    expect(parseManifest({ ...base, url: '' })).toBeNull();
  });

  it('offers only strictly newer builds for the same package', () => {
    const manifest = parseManifest(base)!;
    expect(isUpdateAvailable(manifest, 1001999)).toBe(true);
    expect(isUpdateAvailable(manifest, 1002000)).toBe(false);
    expect(isUpdateAvailable(manifest, 1002001)).toBe(false);
    expect(isUpdateAvailable({ ...manifest, package: 'com.other.app' }, 1)).toBe(false);
  });
});
