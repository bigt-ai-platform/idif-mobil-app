# Android release, signing and in-app upgrades

## Keys

One production signing key, kept **outside the repo**:

```
~/keys/app/idif-release.keystore     # RSA 2048, alias "idif", 10 000 days
~/keys/app/passwords.env             # IDIF_STORE_PASS / IDIF_KEY_PASS / IDIF_KEY_ALIAS
```

`keystore.properties` (gitignored) points at it:

```properties
storeFile=/home/<you>/keys/app/idif-release.keystore
storePassword=…
keyAlias=idif
keyPassword=…
```

`signing.sha256` **is committed** and pins the single allowed certificate:

```
c99068ad61b13d96fc0445b235004b0a4c2b8654a79f2cd6fc61072618345469
```

Never generate a second production key. A different certificate makes Android
reject the next upgrade with `INSTALL_FAILED_UPDATE_INCOMPATIBLE`, which needs a
data-wiping uninstall. Back the keystore up; `out/` is disposable.

```sh
node scripts/signing.mjs keystore              # keystore matches signing.sha256
node scripts/signing.mjs artifact out/app.apk  # built APK matches
```

The check runs inside `deploy.apk.sh` before any upload.

## Build and publish

```sh
export EXPO_PUBLIC_BACKEND_MODE=live
export EXPO_PUBLIC_AUTH_URL=https://auth.<host>
export EXPO_PUBLIC_GATEWAY_URL=https://gateway.<host>
export EXPO_PUBLIC_INDEXER_URL=https://indexer.<host>
export EXPO_PUBLIC_FEED_URL=https://feed.<host>
export EXPO_PUBLIC_IDIF_URL=https://idif.<host>
export EXPO_PUBLIC_KYC_URL=https://kyc.<host>

./deploy.apk.sh --no-upload        # build + sign + verify + manifest in ./out
./deploy.apk.sh                    # + upload to s3://apps/idif/apk
```

Options: `--env=preview|production`, `--aab`, `--arch=arm64-v8a`, `--skip-build`,
`--no-latest`, `--no-prune`, `--no-upload`, `--region=asia`.

- Version: highest `vX.Y.Z` git tag, else `package.json` (currently 1.0.4 /
  versionCode 1000004); override with
  `APP_VERSION` / `APP_VERSION_CODE`. `app.config.js` injects both into the
  Android manifest. The default code is semver → `major*1e6+minor*1e3+patch`.
- Output: `out/idif-<env>-release-<version>[-<abi>].apk`, a `-latest` alias,
  and `idif-<env>-release-latest.json` (the OTA manifest).
- S3 credentials are resolved in this order (values are never printed):
  1. `S3_ACCESS_KEY` / `S3_SECRET_KEY` in the environment
  2. `deploy/env/.env.<region>` in this repo
  3. `../dai/deploy/env/.env.<region>` (shared app S3 user)
  4. `../pm/minio/.env.<region>` or `../pm/minio/.env` (MinIO root fallback)
  `--dry-run` shows which source was found without uploading.
  `--no-upload` keeps everything local.
- Publish gates (same as the wallet train):
  - keystore and built artifact must match `signing.sha256`;
  - the APK must declare `com.idif.app` (`scripts/appid.mjs`);
  - the live manifest's `versionCode` must be strictly lower than the new one;
  - after upload the object is re-downloaded and its sha256, signer and package
    are checked again before pruning.
- Release builds in mock mode are refused; set `ALLOW_MOCK_RELEASE=1` only for
  demo builds. `npm run check:release` evaluates `EXPO_PUBLIC_BACKEND_MODE`
  and fails unless it is `live` (or `backend`/`real`), so run it with the same
  environment as the build:
  ```sh
  EXPO_PUBLIC_BACKEND_MODE=live npm run check:release
  ```
  An EAS build with `EAS_BUILD_PROFILE=production` also fails in
  `app.config.js` when the mode is not live.
- The release APK embeds the JS bundle — no Metro server is needed.

## In-app upgrade

`lib/ota.ts` + `services/updaterService.ts` implement the wallet/dai contract:

1. Fetch `https://s3.bigt.ai/apps/idif/apk/idif-<channel>-release-latest.json`
   (override with `EXPO_PUBLIC_OTA_BASE`; channel comes from
   `EXPO_PUBLIC_APP_ENV`, baked by `deploy.apk.sh`).
2. Ignore manifests for another package; compare `versionCode` with
   `expo-application`'s installed build.
3. Download the APK to the cache, verify its MD5 from the manifest, then hand a
   `content://` URI to the Android package installer
   (`android.intent.action.VIEW` + `application/vnd.android.package-archive`).
4. Android verifies the APK signature itself — a build signed with the wrong key
   cannot be installed over the existing app.

UI: **Profile → Settings → App updates** shows the installed version and a
manual “Check for updates”. Release builds also check silently five seconds
after the first authenticated paint and prompt only when a newer version exists.
The permission `android.permission.REQUEST_INSTALL_PACKAGES` is declared;
Android 8+ also requires the user to allow “Install unknown apps” for IDIF.

Dev builds never auto-prompt (`__DEV__`); force it with
`EXPO_PUBLIC_UPDATE_CHECK=1`.

## Docs download

`../dai/apps/web/src/app/docs` renders an “IDIF app” download card pointing at
`https://s3.bigt.ai/apps/idif/apk/idif-production-release-latest.apk`
(`WEB_IDIF_APK_URL` overrides it). That URL is the no-suffix `-latest` alias
written by this script, so every channel deploy updates the docs link in place.
The page is served at `https://eu.bigt.ai/docs` after the dai web front is
deployed.

## Demo guide PDF

`IDIF_DEMO.md` is the source; regenerate the phone-sized PDF with the dai
renderer:

```sh
cd ../dai
npx tsx scripts/docs-pdf.mts --md ../idif-mobile-app/IDIF_DEMO.md \
  --out /tmp/idif.pdf --lang en --mobile
cp /tmp/idif.pdf ../idif-mobile-app/out/idif-demo-guide.pdf
```

`./deploy.sh` publishes that PDF to
`https://s3.bigt.ai/apps/idif/docs/demo/idif.pdf` (Cache-Control: no-cache) and
then runs `./deploy.apk.sh`. Useful flags:

```sh
./deploy.sh --pdf-only          # upload the guide only
./deploy.sh --apk-only          # APK only (delegates to deploy.apk.sh)
./deploy.sh --demo              # mock/demo APK (ALLOW_MOCK_RELEASE=1)
./deploy.sh --dry-run           # show both targets without uploading
```

By default the APK is a **live** release: the wrapper loads the public
`NEXT_PUBLIC_*` endpoints from `../dai/deploy/env/.env.<region>` and exports
them as `EXPO_PUBLIC_*`, then sets `EXPO_PUBLIC_BACKEND_MODE=live`. Use
`--demo` for the seeded mock ledger.

## Version policy

- Bump `package.json` version or tag `vX.Y.Z` before a release.
- `versionCode` must strictly increase; `APP_VERSION_CODE` can override it.
- Keep one generation per channel in `idif/apk` (the script prunes older
  versioned files after a verified upload; `--no-prune` keeps them).
