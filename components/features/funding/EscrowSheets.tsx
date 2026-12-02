import { T } from '@/components/ui/T';
import React from 'react';
import { View, Text, Modal, TouchableOpacity } from 'react-native';
import { ESCROW_ENABLED } from '@/constants/config';
import { useSettingsStore } from '@/store/settingsStore';

export interface EscrowSheetProps {
  visible: boolean;
  onClose: () => void;
  milestoneTitle?: string;
  amount?: number;
  onConfirm?: () => void;
}

export function ApproveMilestoneSheet({
  visible,
  onClose,
  milestoneTitle,
  onConfirm,
}: EscrowSheetProps): React.JSX.Element {
  const preview = useSettingsStore((s) => s.previewEscrow);
  if (!ESCROW_ENABLED && !preview) return <></>;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-black/75">
        <View className="bg-stone-900 border-t border-stone-800 rounded-t-3xl p-5 pb-8">
          <View className="w-12 h-1 bg-stone-700 rounded-full self-center mb-4" />
          <Text className="text-xl font-bold text-white mb-1"><T k="auto.302644c312">{"Approve Milestone Release"}</T></Text>
          <Text className="text-xs text-stone-400 mb-4">
            Backer approval vote for: {milestoneTitle || 'Selected Milestone'}
          </Text>

          <View className="bg-blue-950/40 border border-blue-800/50 p-4 rounded-xl mb-5">
            <Text className="text-xs text-blue-300"><T k="auto.c2a5f052ce">{"Escrowed multi-sig approval will unlock the allocated funds to the creator wallet."}</T></Text>
          </View>

          <View className="flex-row gap-3">
            <TouchableOpacity onPress={onClose} className="flex-1 bg-stone-800 rounded-xl py-3.5 items-center justify-center min-h-[44px]">
              <Text className="text-sm font-semibold text-stone-300"><T k="common.cancel">{"Cancel"}</T></Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={onConfirm} className="flex-1 bg-blue-600 rounded-xl py-3.5 items-center justify-center min-h-[44px]">
              <Text className="text-sm font-bold text-white"><T k="auto.846b099f12">{"Approve Milestone"}</T></Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

export function ReleaseFundsSheet({
  visible,
  onClose,
  amount,
  onConfirm,
}: EscrowSheetProps): React.JSX.Element {
  const preview = useSettingsStore((s) => s.previewEscrow);
  if (!ESCROW_ENABLED && !preview) return <></>;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-black/75">
        <View className="bg-stone-900 border-t border-stone-800 rounded-t-3xl p-5 pb-8">
          <View className="w-12 h-1 bg-stone-700 rounded-full self-center mb-4" />
          <Text className="text-xl font-bold text-white mb-1"><T k="auto.f2ed68c7ce">{"Release Escrowed Capital"}</T></Text>
          <Text className="text-xs text-stone-400 mb-4">
            Disburse ${amount?.toLocaleString() || '0'} to creator destination address.
          </Text>

          <View className="flex-row gap-3 mt-4">
            <TouchableOpacity onPress={onClose} className="flex-1 bg-stone-800 rounded-xl py-3.5 items-center justify-center min-h-[44px]">
              <Text className="text-sm font-semibold text-stone-300"><T k="common.cancel">{"Cancel"}</T></Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={onConfirm} className="flex-1 bg-emerald-600 rounded-xl py-3.5 items-center justify-center min-h-[44px]">
              <Text className="text-sm font-bold text-white"><T k="auto.2f565c4b30">{"Release Funds"}</T></Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

export function RefundSheet({
  visible,
  onClose,
  onConfirm,
}: EscrowSheetProps): React.JSX.Element {
  const preview = useSettingsStore((s) => s.previewEscrow);
  if (!ESCROW_ENABLED && !preview) return <></>;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-black/75">
        <View className="bg-stone-900 border-t border-stone-800 rounded-t-3xl p-5 pb-8">
          <View className="w-12 h-1 bg-stone-700 rounded-full self-center mb-4" />
          <Text className="text-xl font-bold text-white mb-1"><T k="auto.4b7d66a08f">{"Escrow Backer Refund"}</T></Text>
          <Text className="text-xs text-stone-400 mb-4"><T k="auto.73150e77e0">{"Automated proportional refund for unreleased milestone capital."}</T></Text>

          <View className="flex-row gap-3 mt-4">
            <TouchableOpacity onPress={onClose} className="flex-1 bg-stone-800 rounded-xl py-3.5 items-center justify-center min-h-[44px]">
              <Text className="text-sm font-semibold text-stone-300"><T k="common.cancel">{"Cancel"}</T></Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={onConfirm} className="flex-1 bg-red-600 rounded-xl py-3.5 items-center justify-center min-h-[44px]">
              <Text className="text-sm font-bold text-white"><T k="auto.1bc825ca80">{"Authorize Refund"}</T></Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}
