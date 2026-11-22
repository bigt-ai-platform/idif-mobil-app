/**
 * components/features/account/DeleteProgress.tsx
 * Progress screen rendered while deleting account data and signing out.
 */

import React from 'react';
import { View, Text, ActivityIndicator } from 'react-native';
import { Check, Circle } from 'lucide-react-native';
import { useT } from '@/hooks/useT';

export type DeleteStep = 'data' | 'profile' | 'signout' | 'done';

interface DeleteProgressProps {
  currentStep: DeleteStep;
}

export function DeleteProgress({ currentStep }: DeleteProgressProps) {
  const { t } = useT();

  const steps: { id: DeleteStep; label: string }[] = [
    { id: 'data', label: t('account.stepDeletingData', 'Deleting data...') },
    { id: 'profile', label: t('account.stepRemovingProfile', 'Removing profile...') },
    { id: 'signout', label: t('account.stepSigningOut', 'Signing out...') },
  ];

  const getStepState = (stepId: DeleteStep) => {
    const order: DeleteStep[] = ['data', 'profile', 'signout', 'done'];
    const currentIndex = order.indexOf(currentStep);
    const stepIndex = order.indexOf(stepId);
    if (currentIndex > stepIndex) return 'done';
    if (currentIndex === stepIndex) return 'active';
    return 'pending';
  };

  return (
    <View className="flex-1 items-center justify-center px-6">
      <View className="w-16 h-16 rounded-full bg-red-500/10 border border-red-500/20 items-center justify-center mb-6">
        <ActivityIndicator size="small" color="#EF4444" />
      </View>

      <Text className="text-white text-xl font-bold mb-6">
        {t('account.deleting', 'Deleting your account')}
      </Text>

      <View className="w-full max-w-xs gap-3">
        {steps.map((s) => {
          const state = getStepState(s.id);
          return (
            <View
              key={s.id}
              className="flex-row items-center gap-3 p-3 rounded-xl bg-stone-900 border border-stone-800"
            >
              {state === 'done' ? (
                <Check size={18} color="#10B981" />
              ) : state === 'active' ? (
                <ActivityIndicator size="small" color="#FFBB39" />
              ) : (
                <Circle size={18} color="#6B6359" />
              )}
              <Text
                className={`text-sm ${
                  state === 'active'
                    ? 'text-white font-medium'
                    : state === 'done'
                    ? 'text-stone-400'
                    : 'text-stone-600'
                }`}
              >
                {s.label}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}
