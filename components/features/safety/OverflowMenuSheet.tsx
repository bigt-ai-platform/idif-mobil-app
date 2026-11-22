/**
 * components/features/safety/OverflowMenuSheet.tsx
 * Reusable overflow sheet providing Report and (for people/creators) Block actions.
 */

import React, { forwardRef, useCallback } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import {
  BottomSheetModal,
  BottomSheetView,
  BottomSheetBackdrop,
} from '@gorhom/bottom-sheet';
import type { BottomSheetBackdropProps } from '@gorhom/bottom-sheet';
import { Flag, UserX } from 'lucide-react-native';
import { Colors } from '@/constants/theme';
import { useT } from '@/hooks/useT';

interface OverflowMenuSheetProps {
  onReport: () => void;
  onBlock?: () => void;
  showBlock?: boolean;
}

export const OverflowMenuSheet = forwardRef<BottomSheetModal, OverflowMenuSheetProps>(
  function OverflowMenuSheet({ onReport, onBlock, showBlock = false }, ref) {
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

    return (
      <BottomSheetModal
        ref={ref}
        snapPoints={showBlock ? ['32%'] : ['24%']}
        backgroundStyle={{ backgroundColor: Colors.surface }}
        handleIndicatorStyle={{ backgroundColor: Colors.border }}
        backdropComponent={renderBackdrop}
      >
        <BottomSheetView className="px-6 pt-2 pb-6 gap-2">
          <TouchableOpacity
            onPress={() => {
              if (ref && 'current' in ref && ref.current) {
                ref.current.dismiss();
              }
              onReport();
            }}
            className="flex-row items-center gap-3 p-3.5 rounded-xl bg-stone-900 border border-stone-800"
            accessibilityRole="button"
          >
            <Flag size={18} color="#FFBB39" />
            <Text className="text-white text-sm font-medium">
              {t('block.menuReport', 'Report')}
            </Text>
          </TouchableOpacity>

          {showBlock && onBlock && (
            <TouchableOpacity
              onPress={() => {
                if (ref && 'current' in ref && ref.current) {
                  ref.current.dismiss();
                }
                onBlock();
              }}
              className="flex-row items-center gap-3 p-3.5 rounded-xl bg-stone-900 border border-stone-800"
              accessibilityRole="button"
            >
              <UserX size={18} color="#EF4444" />
              <Text className="text-red-400 text-sm font-medium">
                {t('block.menuBlock', 'Block')}
              </Text>
            </TouchableOpacity>
          )}
        </BottomSheetView>
      </BottomSheetModal>
    );
  }
);
