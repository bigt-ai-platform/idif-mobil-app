import { T } from '@/components/ui/T';
/**
 * Full wallet-file key management.
 *
 * Create a dual-key wallet (PQ + EC), import a PQ/EC private key, load or
 * export a wallet file, and lock/unlock with a password or the device
 * credential. The password scrypt-encrypts the wallet file and is required on
 * web; on native it is optional.
 */
import React, { useState } from 'react';
import {
  Alert,
  ActivityIndicator,
  Platform,
  ScrollView,
  StatusBar,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as DocumentPicker from 'expo-document-picker';
import {
  KeyRound,
  Lock,
  ShieldCheck,
  Unlock,
} from 'lucide-react-native';

import { Header } from '@/components/ui/Header';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { CopyRow } from '@/components/ui/CopyRow';
import { Icon } from '@/components/ui/Icon';
import { useToast } from '@/hooks/useToast';
import { useWalletStore } from '@/store/walletStore';
import {
  isPasswordProtectedWallet,
  readWalletFile,
  saveWalletFileToDevice,
} from '@/services/walletFileService';
import { allKeys, needsEthereumKey, needsPostQuantumKey } from '@/lib/wallet/keys';
import { ethereumAddressFromPrivateKey } from '@/lib/wallet/ethereum';

type ImportKind = 'PQ' | 'EC';

export default function WalletKeysScreen(): React.JSX.Element {
  const toast = useToast();
  const {
    hydrated,
    hasWallet,
    address,
    keyCount,
    passwordProtected,
    isUnlocked,
    wallet,
    busy,
    unlock,
    lock,
    createNew,
    importKey,
    loadFromContent,
    exportContent,
    setPassword,
    addMissingKey,
    remove,
    clearError,
  } = useWalletStore();

  const [importKind, setImportKind] = useState<ImportKind | null>(null);
  const [keyInput, setKeyInput] = useState('');
  const [password, setCreatePassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [unlockPassword, setUnlockPassword] = useState('');
  const [loadPassword, setLoadPassword] = useState('');
  const [pendingLoad, setPendingLoad] = useState<string | null>(null);
  const [showSetPassword, setShowSetPassword] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const web = Platform.OS === 'web';

  const keys = wallet ? allKeys(wallet) : [];

  function reportError(message?: string | null) {
    if (message) Alert.alert('Wallet', message);
  }

  async function handleCreate() {
    if (!password && web) {
      Alert.alert('Wallet', 'A wallet password is required on web.');
      return;
    }
    if (password) {
      if (password.length < 6) {
        Alert.alert('Wallet', 'Use a wallet password with at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        Alert.alert('Wallet', 'The wallet passwords do not match.');
        return;
      }
    }
    await createNew(password || undefined);
    if (useWalletStore.getState().error) {
      reportError(useWalletStore.getState().error);
    } else {
      toast.show(
        password ? 'Password-protected wallet created.' : 'Wallet created on this device.',
        'success',
      );
      setCreatePassword('');
      setConfirmPassword('');
    }
  }

  async function handleUnlock() {
    const ok = await unlock(
      'Unlock your IDIF wallet',
      passwordProtected ? unlockPassword : undefined,
    );
    if (!ok) reportError(useWalletStore.getState().error);
    else setUnlockPassword('');
  }

  async function handleSubmitImport() {
    if (!importKind) return;
    if (!keyInput.trim()) {
      Alert.alert('Wallet', 'Enter a private key first.');
      return;
    }
    await importKey(importKind, keyInput);
    if (useWalletStore.getState().error) {
      reportError(useWalletStore.getState().error);
    } else {
      toast.show(`${importKind} key imported.`, 'success');
      setImportKind(null);
      setKeyInput('');
    }
  }

  async function handleLoadFile() {
    clearError();
    try {
      if (hasWallet) {
        const proceed = await new Promise<boolean>((resolve) => {
          Alert.alert(
            'Replace the wallet on this device?',
            'Loading a wallet file replaces the current wallet. Export a backup first if you need it.',
            [
              { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
              { text: 'Replace', style: 'destructive', onPress: () => resolve(true) },
            ],
          );
        });
        if (!proceed) return;
      }
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/json',
        copyToCacheDirectory: true,
      });
      if (result.canceled) return;
      const content = await readWalletFile(result.assets[0].uri);
      if (isPasswordProtectedWallet(content) || web) {
        setPendingLoad(content);
        setLoadPassword('');
        return;
      }
      await loadFromContent(content);
      if (useWalletStore.getState().error) {
        reportError(useWalletStore.getState().error);
      } else {
        toast.show('Wallet file loaded.', 'success');
      }
    } catch (e) {
      reportError(e instanceof Error ? e.message : 'Could not read that file.');
    }
  }

  async function handleLoadWithPassword() {
    if (!pendingLoad) return;
    await loadFromContent(pendingLoad, loadPassword);
    if (useWalletStore.getState().error) {
      reportError(useWalletStore.getState().error);
    } else {
      toast.show('Wallet file loaded.', 'success');
      setPendingLoad(null);
      setLoadPassword('');
    }
  }

  async function handleSetPassword() {
    if (newPassword.length < 6) {
      Alert.alert('Wallet', 'Use a wallet password with at least 6 characters.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      Alert.alert('Wallet', 'The wallet passwords do not match.');
      return;
    }
    await setPassword(newPassword);
    if (useWalletStore.getState().error) {
      reportError(useWalletStore.getState().error);
    } else {
      toast.show('Wallet password set.', 'success');
      setShowSetPassword(false);
      setNewPassword('');
      setConfirmNewPassword('');
    }
  }

  async function handleExport() {
    try {
      const content = await exportContent();
      const short = (address ?? 'wallet').slice(0, 8);
      const fileName = `idif-wallet_${short}_${Date.now()}.json`;
      const saved = await saveWalletFileToDevice(content, fileName);
      toast.show(`Wallet file saved: ${saved}`, 'success');
    } catch (e) {
      reportError(e instanceof Error ? e.message : 'Could not export the wallet.');
    }
  }

  async function handleAddKey(role: 'ethereum' | 'bigtangle') {
    try {
      await addMissingKey(role);
      toast.show(role === 'ethereum' ? 'Ethereum key added.' : 'PQ key added.', 'success');
    } catch (e) {
      reportError(e instanceof Error ? e.message : 'Could not add the key.');
    }
  }

  function handleRemove() {
    Alert.alert(
      'Remove wallet from this device?',
      'The wallet file will be deleted. Export a backup first if you need these keys.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => {
            void remove();
            toast.show('Wallet removed.', 'info');
          },
        },
      ],
    );
  }

  if (!hydrated) {
    return (
      <SafeAreaView className="flex-1 bg-[#14110C]">
        <StatusBar barStyle="light-content" />
        <Header title="Wallet Keys" showBack />
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#E0A01B" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-[#14110C]">
      <StatusBar barStyle="light-content" />
      <Header title="Wallet Keys" showBack />

      <ScrollView
        className="flex-1 px-4 pt-2"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 48, gap: 16 }}
      >
        {!hasWallet ? (
          <Card className="p-5 gap-3">
            <View className="flex-row items-center gap-2">
              <Icon icon={ShieldCheck} size={20} color="#E0A01B" />
              <Text className="text-text text-base font-semibold"><T k="auto.06cc94f2fe">{"No wallet yet"}</T></Text>
            </View>
            <Text className="text-muted text-sm leading-5"><T k="auto.0fb68c267c">{"Create a full wallet file with a post-quantum BIGT-AI key and an Ethereum key. The password protects the exported file and the stored wallet; on mobile it is optional and the device credential can also unlock an unprotected wallet."}</T></Text>
            <View className="gap-2">
              <Text className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                Wallet password {web ? '(required on web)' : '(optional)'}
              </Text>
              <TextInput
                value={password}
                onChangeText={setCreatePassword}
                placeholder={web ? 'At least 6 characters' : 'Optional, at least 6 characters'}
                placeholderTextColor="#7A7265"
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                className="bg-[#1D1A16] border border-[#35302A] rounded-xl px-3 py-3 text-white text-sm"
              />
              <TextInput
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                placeholder="Confirm wallet password"
                placeholderTextColor="#7A7265"
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                className="bg-[#1D1A16] border border-[#35302A] rounded-xl px-3 py-3 text-white text-sm"
              />
            </View>
            <Button label="Create wallet" onPress={() => void handleCreate()} loading={busy} fullWidth />
          </Card>
        ) : (
          <Card className="p-5 gap-2">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-2">
                <Icon
                  icon={isUnlocked ? Unlock : Lock}
                  size={18}
                  color={isUnlocked ? '#3DBE7A' : '#E0A01B'}
                />
                <Text className="text-text text-sm font-semibold">
                  {isUnlocked ? 'Wallet unlocked' : 'Wallet locked'}
                </Text>
              </View>
              <View
                className={`px-2 py-0.5 rounded-full ${
                  isUnlocked ? 'bg-emerald-500/15' : 'bg-amber-500/15'
                }`}
              >
                <Text
                  className={`text-[10px] font-semibold ${
                    isUnlocked ? 'text-emerald-400' : 'text-amber-400'
                  }`}
                >
                  {keyCount} {keyCount === 1 ? 'KEY' : 'KEYS'}
                </Text>
              </View>
            </View>

            <CopyRow label="Address" value={address ?? ''} />

            {!isUnlocked ? (
              <>
                {passwordProtected ? (
                  <>
                    <Text className="text-muted text-xs leading-4"><T k="auto.cac4bc1c4f">{"This wallet is password-protected. Enter its password to load the keys."}</T></Text>
                    <TextInput
                      value={unlockPassword}
                      onChangeText={setUnlockPassword}
                      placeholder="Wallet password"
                      placeholderTextColor="#7A7265"
                      secureTextEntry
                      autoCapitalize="none"
                      autoCorrect={false}
                      className="bg-[#1D1A16] border border-[#35302A] rounded-xl px-3 py-3 text-white text-sm"
                    />
                    <Button
                      label="Unlock with password"
                      onPress={() => void handleUnlock()}
                      loading={busy}
                      fullWidth
                    />
                  </>
                ) : (
                  <>
                    <Text className="text-muted text-xs leading-4"><T k="auto.642859e9b1">{"Unlock with the device credential to load the keys. Nothing can be signed while the wallet is locked."}</T></Text>
                    <Button
                      label="Unlock with device"
                      onPress={() => void handleUnlock()}
                      loading={busy}
                      fullWidth
                    />
                  </>
                )}
              </>
            ) : (
              <View className="gap-1 pt-1">
                {keys.map((k) => (
                  <View key={k.privateKey} className="pt-2">
                    <Text className="text-[10px] uppercase tracking-wider text-muted font-semibold">
                      {k.role === 'ethereum' || k.keyType === 'EC'
                        ? 'Ethereum (EC)'
                        : 'BIGT-AI (PQ)'}
                    </Text>
                    <CopyRow
                      label="Address"
                      value={
                        k.role === 'ethereum' || k.keyType === 'EC'
                          ? ethereumAddressFromPrivateKey(k.privateKey)
                          : k.address
                      }
                    />
                  </View>
                ))}
              </View>
            )}
          </Card>
        )}

        {hasWallet && isUnlocked ? (
          <View className="gap-2">
            <Button label="Export wallet file" onPress={() => void handleExport()} variant="secondary" fullWidth />
            {!passwordProtected ? (
              <Button
                label="Set wallet password"
                onPress={() => setShowSetPassword(true)}
                variant="secondary"
                fullWidth
              />
            ) : null}
            {wallet && needsEthereumKey(wallet) ? (
              <Button
                label="Add Ethereum key"
                onPress={() => void handleAddKey('ethereum')}
                variant="secondary"
                fullWidth
              />
            ) : null}
            {wallet && needsPostQuantumKey(wallet) ? (
              <Button
                label="Add PQ key"
                onPress={() => void handleAddKey('bigtangle')}
                variant="secondary"
                fullWidth
              />
            ) : null}
            <Button label="Lock wallet" onPress={lock} variant="outline" fullWidth />
          </View>
        ) : null}

        {hasWallet ? (
          <Button label="Remove wallet" onPress={handleRemove} variant="outline" fullWidth />
        ) : null}

        {showSetPassword && isUnlocked ? (
          <Card className="p-5 gap-3">
            <Text className="text-text text-sm font-semibold"><T k="auto.f3cb7c3cf8">{"Set a wallet password"}</T></Text>
            <Text className="text-muted text-xs leading-4"><T k="auto.9494efdb78">{"The password scrypt-encrypts the wallet file and is required to unlock it from now on."}</T></Text>
            <TextInput
              value={newPassword}
              onChangeText={setNewPassword}
              placeholder="At least 6 characters"
              placeholderTextColor="#7A7265"
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              className="bg-[#1D1A16] border border-[#35302A] rounded-xl px-3 py-3 text-white text-sm"
            />
            <TextInput
              value={confirmNewPassword}
              onChangeText={setConfirmNewPassword}
              placeholder="Confirm wallet password"
              placeholderTextColor="#7A7265"
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              className="bg-[#1D1A16] border border-[#35302A] rounded-xl px-3 py-3 text-white text-sm"
            />
            <View className="flex-row gap-2">
              <View className="flex-1">
                <Button label="Save password" onPress={() => void handleSetPassword()} loading={busy} fullWidth />
              </View>
              <View className="flex-1">
                <Button
                  label="Cancel"
                  variant="ghost"
                  onPress={() => {
                    setShowSetPassword(false);
                    setNewPassword('');
                    setConfirmNewPassword('');
                    clearError();
                  }}
                  fullWidth
                />
              </View>
            </View>
          </Card>
        ) : null}

        {pendingLoad ? (
          <Card className="p-5 gap-3">
            <Text className="text-text text-sm font-semibold"><T k="auto.810cdaf9dc">{"Load password-protected wallet"}</T></Text>
            <Text className="text-muted text-xs leading-4"><T k="auto.3aab59cddf">{"Enter the password for this wallet file. On web a password is also required for unencrypted files so the stored copy is protected."}</T></Text>
            <TextInput
              value={loadPassword}
              onChangeText={setLoadPassword}
              placeholder="Wallet file password"
              placeholderTextColor="#7A7265"
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              className="bg-[#1D1A16] border border-[#35302A] rounded-xl px-3 py-3 text-white text-sm"
            />
            <View className="flex-row gap-2">
              <View className="flex-1">
                <Button
                  label="Load wallet"
                  onPress={() => void handleLoadWithPassword()}
                  loading={busy}
                  fullWidth
                />
              </View>
              <View className="flex-1">
                <Button
                  label="Cancel"
                  variant="ghost"
                  onPress={() => {
                    setPendingLoad(null);
                    setLoadPassword('');
                    clearError();
                  }}
                  fullWidth
                />
              </View>
            </View>
          </Card>
        ) : null}

        {importKind ? (
          <Card className="p-5 gap-3">
            <Text className="text-text text-sm font-semibold">
              Import {importKind === 'EC' ? 'Ethereum (EC)' : 'BIGT-AI (PQ)'} private key
            </Text>
            <TextInput
              value={keyInput}
              onChangeText={setKeyInput}
              placeholder="64-character hex private key"
              placeholderTextColor="#7A7265"
              autoCapitalize="none"
              autoCorrect={false}
              secureTextEntry
              multiline
              className="bg-[#1D1A16] border border-[#35302A] rounded-xl px-3 py-3 text-white font-mono text-xs min-h-[72px]"
            />
            <View className="flex-row gap-2">
              <View className="flex-1">
                <Button label="Import" onPress={() => void handleSubmitImport()} loading={busy} fullWidth />
              </View>
              <View className="flex-1">
                <Button
                  label="Cancel"
                  variant="ghost"
                  onPress={() => {
                    setImportKind(null);
                    setKeyInput('');
                    clearError();
                  }}
                  fullWidth
                />
              </View>
            </View>
          </Card>
        ) : !hasWallet || isUnlocked ? (
          <View className="gap-2">
            <Button
              label="Import PQ private key"
              onPress={() => setImportKind('PQ')}
              variant="secondary"
              fullWidth
            />
            <Button
              label="Import Ethereum private key"
              onPress={() => setImportKind('EC')}
              variant="secondary"
              fullWidth
            />
            <Button
              label="Load wallet file"
              onPress={() => void handleLoadFile()}
              variant="secondary"
              fullWidth
            />
          </View>
        ) : null}

        <View className="flex-row items-start gap-2 px-1">
          <Icon icon={KeyRound} size={14} color="#7A7265" />
          <Text className="flex-1 text-[11px] leading-4 text-stone-500"><T k="auto.0f8da4b9b9">{"Wallet files are stored on this device and unlocked with your PIN, fingerprint or face."}</T></Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
