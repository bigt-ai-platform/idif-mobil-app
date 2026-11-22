/**
 * plugins/withAndroidSecurity.js
 * Expo Config Plugin for Android Security & Predictive Back:
 * - Enables predictive back (enableOnBackInvokedCallback="true")
 * - Disables cloud and device backup (allowBackup="false" + dataExtractionRules)
 * - Forces HTTPS-only traffic (usesCleartextTraffic="false" + networkSecurityConfig)
 */

const { withAndroidManifest, withDangerousMod } = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

function withAndroidSecurity(config) {
  // 1. Modify AndroidManifest.xml
  config = withAndroidManifest(config, (config) => {
    const mainApplication = config.modResults.manifest.application?.[0];
    if (mainApplication) {
      mainApplication.$['android:allowBackup'] = 'false';
      mainApplication.$['android:usesCleartextTraffic'] = 'false';
      mainApplication.$['android:enableOnBackInvokedCallback'] = 'true';
      mainApplication.$['android:dataExtractionRules'] = '@xml/data_extraction_rules';
      mainApplication.$['android:networkSecurityConfig'] = '@xml/network_security_config';
    }
    return config;
  });

  // 2. Add XML resource files
  config = withDangerousMod(config, [
    'android',
    async (config) => {
      const resXmlDir = path.join(
        config.modRequest.platformProjectRoot,
        'app',
        'src',
        'main',
        'res',
        'xml'
      );

      if (!fs.existsSync(resXmlDir)) {
        fs.mkdirSync(resXmlDir, { recursive: true });
      }

      // data_extraction_rules.xml
      const dataRulesContent = `<?xml version="1.0" encoding="utf-8"?>
<data-extraction-rules>
    <cloud-backup>
        <exclude domain="root" path="." />
        <exclude domain="file" path="." />
        <exclude domain="database" path="." />
        <exclude domain="sharedpref" path="." />
        <exclude domain="external" path="." />
    </cloud-backup>
    <device-transfer>
        <exclude domain="root" path="." />
        <exclude domain="file" path="." />
        <exclude domain="database" path="." />
        <exclude domain="sharedpref" path="." />
        <exclude domain="external" path="." />
    </device-transfer>
</data-extraction-rules>
`;
      fs.writeFileSync(path.join(resXmlDir, 'data_extraction_rules.xml'), dataRulesContent);

      // network_security_config.xml
      // HTTPS is required for all public traffic, but local development must
      // reach the dai services over plain HTTP (adb reverse / emulator host).
      // Whitelisting the loopback hosts keeps production HTTPS-only while
      // allowing `npx expo run:android` against ./scripts/dev.sh.
      const networkConfigContent = `<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
    <base-config cleartextTrafficPermitted="false">
        <trust-anchors>
            <certificates src="system" />
        </trust-anchors>
    </base-config>
    <domain-config cleartextTrafficPermitted="true">
        <domain includeSubdomains="false">localhost</domain>
        <domain includeSubdomains="false">127.0.0.1</domain>
        <domain includeSubdomains="false">10.0.2.2</domain>
    </domain-config>
</network-security-config>
`;
      fs.writeFileSync(path.join(resXmlDir, 'network_security_config.xml'), networkConfigContent);

      return config;
    },
  ]);

  return config;
}

module.exports = withAndroidSecurity;
