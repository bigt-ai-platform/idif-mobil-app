import React, { useState } from "react";
import { View, ScrollView, StatusBar, Text, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Header } from "@/components/ui/Header";
import { LicenseRow } from "@/components/features/licensing/LicenseRow";
import { LicenseDetailSheet } from "@/components/features/licensing/LicenseDetailSheet";
import { useIdifState } from "@/hooks/useIdifState";
import { useAuthStore } from "@/store/authStore";
import type { ProjectedLicense } from "@/domain/projectors";
import { ShieldCheck } from "lucide-react-native";

export default function MyLicensesScreen() {
  const router = useRouter();
  const state = useIdifState();
  const activeDid = useAuthStore((s) => s.activeDid);

  const [segment, setSegment] = useState<"granted-to-me" | "granted-by-me">(
    "granted-to-me",
  );
  const [selectedLicense, setSelectedLicense] = useState<
    ProjectedLicense | undefined
  >();
  const [detailVisible, setDetailVisible] = useState(false);

  // Licenses granted to me (I am the licensee)
  const grantedToMe = state.licenses.filter((l) => l.licensee === activeDid);

  // Licenses granted by me (I am the granter or current owner)
  const grantedByMe = state.licenses.filter(
    (l) =>
      l.granterDid === activeDid ||
      state.currentOwnerByIpId?.[l.ipId] === activeDid,
  );

  const currentList = segment === "granted-to-me" ? grantedToMe : grantedByMe;

  return (
    <SafeAreaView className="flex-1 bg-background">
      <StatusBar barStyle="light-content" backgroundColor="#14110C" />
      <Header title="Licenses" onBack={() => router.back()} />

      {/* Segment tabs */}
      <View className="flex-row border-b border-border/40 px-5 pt-2 pb-1">
        <Pressable
          onPress={() => setSegment("granted-to-me")}
          className="mr-6 pb-2 relative"
        >
          <Text
            className={`text-sm font-semibold ${
              segment === "granted-to-me" ? "text-primary" : "text-muted"
            }`}
          >
            Granted to me ({grantedToMe.length})
          </Text>
          {segment === "granted-to-me" && (
            <View className="absolute bottom-0 left-0 right-0 h-0.5 bg-amber" />
          )}
        </Pressable>

        <Pressable
          onPress={() => setSegment("granted-by-me")}
          className="pb-2 relative"
        >
          <Text
            className={`text-sm font-semibold ${
              segment === "granted-by-me" ? "text-primary" : "text-muted"
            }`}
          >
            Granted by me ({grantedByMe.length})
          </Text>
          {segment === "granted-by-me" && (
            <View className="absolute bottom-0 left-0 right-0 h-0.5 bg-amber" />
          )}
        </Pressable>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
      >
        {currentList.length === 0 ? (
          <View className="py-16 items-center px-4">
            <View className="w-12 h-12 rounded-2xl bg-surface border border-border items-center justify-center mb-3">
              <ShieldCheck size={24} color="#A39B8F" />
            </View>
            <Text className="text-base font-semibold text-text text-center">
              No licenses {segment === "granted-to-me" ? "held" : "granted"}
            </Text>
            <Text className="text-sm text-muted text-center mt-1 max-w-[260px]">
              {segment === "granted-to-me"
                ? "When an IP owner grants you manufacturing or commercialization rights, they will appear here."
                : "Grant rights to partners and manufacturers directly from your project proof tab."}
            </Text>
          </View>
        ) : (
          <View className="bg-surface/70 border border-border/60 rounded-2xl px-4 divide-y divide-border/20">
            {currentList.map((lic, idx) => (
              <LicenseRow
                key={lic.id || idx}
                license={lic}
                isOwner={segment === "granted-by-me"}
                last={idx === currentList.length - 1}
                onPress={() => {
                  setSelectedLicense(lic);
                  setDetailVisible(true);
                }}
              />
            ))}
          </View>
        )}
      </ScrollView>

      <LicenseDetailSheet
        license={selectedLicense}
        visible={detailVisible}
        onClose={() => setDetailVisible(false)}
      />
    </SafeAreaView>
  );
}
