import { T } from '@/components/ui/T';
import React, { forwardRef, useCallback } from 'react';
import { View, Text, Pressable } from 'react-native';
import BottomSheet, {
  BottomSheetModal,
  BottomSheetView,
  BottomSheetBackdrop,
} from '@gorhom/bottom-sheet';
import type { BottomSheetBackdropProps } from '@gorhom/bottom-sheet';
import { Colors } from '@/constants/theme';
import { Button } from './Button';

export interface ConfirmSheetProps {
  title: string;
  description: string;
  /** Plain-language summary of the action (shown in the sheet) */
  summary: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel?: () => void;
  confirmVariant?: 'primary' | 'danger';
  loading?: boolean;
}

export const ConfirmSheet = forwardRef<BottomSheetModal, ConfirmSheetProps>(
  function ConfirmSheet(
    {
      title,
      description,
      summary,
      confirmLabel = 'Confirm',
      cancelLabel = 'Cancel',
      onConfirm,
      onCancel,
      confirmVariant = 'primary',
      loading = false,
    },
    ref
  ) {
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

    return (
      <BottomSheetModal
        ref={ref}
        snapPoints={['45%']}
        backgroundStyle={{ backgroundColor: Colors.surface }}
        handleIndicatorStyle={{ backgroundColor: Colors.border }}
        backdropComponent={renderBackdrop}
      >
        <BottomSheetView className="px-6 pt-2 pb-8">
          <Text className="text-heading font-semibold text-text mb-2">
            {title}
          </Text>
          <Text className="text-label text-muted mb-4">{description}</Text>

          {/* Plain-language summary box */}
          <View className="bg-background rounded-btn border border-border p-4 mb-6">
            <Text className="text-caption text-muted uppercase font-semibold mb-1"><T k="auto.0361b4b1fc">{"What will happen"}</T></Text>
            <Text className="text-label text-text">{summary}</Text>
          </View>

          <View className="gap-y-3">
            <Button
              label={confirmLabel}
              onPress={onConfirm}
              variant={confirmVariant}
              fullWidth
              loading={loading}
            />
            <Button
              label={cancelLabel}
              onPress={() => {
                (ref as React.RefObject<BottomSheetModal>)?.current?.dismiss();
                onCancel?.();
              }}
              variant="ghost"
              fullWidth
            />
          </View>
        </BottomSheetView>
      </BottomSheetModal>
    );
  }
);
