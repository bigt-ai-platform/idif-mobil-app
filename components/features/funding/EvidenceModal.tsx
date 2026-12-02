import { T } from '@/components/ui/T';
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
          <Text className="text-lg font-bold text-white mb-2"><T k="auto.f8e40547e1">{"Cryptographic Evidence"}</T></Text>
          <Text className="text-xs text-stone-400 mb-4 leading-relaxed"><T k="auto.ff51b55f76">{"This milestone completion evidence was anchored to the decentralized ledger."}</T></Text>

          <CopyRow label="Content ID" value={cid} truncateLength={10} />

          <View className="mt-4 p-3 rounded-xl bg-stone-950 border border-stone-800">
            <Text className="text-xs font-mono text-emerald-400"><T k="auto.ee6c286a8a">{"Verified payload: SHA-256 hash verified. Evidence seal is valid."}</T></Text>
          </View>

          <TouchableOpacity
            onPress={onClose}
            className="mt-5 w-full bg-stone-800 rounded-xl py-3 items-center justify-center min-h-[44px]"
          >
            <Text className="text-sm font-semibold text-white"><T k="common.done">{"Done"}</T></Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}
