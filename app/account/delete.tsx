/**
 * app/account/delete.tsx
 * Account deletion flow with explainer, pre-checks, typed confirmation, and progress steps.
 */

import React, { useState, useEffect } from 'react';
import { View, ScrollView } from 'react-native';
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

  useEffect(() => {
    accountService.prechecks().then((res: DeletePrecheck[]) => {
      setChecks(res);
      setHasBlockingCheck(res.some((c: DeletePrecheck) => c.blocking && c.hasIssue));
    });
  }, []);

  const handleDelete = async () => {
    setPhase('progress');
    setStep('data');

    // Step 1: Deleting data
    await new Promise((r) => setTimeout(r, 600));
    setStep('profile');

    // Step 2: Removing profile
    await new Promise((r) => setTimeout(r, 600));
    setStep('signout');

    // Step 3: Service delete & sign out
    const result = await accountService.delete();
    signOut();
    setReferenceId(result.referenceId);
    setPhase('deleted');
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
