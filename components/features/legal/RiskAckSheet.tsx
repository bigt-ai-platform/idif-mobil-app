/**
 * components/features/legal/RiskAckSheet.tsx
 * One-time acknowledgement sheet shown before the user's first pledge,
 * license grant, or campaign creation.
 * Explains non-custodial nature, no legal registration, token volatility, and chain immutability.
 */

import React, { forwardRef, useCallback } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import {
  BottomSheetModal,
  BottomSheetView,
  BottomSheetBackdrop,
} from '@gorhom/bottom-sheet';
import type { BottomSheetBackdropProps } from '@gorhom/bottom-sheet';
import { AlertTriangle } from 'lucide-react-native';
import { Colors } from '@/constants/theme';
import { Button } from '@/components/ui/Button';
import { useT } from '@/hooks/useT';
import { useSettingsStore } from '@/store/settingsStore';

interface RiskAckSheetProps {
  onAcknowledged?: () => void;
  onCancel?: () => void;
}

export const RiskAckSheet = forwardRef<BottomSheetModal, RiskAckSheetProps>(
  function RiskAckSheet({ onAcknowledged, onCancel }, ref) {
    const { t } = useT();
    const router = useRouter();
    const setRiskAcknowledged = useSettingsStore((s) => s.setRiskAcknowledged);

    const renderBackdrop = useCallback(
      (props: BottomSheetBackdropProps) => (
        <BottomSheetBackdrop
          {...props}
          disappearsOnIndex={-1}
          appearsOnIndex={0}
          opacity={0.7}
        />
      ),
      []
    );

    const handleConfirm = () => {
      setRiskAcknowledged(true);
      if (ref && 'current' in ref && ref.current) {
        ref.current.dismiss();
      }
      onAcknowledged?.();
    };

    const handleReadFull = () => {
      if (ref && 'current' in ref && ref.current) {
        ref.current.dismiss();
      }
      router.push('/legal/risk' as any);
    };

    return (
      <BottomSheetModal
        ref={ref}
        snapPoints={['55%']}
        backgroundStyle={{ backgroundColor: Colors.surface }}
        handleIndicatorStyle={{ backgroundColor: Colors.border }}
        backdropComponent={renderBackdrop}
        onDismiss={onCancel}
      >
        <BottomSheetView className="px-6 pt-3 pb-8">
          <View className="flex-row items-center gap-3 mb-4">
            <View className="w-10 h-10 rounded-full bg-amber-500/10 border border-amber-500/20 items-center justify-center">
              <AlertTriangle size={20} color="#FFBB39" />
            </View>
            <Text className="text-white text-lg font-bold flex-1">
              {t('risk.ackTitle', 'Before you continue')}
            </Text>
          </View>

          <Text className="text-stone-300 text-sm leading-6 mb-6">
            {t(
              'risk.ackBody',
              'IDIF records existence and date of work — it is not a legal registration. Tokens and equity can lose value. Payments go directly between users; IDIF never holds funds and can’t issue refunds. Blockchain records cannot be deleted.'
            )}
          </Text>

          <Button
            label={t('risk.ackAction', 'I understand, continue')}
            onPress={handleConfirm}
            className="w-full mb-3"
          />

          <TouchableOpacity
            onPress={handleReadFull}
            className="py-2 items-center"
            accessibilityRole="button"
          >
            <Text className="text-amber-500 text-sm font-semibold underline">
              {t('risk.ackDetails', 'Read full risk disclosure')}
            </Text>
          </TouchableOpacity>
        </BottomSheetView>
      </BottomSheetModal>
    );
  }
);
