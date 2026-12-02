import { T } from '@/components/ui/T';
import React from "react";
import { View, Text, Modal, TouchableOpacity, ScrollView } from "react-native";
import type { ProjectedCampaign } from "@/domain/projectors";
import { useIdifState } from "@/hooks/useIdifState";
import { CopyRow } from "@/components/ui/CopyRow";
import { shortenHash } from "@/utils/format";
import { useT } from "@/hooks/useT";

export interface FundsReceivedSheetProps {
  campaign: ProjectedCampaign;
  onClose: () => void;
}

export function FundsReceivedSheet({
  campaign,
  onClose,
}: FundsReceivedSheetProps): React.JSX.Element {
  const { t } = useT();
  const state = useIdifState();

  const pledges = state.pledges.filter(
    (p) =>
      p.to === campaign.id &&
      p.status === "confirmed" &&
      p.payload.settlementVerified,
  );

  const address = campaign.receiveAddress || campaign.creatorDid;

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-black/75">
        <View className="bg-stone-900 border-t border-stone-800 rounded-t-3xl max-h-[85%] p-5 pb-8">
          <View className="w-12 h-1 bg-stone-700 rounded-full self-center mb-4" />

          <Text className="text-xl font-bold text-white mb-1">
            {t("funding.fundsReceived", "Funds Received")}
          </Text>
          <Text className="text-xs text-stone-400 mb-3">
            {t(
              "funding.directTransferNote",
              "Funds are transferred directly to creator wallet. IDIF never holds custody.",
            )}
          </Text>

          {/* Wallet address */}
          <CopyRow
            label="Destination Address"
            value={address}
            truncateLength={8}
          />

          {/* Total summary */}
          <View className="my-4 bg-stone-950 border border-stone-800 rounded-xl p-4 flex-row justify-between items-center">
            <View>
              <Text className="text-xs text-stone-400"><T k="auto.89ff447bda">{"Total Peer-to-Peer Received"}</T></Text>
              <Text className="text-2xl font-bold text-primary/90">
                ${campaign.raised.toLocaleString()}
              </Text>
            </View>
            <View className="bg-emerald-950/60 border border-emerald-700/50 px-2.5 py-1 rounded-full">
              <Text className="text-xs font-semibold text-emerald-400"><T k="auto.156cf262f8">{"Settled On-Chain"}</T></Text>
            </View>
          </View>

          <Text className="text-sm font-semibold text-stone-300 mb-2"><T k="auto.9ffb02ae8a">{"Verified Settlements"}</T></Text>

          <ScrollView className="max-h-60 mb-4">
            {pledges.length === 0 ? (
              <Text className="text-xs text-stone-500 py-4 text-center"><T k="auto.000e19ab3a">{"No settlements verified yet."}</T></Text>
            ) : (
              pledges.map((p) => (
                <View
                  key={p.txid}
                  className="py-2.5 border-b border-stone-800/60 flex-row justify-between items-center"
                >
                  <View>
                    <Text className="text-xs font-mono text-stone-300">
                      Ref: {p.payload.txRef}
                    </Text>
                    <Text className="text-[10px] text-stone-500">
                      Explorer Tx: {shortenHash(p.txid, 6)}
                    </Text>
                  </View>
                  <Text className="text-sm font-bold text-emerald-400">
                    +{p.payload.amount.toLocaleString()} {p.payload.currency}
                  </Text>
                </View>
              ))
            )}
          </ScrollView>

          <TouchableOpacity
            onPress={onClose}
            className="w-full bg-stone-800 rounded-xl py-3 items-center justify-center min-h-[44px]"
          >
            <Text className="text-sm font-semibold text-white"><T k="common.close">{"Close"}</T></Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}
