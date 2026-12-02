/**
 * components/features/safety/ReportSheet.tsx
 * Bottom sheet for reporting user-generated content or profiles.
 * Saves record to moderationStore and triggers a success toast.
 */

import React, { forwardRef, useCallback, useState } from 'react';
import { View, Text, TextInput, ScrollView } from 'react-native';
import {
  BottomSheetModal,
  BottomSheetView,
  BottomSheetBackdrop,
} from '@gorhom/bottom-sheet';
import type { BottomSheetBackdropProps } from '@gorhom/bottom-sheet';
import { Flag } from 'lucide-react-native';
import { Colors } from '@/constants/theme';
import { Button } from '@/components/ui/Button';
import { useT } from '@/hooks/useT';
import { useToast } from '@/hooks/useToast';
import { useModerationStore, type ReportReason } from '@/store/moderationStore';
import { ReasonList } from './ReasonList';

interface ReportSheetProps {
  targetId: string;
  targetType: 'post' | 'profile' | 'campaign' | 'message';
  onSubmit?: () => void;
  onCancel?: () => void;
}

export const ReportSheet = forwardRef<BottomSheetModal, ReportSheetProps>(
  function ReportSheet({ targetId, targetType, onSubmit, onCancel }, ref) {
    const { t } = useT();
    const toast = useToast();
    const addReport = useModerationStore((s) => s.addReport);

    const [reason, setReason] = useState<ReportReason>('spam');
    const [details, setDetails] = useState('');
    const [submitting, setSubmitting] = useState(false);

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

    const handleSubmit = async () => {
      setSubmitting(true);
      try {
        await addReport({
          targetId,
          targetType,
          reason,
          details: details.trim() || undefined,
        });
        toast.show(
          t('report.successToast', "Thanks. We'll review it."),
          'success'
        );
        if (ref && 'current' in ref && ref.current) {
          ref.current.dismiss();
        }
        onSubmit?.();
      } catch (error) {
        toast.show(
          error instanceof Error
            ? error.message
            : 'Could not send the report. Please try again.',
          'error'
        );
      } finally {
        setSubmitting(false);
      }
    };

    return (
      <BottomSheetModal
        ref={ref}
        snapPoints={['75%']}
        backgroundStyle={{ backgroundColor: Colors.surface }}
        handleIndicatorStyle={{ backgroundColor: Colors.border }}
        backdropComponent={renderBackdrop}
        onDismiss={onCancel}
      >
        <BottomSheetView className="flex-1 px-6 pt-3 pb-8">
          <ScrollView showsVerticalScrollIndicator={false}>
            <View className="flex-row items-center gap-3 mb-2">
              <View className="w-10 h-10 rounded-full bg-amber-500/10 border border-amber-500/20 items-center justify-center">
                <Flag size={20} color="#FFBB39" />
              </View>
              <Text className="text-white text-lg font-bold">
                {t('report.title', 'Report this')}
              </Text>
            </View>

            <ReasonList selected={reason} onSelect={setReason} />

            <View className="mb-4">
              <TextInput
                value={details}
                onChangeText={(text) => setDetails(text.slice(0, 500))}
                placeholder={t(
                  'report.detailsPlaceholder',
                  'Add details (optional, max 500 characters)'
                )}
                placeholderTextColor="#6B6359"
                multiline
                numberOfLines={3}
                className="bg-stone-900 border border-stone-800 rounded-xl p-3 text-stone-200 text-sm min-h-[80px]"
                textAlignVertical="top"
              />
              <Text className="text-stone-500 text-xs text-right mt-1">
                {details.length}/500
              </Text>
            </View>

            <Button
              label={t('report.submit', 'Submit report')}
              onPress={handleSubmit}
              loading={submitting}
              className="w-full mb-3"
            />
          </ScrollView>
        </BottomSheetView>
      </BottomSheetModal>
    );
  }
);
