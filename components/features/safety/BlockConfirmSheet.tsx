/**
 * components/features/safety/BlockConfirmSheet.tsx
 * Confirmation bottom sheet before blocking a user DID.
 */

import React, { forwardRef, useCallback } from 'react';
import { View, Text } from 'react-native';
import {
  BottomSheetModal,
  BottomSheetView,
  BottomSheetBackdrop,
} from '@gorhom/bottom-sheet';
import type { BottomSheetBackdropProps } from '@gorhom/bottom-sheet';
import { UserX } from 'lucide-react-native';
import { Colors } from '@/constants/theme';
import { Button } from '@/components/ui/Button';
import { useT } from '@/hooks/useT';
import { useToast } from '@/hooks/useToast';
import { useBlockedStore } from '@/store/blockedStore';
import { chainService } from '@/services/chainService';
import { isBackendLive } from '@/services/backend/config';
import { isValidDidKey } from '@/services/backend/did';

interface BlockConfirmSheetProps {
  did: string;
  displayName?: string;
  onBlocked?: () => void;
  onCancel?: () => void;
}

export const BlockConfirmSheet = forwardRef<BottomSheetModal, BlockConfirmSheetProps>(
  function BlockConfirmSheet({ did, displayName, onBlocked, onCancel }, ref) {
    const { t } = useT();
    const toast = useToast();
    const block = useBlockedStore((s) => s.block);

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

    const handleConfirmBlock = async () => {
      block(did);
      if (isBackendLive) {
        if (!isValidDidKey(did)) {
          toast.show('This is a demo profile without a live DID.', 'info');
        } else {
          try {
            await chainService.anchor('block', { targetDid: did }, { to: did });
          } catch (error) {
            useBlockedStore.getState().unblock(did);
            toast.show(
              error instanceof Error && error.message === 'WALLET_LOCKED'
                ? 'Unlock your wallet to block on-chain.'
                : 'Could not record the block on-chain.',
              'error',
            );
            return;
          }
        }
      }
      toast.show(
        displayName ? `Blocked ${displayName}` : 'User blocked',
        'info'
      );
      if (ref && 'current' in ref && ref.current) {
        ref.current.dismiss();
      }
      onBlocked?.();
    };

    return (
      <BottomSheetModal
        ref={ref}
        snapPoints={['45%']}
        backgroundStyle={{ backgroundColor: Colors.surface }}
        handleIndicatorStyle={{ backgroundColor: Colors.border }}
        backdropComponent={renderBackdrop}
        onDismiss={onCancel}
      >
        <BottomSheetView className="px-6 pt-3 pb-8">
          <View className="flex-row items-center gap-3 mb-3">
            <View className="w-10 h-10 rounded-full bg-red-500/10 border border-red-500/20 items-center justify-center">
              <UserX size={20} color="#EF4444" />
            </View>
            <Text className="text-white text-lg font-bold">
              {t('block.confirmTitle', 'Block this person?')}
            </Text>
          </View>

          <Text className="text-stone-300 text-sm leading-6 mb-6">
            {t(
              'block.confirmBody',
              "You won't see their posts, messages or profile, and they can't invite you."
            )}
          </Text>

          <Button
            label={t('block.confirm', 'Block')}
            onPress={handleConfirmBlock}
            variant="danger"
            className="w-full mb-3"
          />

          <Button
            label={t('block.cancel', 'Cancel')}
            onPress={() => {
              if (ref && 'current' in ref && ref.current) {
                ref.current.dismiss();
              }
              onCancel?.();
            }}
            variant="ghost"
            className="w-full"
          />
        </BottomSheetView>
      </BottomSheetModal>
    );
  }
);
