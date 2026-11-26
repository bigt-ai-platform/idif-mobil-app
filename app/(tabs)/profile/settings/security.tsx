import React from 'react';
import { ScrollView, StatusBar } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Header } from '../../../../components/ui/Header';
import {
  SettingsGroup,
  SettingsRow,
  SwitchRow,
  AutoLockPicker,
} from '../../../../components/features/settings';
import { useSettingsStore } from '../../../../store/settingsStore';
import { useT } from '@/hooks/useT';
import { Fingerprint, KeyRound, ShieldCheck } from 'lucide-react-native';

const TAB_BAR_HEIGHT = 80;

export default function SecuritySettingsScreen() {
  const { t } = useT();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    smartIdEnabled,
    setSmartIdEnabled,
    autoLockMinutes,
    setAutoLockMinutes,
  } = useSettingsStore();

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
            subtitle={t('settings.smartIdDesc', 'Use the device PIN, face or fingerprint to unlock the wallet')}
            value={smartIdEnabled}
            onValueChange={setSmartIdEnabled}
          />

          <AutoLockPicker
            value={autoLockMinutes}
            onChange={setAutoLockMinutes}
          />
        </SettingsGroup>

        {/* Wallet keys */}
        <SettingsGroup title={t('settings.walletSection', 'Wallet & Keys')}>
          <SettingsRow
            icon={KeyRound}
            label={t('settings.manageWalletKeys', 'Manage wallet keys')}
            subtitle={t('settings.manageWalletKeysDesc', 'Create, import, export or load a full wallet file')}
            onPress={() => router.push('/wallet-keys' as never)}
          />
          <SettingsRow
            icon={ShieldCheck}
            label={t('settings.walletSecurity', 'Wallet security')}
            subtitle={t('settings.walletSecurityDesc', 'Keys are stored on this device and unlocked by the OS credential')}
            showChevron={false}
          />
        </SettingsGroup>

      </ScrollView>
    </SafeAreaView>
  );
}
