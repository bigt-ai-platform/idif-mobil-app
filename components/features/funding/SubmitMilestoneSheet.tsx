import { T } from '@/components/ui/T';
import React, { useState } from "react";
import {
  View,
  Text,
  Modal,
  TextInput,
  TouchableOpacity,
  ScrollView,
} from "react-native";
import type { SignedRecord } from "@/types/records";
import { campaignService } from "@/services/campaignService";
import { useAuthStore } from "@/store/authStore";
import { isBackendLive } from "@/services/backend/config";
import { ensureIdentity } from "@/services/backend/identity";
import { uploadBlob } from "@/services/backend/records";
import { utf8 } from "@/services/backend/did";

export interface SubmitMilestoneSheetProps {
  campaignId: string;
  milestones: Array<SignedRecord<"campaign-milestone">>;
  visible: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function SubmitMilestoneSheet({
  campaignId,
  milestones,
  visible,
  onClose,
  onSuccess,
}: SubmitMilestoneSheetProps): React.JSX.Element {
  const activeDid = useAuthStore((s) => s.activeDid);
  const openMilestones = milestones.filter((m) => m.payload.status === "open");

  const [selectedIndex, setSelectedIndex] = useState(
    openMilestones[0]?.payload.index ?? 0,
  );
  const [evidenceCid, setEvidenceCid] = useState("");
  const [loading, setLoading] = useState(false);

  const selected = milestones.find((m) => m.payload.index === selectedIndex);

  const handleSubmit = async () => {
    if (!selected || !evidenceCid.trim() || loading) return;
    setLoading(true);
    try {
      let evidence = evidenceCid.trim();
      if (isBackendLive && !/^[0-9a-f]{64}$/.test(evidence)) {
        const did = (await ensureIdentity()).did;
        evidence = (
          await uploadBlob(did, utf8(evidence), 'text/plain')
        ).cid;
      }
      await campaignService.submitMilestone(
        {
          campaignId,
          index: selected.payload.index,
          title: selected.payload.title,
          amount: selected.payload.amount,
          evidenceCid: evidence,
        },
        activeDid,
      );
      setEvidenceCid("");
      onSuccess?.();
      onClose();
    } catch {
      // handled
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-end bg-black/75">
        <View className="bg-stone-900 border-t border-stone-800 rounded-t-3xl p-5 pb-8">
          <View className="w-12 h-1 bg-stone-700 rounded-full self-center mb-4" />
          <Text className="text-xl font-bold text-white mb-1"><T k="auto.2915e31fee">{"Submit Milestone Evidence"}</T></Text>
          <Text className="text-xs text-stone-400 mb-4"><T k="auto.212de47b29">{"Mark milestone reached by submitting immutable cryptographic evidence."}</T></Text>

          <Text className="text-xs font-semibold text-stone-300 mb-2"><T k="auto.548554fec7">{"Select Milestone"}</T></Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mb-4"
          >
            {openMilestones.map((m) => {
              const isSelected = m.payload.index === selectedIndex;
              return (
                <TouchableOpacity
                  key={m.payload.index}
                  onPress={() => setSelectedIndex(m.payload.index)}
                  className={`mr-2 px-3 py-2 rounded-xl border min-h-[44px] justify-center ${
                    isSelected
                      ? "bg-amber-500/20 border-amber-500"
                      : "bg-stone-950 border-stone-800"
                  }`}
                >
                  <Text
                    className={`text-xs font-bold ${isSelected ? "text-primary/90" : "text-stone-300"}`}
                  >
                    #{m.payload.index + 1}: {m.payload.title}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <Text className="text-xs font-semibold text-stone-300 mb-1"><T k="auto.4b12ab23b1">{"Evidence CID / Link"}</T></Text>
          <TextInput
            value={evidenceCid}
            onChangeText={setEvidenceCid}
            placeholder="e.g. cid:prototype-test-results-v1"
            placeholderTextColor="#78716C"
            className="bg-stone-950 border border-stone-800 text-white rounded-xl px-4 py-3 mb-5 text-sm"
          />

          <View className="flex-row gap-3">
            <TouchableOpacity
              onPress={onClose}
              disabled={loading}
              className="flex-1 bg-stone-800 rounded-xl py-3.5 items-center justify-center min-h-[44px]"
            >
              <Text className="text-sm font-semibold text-stone-300"><T k="common.cancel">{"Cancel"}</T></Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleSubmit}
              disabled={loading || !evidenceCid.trim()}
              className={`flex-1 rounded-xl py-3.5 items-center justify-center min-h-[44px] ${
                !evidenceCid.trim() ? "bg-amber-500/40" : "bg-amber-500"
              }`}
            >
              <Text className="text-sm font-bold text-stone-950">
                {loading ? "Submitting..." : "Mark Reached"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}
