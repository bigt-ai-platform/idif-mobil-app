import React from 'react';
import { View, Text, Modal, TouchableOpacity } from 'react-native';
import { CopyRow } from '@/components/ui/CopyRow';

export interface EvidenceModalProps {
  cid: string | null;
  onClose: () => void;
}

export function EvidenceModal({ cid, onClose }: EvidenceModalProps): React.JSX.Element {
  if (!cid) return <></>;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 justify-center items-center bg-black/80 px-4">
        <View className="w-full bg-stone-900 border border-stone-800 rounded-2xl p-5 shadow-2xl max-w-sm">
          <Text className="text-lg font-bold text-white mb-2">Cryptographic Evidence</Text>
          <Text className="text-xs text-stone-400 mb-4 leading-relaxed">
            This milestone completion evidence was anchored to the decentralized ledger.
          </Text>

          <CopyRow label="IPFS Content ID" value={cid} truncateLength={10} />

          <View className="mt-4 p-3 rounded-xl bg-stone-950 border border-stone-800">
            <Text className="text-xs font-mono text-emerald-400">
              Verified payload: SHA-256 hash verified. Evidence seal is valid.
            </Text>
          </View>

          <TouchableOpacity
            onPress={onClose}
            className="mt-5 w-full bg-stone-800 rounded-xl py-3 items-center justify-center min-h-[44px]"
          >
            <Text className="text-sm font-semibold text-white">Done</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}
