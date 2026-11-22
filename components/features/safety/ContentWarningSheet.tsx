/**
 * components/features/safety/ContentWarningSheet.tsx
 * Bottom sheet shown when client-side moderation detects potential guideline violations.
 * Warns user and requires explicit confirmation to publish.
 */

import React, { forwardRef, useCallback } from 'react';
import { View, Text } from 'react-native';
import {
  BottomSheetModal,
  BottomSheetView,
  BottomSheetBackdrop,
} from '@gorhom/bottom-sheet';
import type { BottomSheetBackdropProps } from '@gorhom/bottom-sheet';
import { AlertCircle } from 'lucide-react-native';
import { Colors } from '@/constants/theme';
import { Button } from '@/components/ui/Button';
import { useT } from '@/hooks/useT';

interface ContentWarningSheetProps {
  onConfirmPublish: () => void;
  onCancel?: () => void;
}

export const ContentWarningSheet = forwardRef<BottomSheetModal, ContentWarningSheetProps>(
  function ContentWarningSheet({ onConfirmPublish, onCancel }, ref) {
    const { t } = useT();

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
      if (ref && 'current' in ref && ref.current) {
        ref.current.dismiss();
      }
      onConfirmPublish();
    };

    const handleDismiss = () => {
      if (ref && 'current' in ref && ref.current) {
        ref.current.dismiss();
      }
      onCancel?.();
    };

    return (
      <BottomSheetModal
        ref={ref}
        snapPoints={['48%']}
        backgroundStyle={{ backgroundColor: Colors.surface }}
        handleIndicatorStyle={{ backgroundColor: Colors.border }}
        backdropComponent={renderBackdrop}
        onDismiss={onCancel}
      >
        <BottomSheetView className="px-6 pt-3 pb-8">
          <View className="flex-row items-center gap-3 mb-3">
            <View className="w-10 h-10 rounded-full bg-amber-500/10 border border-amber-500/20 items-center justify-center">
              <AlertCircle size={20} color="#FFBB39" />
            </View>
            <Text className="text-white text-lg font-bold flex-1">
              {t('contentWarning.title', 'Content warning')}
            </Text>
          </View>

          <Text className="text-stone-300 text-sm leading-6 mb-2">
            {t(
              'contentWarning.body',
              'This may break our Community Guidelines. Do you still want to publish?'
            )}
          </Text>

          <Text className="text-stone-500 text-xs leading-4 mb-6">
            {t(
              'contentWarning.note',
              'Real moderation runs server-side. This is a client-side hint only.'
            )}
          </Text>

          <Button
            label={t('contentWarning.publish', 'Publish anyway')}
            onPress={handleConfirm}
            className="w-full mb-3"
          />

          <Button
            label={t('contentWarning.cancel', 'Review again')}
            onPress={handleDismiss}
            variant="ghost"
            className="w-full"
          />
        </BottomSheetView>
      </BottomSheetModal>
    );
  }
);
