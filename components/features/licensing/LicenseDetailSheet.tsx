import React from "react";
import { View, Text, Pressable, Modal } from "react-native";
import { ShieldCheck, X, Copy } from "lucide-react-native";
import type { ProjectedLicense } from "@/domain/projectors";
import { ChainStatusBadge } from "@/components/ui/ChainStatusBadge";
import { useToast } from "@/hooks/useToast";
import * as Clipboard from "expo-clipboard";
import { useRouter } from "expo-router";

interface LicenseDetailSheetProps {
  license?: ProjectedLicense;
  visible: boolean;
  onClose: () => void;
}

export function LicenseDetailSheet({
  license,
  visible,
  onClose,
}: LicenseDetailSheetProps) {
  const toast = useToast();
  const router = useRouter();

  if (!license) return null;

  async function copyText(text: string, label: string) {
    await Clipboard.setStringAsync(text);
    toast.show(`${label} copied to clipboard`, "success");
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-end bg-black/70">
        <View className="bg-surface rounded-t-3xl border-t border-border p-5">
          <View className="flex-row items-center justify-between pb-3 border-b border-border/40">
            <View className="flex-row items-center">
              <ShieldCheck size={20} color="#E0A01B" />
              <Text className="text-base font-semibold text-text ml-2">
                License Terms
              </Text>
            </View>
            <Pressable onPress={onClose} hitSlop={8}>
              <X size={20} color="#A39B8F" />
            </Pressable>
          </View>

          <View className="py-4 gap-y-3">
            <View className="flex-row items-center justify-between">
              <Text className="text-xs text-muted">Status</Text>
              <View className="flex-row items-center gap-2">
                <Text
                  className={`text-xs font-semibold capitalize ${license.status === "active" ? "text-emerald-400" : "text-red-400"}`}
                >
                  {license.status}
                </Text>
                <ChainStatusBadge status={license.chainStatus} size="sm" />
              </View>
            </View>

            <View className="flex-row items-center justify-between">
              <Text className="text-xs text-muted">Scope</Text>
              <Text className="text-sm text-text font-medium">
                {license.scope}
              </Text>
            </View>

            <View className="flex-row items-center justify-between">
              <Text className="text-xs text-muted">Royalty Rate</Text>
              <Text className="text-base text-primary font-semibold">
                {license.royalty}%
              </Text>
            </View>

            <View className="flex-row items-center justify-between">
              <Text className="text-xs text-muted">Exclusivity</Text>
              <Text className="text-sm text-text">
                {license.exclusive
                  ? "Exclusive license"
                  : "Non-exclusive license"}
              </Text>
            </View>

            <View className="flex-row items-center justify-between">
              <Text className="text-xs text-muted">Terms CID</Text>
              <Pressable
                onPress={() => copyText(license.termsCid, "Terms CID")}
                className="flex-row items-center bg-background/50 px-2.5 py-1 rounded-lg border border-border/30"
              >
                <Text className="text-xs text-primary font-mono mr-1.5">
                  {license.termsCid}
                </Text>
                <Copy size={12} color="#E0A01B" />
              </Pressable>
            </View>

            <View className="flex-row items-center justify-between">
              <Text className="text-xs text-muted">Granted Date</Text>
              <Text className="text-xs text-text">
                {new Date(license.ts).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </Text>
            </View>
          </View>

          <View className="pt-3 border-t border-border/40">
            <Pressable
              onPress={() => {
                onClose();
                router.push(`/ip/${license.ipId}/license` as any);
              }}
              className="w-full py-2.5 rounded-xl bg-surface border border-border/70 items-center justify-center active:bg-surface/50"
            >
              <Text className="text-xs font-semibold text-primary">
                View IP Details
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
