/**
 * app/account/delete.tsx
 * Account deletion flow with explainer, pre-checks, typed confirmation, and progress steps.
 */

import React, { useState, useEffect } from 'react';
import { Alert, Text, View, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Header } from '@/components/ui/Header';
import { Button } from '@/components/ui/Button';
import {
  DeleteExplainer,
  DeletePrechecks,
  TypedConfirmField,
  DeleteProgress,
  DeletedScreen,
  type DeleteStep,
} from '@/components/features/account';
import { useSafeBack } from '@/hooks/useSafeBack';
import { useT } from '@/hooks/useT';
import accountService, { type DeletePrecheck } from '@/services/accountService';
import { useAuthStore } from '@/store/authStore';
import { useWalletStore } from '@/store/walletStore';
import { useLedgerStore } from '@/store/ledgerStore';
import { usePublishStore } from '@/store/publishStore';

export default function DeleteAccountScreen() {
  const { t } = useT();
  const onBack = useSafeBack('/(tabs)/profile/settings');
  const signOut = useAuthStore((s) => s.signOut);

  const [phase, setPhase] = useState<'form' | 'progress' | 'deleted'>('form');
  const [step, setStep] = useState<DeleteStep>('data');
  const [typedText, setTypedText] = useState('');
  const [referenceId, setReferenceId] = useState('');
  const [checks, setChecks] = useState<DeletePrecheck[]>([]);
  const [hasBlockingCheck, setHasBlockingCheck] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    accountService
      .prechecks()
      .then((res: DeletePrecheck[]) => {
        setChecks(res);
        setHasBlockingCheck(res.some((c: DeletePrecheck) => c.blocking && c.hasIssue));
      })
      .catch(() => {
        setChecks([
          { key: 'verification', blocking: true, hasIssue: true, unavailable: true },
        ]);
        setHasBlockingCheck(true);
      });
  }, []);

  const handleDelete = async () => {
    setErrorMessage(null);
    setPhase('progress');
    setStep('data');

    // Step 1: Deleting data
    await new Promise((r) => setTimeout(r, 600));
    setStep('profile');

    // Step 2: Removing profile
    await new Promise((r) => setTimeout(r, 600));
    setStep('signout');

    try {
      // Step 3: Service delete & sign out
      const result = await accountService.delete();
      if (!result.success) {
        const message = `Some local data could not be removed (${result.failures.join(', ')}). Your signing key is still on this device, so you can retry.`;
        setErrorMessage(message);
        setPhase('form');
        Alert.alert('Account deletion incomplete', message);
        return;
      }
      // Drop in-memory projections/drafts so deleted data does not survive in
      // the running process after the storage wipe.
      useLedgerStore.getState().replace([]);
      usePublishStore.getState().resetDraft();
      signOut();
      await useWalletStore.getState().hydrate();
      setReferenceId(result.referenceId);
      setPhase('deleted');
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Account deletion failed. Please try again.',
      );
      setPhase('form');
    }
  };

  if (phase === 'deleted') {
    return (
      <SafeAreaView className="flex-1 bg-stone-950" edges={['top', 'bottom']}>
        <DeletedScreen referenceId={referenceId} />
      </SafeAreaView>
    );
  }

  if (phase === 'progress') {
    return (
      <SafeAreaView className="flex-1 bg-stone-950" edges={['top', 'bottom']}>
        <DeleteProgress currentStep={step} />
      </SafeAreaView>
    );
  }

  const isDeleteReady = typedText.trim().toUpperCase() === 'DELETE' && !hasBlockingCheck;

  return (
    <SafeAreaView className="flex-1 bg-stone-950" edges={['top']}>
      <Header
        title={t('account.deleteTitle', 'Delete account')}
        onBack={onBack}
      />
      <ScrollView
        className="flex-1 px-4"
        contentContainerStyle={{ paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        <DeleteExplainer />
        <DeletePrechecks checks={checks} />
        {errorMessage ? (
          <View className="mb-3 p-3 rounded-xl border border-red-800/60 bg-red-950/30">
            <Text className="text-xs text-red-400">{errorMessage}</Text>
          </View>
        ) : null}
        <TypedConfirmField value={typedText} onChange={setTypedText} />

        <Button
          label={t('account.deleteButton', 'Delete my account')}
          onPress={handleDelete}
          variant="danger"
          disabled={!isDeleteReady}
          testID="delete-account-btn"
          className="mt-4 w-full"
        />
      </ScrollView>
    </SafeAreaView>
  );
}
