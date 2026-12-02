import { T } from '@/components/ui/T';
import React, { useState, useRef } from "react";
import { View, Text, Pressable, Alert } from "react-native";
import { useRouter } from "expo-router";
import type { ProjectedLicense } from "@/domain/projectors";
import { LicenseRow } from "./LicenseRow";
import { LicenseDetailSheet } from "./LicenseDetailSheet";
import { chainService } from "@/services/chainService";
import { useToast } from "@/hooks/useToast";
import { Plus } from "lucide-react-native";

interface LicenseSectionProps {
  ipId: string;
  licenses: ProjectedLicense[];
  isOwner: boolean;
}

export function LicenseSection({
  ipId,
  licenses,
  isOwner,
}: LicenseSectionProps) {
  const router = useRouter();
  const toast = useToast();
  const [selectedLicense, setSelectedLicense] = useState<
    ProjectedLicense | undefined
  >();
  const [detailVisible, setDetailVisible] = useState(false);

  async function handleRevoke(lic: ProjectedLicense) {
    Alert.alert(
      "Revoke License?",
      `Are you sure you want to revoke the license granted to ${lic.licensee}? This will be recorded on the blockchain.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Revoke License",
          style: "destructive",
          onPress: async () => {
            try {
              await chainService.anchor(
                "ip-license",
                {
                  licenseId: lic.id,
                  ipId: lic.ipId,
                  licensee: lic.licensee,
                  termsCid: lic.termsCid,
                  scope: lic.scope,
                  royalty: lic.royalty,
                  exclusive: lic.exclusive,
                  status: "revoked",
                },
                { to: lic.ipId },
              );
              toast.show("License revoked and recorded to ledger", "success");
            } catch (err: any) {
              toast.show(err?.message || "Failed to revoke license", "error");
            }
          },
        },
      ],
    );
  }

  return (
    <View className="mt-6">
      <View className="flex-row items-center justify-between mb-2">
        <Text className="text-[13px] text-muted font-medium uppercase tracking-wider"><T k="licensing.title">{"Licenses"}</T></Text>
        {isOwner && (
          <Pressable
            onPress={() => router.push(`/ip/${ipId}/license` as any)}
            className="flex-row items-center"
            hitSlop={6}
          >
            <Plus size={14} color="#E0A01B" />
            <Text className="text-xs text-primary font-semibold ml-1"><T k="licensing.grantLicense">{"Grant license"}</T></Text>
          </Pressable>
        )}
      </View>

      <View className="bg-surface/80 border border-border/60 rounded-2xl px-4 divide-y divide-border/20">
        {licenses.length === 0 ? (
          <View className="py-6 items-center">
            <Text className="text-sm text-muted"><T k="licensing.noLicenses">{"No licenses granted."}</T></Text>
          </View>
        ) : (
          licenses.map((lic, idx) => (
            <LicenseRow
              key={lic.id || idx}
              license={lic}
              isOwner={isOwner}
              last={idx === licenses.length - 1}
              onPress={() => {
                setSelectedLicense(lic);
                setDetailVisible(true);
              }}
              onRevoke={handleRevoke}
            />
          ))
        )}
      </View>

      <LicenseDetailSheet
        license={selectedLicense}
        visible={detailVisible}
        onClose={() => setDetailVisible(false)}
      />
    </View>
  );
}
