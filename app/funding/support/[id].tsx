import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Screen, AmountInput, ModelTag } from "@/components/ui";
import { useIdifState } from "@/hooks/useIdifState";
import { useAuthStore } from "@/store/authStore";
import { campaignService } from "@/services/campaignService";
import { PaymentModal } from "@/components/features/funding/PaymentModal";
import { KycLock } from "@/components/features/identity";
import { RiskAckSheet } from "@/components/features/legal/RiskAckSheet";
import { useSettingsStore } from "@/store/settingsStore";
import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { useT } from "@/hooks/useT";

export default function SupportCampaignScreen(): React.JSX.Element {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { t } = useT();
  const state = useIdifState();
  const activeDid = useAuthStore((s) => s.activeDid);
  const walletLocked = useAuthStore((s) => s.walletLocked);
  const riskAcknowledged = useSettingsStore((s) => s.riskAcknowledged);

  const campaign = state.campaigns.find((c) => c.id === id);

  const [amount, setAmount] = useState<number>(50);
  const [isAnon, setIsAnon] = useState(false);
  const [riskConfirmed, setRiskConfirmed] = useState(false);
  const [activePayment, setActivePayment] = useState<{
    txid: string;
    txRef: string;
  } | null>(null);

  if (!campaign) {
    return (
      <Screen padded className="justify-center items-center bg-stone-950">
        <Text className="text-white font-bold mb-4">Campaign Not Found</Text>
        <TouchableOpacity
          onPress={() => router.back()}
          className="bg-amber-500 px-5 py-2.5 rounded-xl"
        >
          <Text className="font-bold text-stone-950">Go Back</Text>
        </TouchableOpacity>
      </Screen>
    );
  }

  const isCreator = campaign.creatorDid === activeDid;
  const isClosed = campaign.status === "closed" || campaign.isExpired;
  const isEquity =
    campaign.model === "public-equity" || campaign.model === "private-equity";

  const userHasKyc = state.kyc.some(
    (k) =>
      (k.to === activeDid || k.from === activeDid) &&
      k.status === "confirmed" &&
      Date.parse(k.payload.expiresAt) > Date.now(),
  );

  const equityUnits = isEquity ? Math.round(amount * 2) : 0;
  const canPledge =
    !isCreator &&
    !isClosed &&
    amount > 0 &&
    (!isEquity || (userHasKyc && riskConfirmed));

  const riskSheetRef = React.useRef<BottomSheetModal>(null);

  const handleStartPledge = async () => {
    if (!canPledge) return;
    if (!riskAcknowledged) {
      riskSheetRef.current?.present();
      return;
    }
    if (walletLocked) {
      router.push(`/wallet-locked?returnTo=/funding/support/${campaign.id}`);
      return;
    }
    try {
      const txRef = `IDIF-${Date.now().toString(36).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;
      const res = await campaignService.createPledge(
        {
          campaignId: campaign.id,
          amount,
          currency: campaign.currency,
          txRef,
          anon: isAnon,
          units: isEquity ? equityUnits : undefined,
        },
        activeDid,
      );
      setActivePayment({ txid: res.txid, txRef });
    } catch (error) {
      if (error instanceof Error && error.message === "WALLET_LOCKED") {
        router.push(`/wallet-locked?returnTo=/funding/support/${campaign.id}`);
        return;
      }
      Alert.alert(
        "Unable to complete pledge",
        error instanceof Error ? error.message : "Please try again.",
      );
    }
  };

  return (
    <Screen padded={false} className="flex-1 bg-stone-950">
      <View className="px-4 py-3 bg-stone-950 border-b border-stone-800 flex-row items-center">
        <TouchableOpacity
          onPress={() => router.back()}
          className="mr-3 min-h-[44px] justify-center"
        >
          <Text className="text-primary/90 font-bold text-sm">
            ← {t("common.back", "Back")}
          </Text>
        </TouchableOpacity>
        <Text className="text-lg font-bold text-white flex-1" numberOfLines={1}>
          Support {campaign.title}
        </Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120 }}>
        <View className="flex-row items-center justify-between mb-4">
          <ModelTag model={campaign.model} size="md" />
          <Text className="text-xs text-stone-400">
            Target: ${campaign.goal.toLocaleString()}
          </Text>
        </View>

        {isCreator && (
          <View className="mb-4 p-3 bg-red-950/40 border border-red-800 rounded-xl">
            <Text className="text-xs text-red-400 font-semibold">
              You are the creator of this campaign. Creators cannot pledge their
              own campaign.
            </Text>
          </View>
        )}

        <AmountInput
          value={amount}
          onChangeValue={setAmount}
          currency={campaign.currency}
          presets={[25, 50, 100, 250]}
        />

        {isEquity && (
          <View className="mt-4 p-4 rounded-xl bg-stone-900 border border-stone-800">
            <Text className="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-1">
              Token Allocation
            </Text>
            <Text className="text-xl font-bold text-primary/90 mb-2">
              ≈ {equityUnits.toLocaleString()} Equity Units
            </Text>

            {!userHasKyc ? (
              <KycLock requiredTier="accredited" />
            ) : (
              <View className="flex-row items-center gap-2 mb-3">
                <View className="w-2 h-2 rounded-full bg-emerald-400" />
                <Text className="text-xs text-emerald-400 font-medium">
                  Accredited KYC on-chain
                </Text>
              </View>
            )}

            <TouchableOpacity
              onPress={() => setRiskConfirmed((v) => !v)}
              className="flex-row items-center gap-2.5 min-h-[44px]"
            >
              <View
                className={`w-5 h-5 rounded border items-center justify-center ${riskConfirmed ? "bg-amber-500 border-amber-500" : "border-stone-600"}`}
              >
                {riskConfirmed && (
                  <Text className="text-xs font-bold text-stone-950">✓</Text>
                )}
              </View>
              <Text className="text-xs text-stone-300 flex-1">
                {t(
                  "funding.equityRiskCheckbox",
                  "I understand I may lose all invested capital.",
                )}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Anonymous toggle */}
        <View className="mt-4 p-4 rounded-xl bg-stone-900 border border-stone-800 flex-row items-center justify-between">
          <View className="flex-1 mr-3">
            <Text className="text-sm font-semibold text-white">
              {t("funding.support.anonymousToggle", "Pledge anonymously")}
            </Text>
            <Text className="text-xs text-stone-400">
              {t(
                "funding.support.anonymousDesc",
                "Mask your identity on public backer lists",
              )}
            </Text>
          </View>
          <Switch
            value={isAnon}
            onValueChange={setIsAnon}
            trackColor={{ false: "#292524", true: "#E0A01B" }}
            thumbColor="#FFFFFF"
          />
        </View>
      </ScrollView>

      {/* Pinned Bottom Primary Button */}
      <View className="absolute bottom-0 left-0 right-0 p-4 bg-stone-950/95 border-t border-stone-800">
        <TouchableOpacity
          onPress={handleStartPledge}
          disabled={!canPledge}
          className={`w-full rounded-xl py-3.5 items-center justify-center min-h-[48px] ${
            canPledge ? "bg-amber-500" : "bg-stone-800"
          }`}
          accessibilityRole="button"
        >
          <Text
            className={`text-base font-bold ${canPledge ? "text-stone-950" : "text-stone-500"}`}
          >
            {walletLocked ? "Unlock Wallet to Proceed" : "Proceed to Payment"}
          </Text>
        </TouchableOpacity>
      </View>

      {activePayment && (
        <PaymentModal
          visible={Boolean(activePayment)}
          txid={activePayment.txid}
          txRef={activePayment.txRef}
          amount={amount}
          currency={campaign.currency}
          recipientAddress={campaign.receiveAddress || campaign.creatorDid}
          onSuccess={() => {
            setActivePayment(null);
            router.replace(`/funding/campaign/${campaign.id}` as any);
          }}
          onClose={() => setActivePayment(null)}
        />
      )}

      <RiskAckSheet
        ref={riskSheetRef}
        onAcknowledged={handleStartPledge}
      />
    </Screen>
  );
}
