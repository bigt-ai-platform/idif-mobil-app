import React, { useState } from 'react';
import { View, ScrollView, StatusBar, Alert } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import { Header } from '../../../../components/ui/Header';
import {
  SettingsGroup,
  SettingsRow,
  SwitchRow,
  PinChangeSheet,
  RecoveryPhraseViewer,
  AutoLockPicker,
} from '../../../../components/features/settings';
import { useSettingsStore } from '../../../../store/settingsStore';
import { useAuthStore } from '../../../../store/authStore';
import { useT } from '@/hooks/useT';
import { Fingerprint, KeyRound, Download, ShieldCheck } from 'lucide-react-native';

const TAB_BAR_HEIGHT = 80;

export default function SecuritySettingsScreen() {
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const {
    smartIdEnabled,
    setSmartIdEnabled,
    autoLockMinutes,
    setAutoLockMinutes,
  } = useSettingsStore();
  const activeDid = useAuthStore((s) => s.activeDid);

  const [pinSheetVisible, setPinSheetVisible] = useState(false);

  const handleExportBackup = async () => {
    const backupData = {
      version: 1,
      exportedAt: new Date().toISOString(),
      activeDid,
      smartIdEnabled,
      note: 'IDIF Encrypted Identity Backup',
    };
    await Clipboard.setStringAsync(JSON.stringify(backupData, null, 2));
    Alert.alert(
      t('settings.backupExportedTitle', 'Backup Exported'),
      t('settings.backupExportedMsg', 'Your identity configuration backup has been copied to clipboard.')
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-[#14110C]">
      <StatusBar barStyle="light-content" />
      <Header title={t('settings.securityTitle', 'Security & Keys')} showBack />

      <ScrollView
        className="flex-1 px-4 py-2"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 24 }}
      >
        {/* Authentication & Locking */}
        <SettingsGroup title={t('settings.authSection', 'Authentication')}>
          <SwitchRow
            icon={Fingerprint}
            label={t('settings.smartId', 'Device unlock / Biometrics')}
            subtitle={t('settings.smartIdDesc', 'Use Face ID or fingerprint to unlock wallet and sign transactions')}
            value={smartIdEnabled}
            onValueChange={setSmartIdEnabled}
          />

          <SettingsRow
            icon={KeyRound}
            label={t('settings.changePin', 'Change Security PIN')}
            onPress={() => setPinSheetVisible(true)}
          />

          <AutoLockPicker
            value={autoLockMinutes}
            onChange={setAutoLockMinutes}
          />
        </SettingsGroup>

        {/* Recovery Phrase */}
        <RecoveryPhraseViewer />

        {/* Data & Backup */}
        <SettingsGroup title={t('settings.backupSection', 'Backup & Export')}>
          <SettingsRow
            icon={Download}
            label={t('settings.exportBackup', 'Export Identity Backup')}
            onPress={handleExportBackup}
          />
        </SettingsGroup>
      </ScrollView>

      <PinChangeSheet
        visible={pinSheetVisible}
        onClose={() => setPinSheetVisible(false)}
      />
    </SafeAreaView>
  );
}
