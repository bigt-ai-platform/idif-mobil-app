import { T } from '@/components/ui/T';
import React, { useEffect, useMemo } from "react";
import { ScrollView, Text, View, Pressable } from "react-native";
import { router } from "expo-router";
import { usePublishStore } from "@/store/publishStore";
import { ProtectionList } from "@/components/features/publish/ProtectionList";
import { ProtectionCard } from "@/components/features/addendum/DesignScreen";
import { PublishStepHeader } from "@/components/features/publish/PublishStepHeader";
import { PublishFooter } from "@/components/features/publish/PublishFooter";
import { Screen } from "@/components/ui";
import { useToast } from "@/hooks";
import type { PublishProtection } from "@/types/publish";
import { ShieldCheck, Gavel } from "lucide-react-native";

export default function PublishProtectionScreen() {
  const { draft, updateDraft } = usePublishStore();
  const toast = useToast();

  useEffect(() => {
    if (!draft.title.trim() || !draft.description.trim()) {
      toast.show(
        "Complete the project details before choosing protection.",
        "info",
      );
      router.replace("/(tabs)/publish/details");
    }
  }, [draft.title, draft.description, toast]);

  const selected = useMemo(() => draft.protection, [draft.protection]);

  return (
    <Screen padded={false} className="bg-background">
      <View style={{ flex: 1, paddingHorizontal: 20 }}>
        <PublishStepHeader
          title="Protect Idea Step 3"
          stepIndex={2}
          onBack={() => router.back()}
        />

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingTop: 8, paddingBottom: 120 }}
        >
          <View style={{ flexDirection: "column", gap: 4, marginBottom: 24 }}>
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
            >
              <Text
                style={{
                  color: "#E9E1D8",
                  fontFamily: "PlusJakartaSans_700Bold",
                  fontSize: 24,
                  letterSpacing: -0.5,
                }}
              ><T k="auto.8b652cf509">{"Select Protection Framework"}</T></Text>
            </View>
            <Text
              style={{
                color: "#D5C4AE",
                fontFamily: "Inter_400Regular",
                fontSize: 14,
                lineHeight: 20,
              }}
            ><T k="auto.5342a88f6c">{"Choose the legal and cryptographic framework under which your innovation is anchored and timestamped into the archival ledger."}</T></Text>
          </View>

          <ProtectionList
            value={selected}
            onSelect={(value: PublishProtection) =>
              updateDraft({ protection: value, timestampOnly: false })
            }
          />

          <Pressable
            onPress={() =>
              updateDraft({ protection: "copyright", timestampOnly: true })
            }
            style={{
              marginTop: 12,
              padding: 16,
              borderRadius: 12,
              borderWidth: draft.timestampOnly ? 2 : 1,
              borderColor: draft.timestampOnly ? "#E0A01B" : "#504534",
              backgroundColor: "#231F1A",
            }}
          >
            <Text
              style={{
                color: "#E9E1D8",
                fontFamily: "Inter_600SemiBold",
                fontSize: 15,
              }}
            ><T k="ledger.timestampOnly">{"Timestamp only"}</T></Text>
            <Text
              style={{
                color: "#D5C4AE",
                marginTop: 4,
                fontSize: 12,
                lineHeight: 18,
              }}
            ><T k="auto.db283df3d8">{"Create a copyright-kind record with timestampOnly=true. This records a timestamp and is not legal registration."}</T></Text>
          </Pressable>
          <View style={{ marginTop: 20 }}>
            <ProtectionCard />
          </View>

          <View
            style={{
              marginTop: 24,
              marginBottom: 24,
              borderRadius: 12,
              padding: 16,
              backgroundColor: "#1E1B16",
              flexDirection: "row",
              alignItems: "center",
              gap: 16,
            }}
          >
            <View style={{ flex: 1 }}>
              <Text
                style={{
                  color: "#E9E1D8",
                  fontFamily: "PlusJakartaSans_600SemiBold",
                  fontSize: 12,
                }}
              ><T k="auto.7ed792d63d">{"Immutable Legal Admissibility"}</T></Text>
            </View>
          </View>
        </ScrollView>
      </View>

      <PublishFooter
        label="Continue to Step 4: Review"
        secondaryLabel="Back to Details"
        onSecondaryPress={() => router.back()}
        disabled={!selected}
        helperText={
          !selected ? "Select a protection type to continue." : undefined
        }
        onPress={() => {
          if (!selected) {
            toast.show("Please choose a protection option.", "info");
            return;
          }
          router.push("/(tabs)/publish/review");
        }}
      />
    </Screen>
  );
}
