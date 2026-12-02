import { T } from '@/components/ui/T';
import React from "react";
import { View, Text, Pressable } from "react-native";
import { ShieldCheck, Check } from "lucide-react-native";
import { useRouter } from "expo-router";

interface LinkedIdeaBlockProps {
  linkedIpId: string;
  linkedIpTitle?: string;
  linkedIpVerified?: boolean;
  linkedIpVerifiedAt?: string;
}

export function LinkedIdeaBlock({
  linkedIpId,
  linkedIpTitle,
  linkedIpVerified,
  linkedIpVerifiedAt,
}: LinkedIdeaBlockProps) {
  const router = useRouter();

  const formattedDate = linkedIpVerifiedAt
    ? new Date(linkedIpVerifiedAt).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "";

  return (
    <Pressable
      onPress={() => router.push(`/ip/${linkedIpId}/license` as any)}
      className="mt-2.5 p-3 rounded-xl border border-border/80 bg-surface/80 flex-row items-center justify-between active:bg-surface"
    >
      <View className="flex-row items-center flex-1 mr-3">
        <View className="w-8 h-8 rounded-lg bg-amber/15 items-center justify-center mr-2.5">
          <ShieldCheck size={18} color="#E0A01B" />
        </View>
        <View className="flex-1">
          <Text className="text-sm font-semibold text-text" numberOfLines={1}>
            {linkedIpTitle || "Protected Idea"}
          </Text>
          <View className="flex-row items-center mt-0.5">
            {linkedIpVerified ? (
              <View className="flex-row items-center">
                <View className="w-3.5 h-3.5 rounded-full bg-emerald-500/20 items-center justify-center mr-1">
                  <Check size={10} color="#10B981" />
                </View>
                <Text className="text-[11px] text-emerald-400 font-medium">
                  Verified {formattedDate ? `· ${formattedDate}` : ""}
                </Text>
              </View>
            ) : (
              <Text className="text-[11px] text-muted"><T k="auto.713ec16c4c">{"Protected IP Record"}</T></Text>
            )}
          </View>
        </View>
      </View>

      <Text className="text-xs text-primary font-medium"><T k="auto.99897b4e6d">{"View ›"}</T></Text>
    </Pressable>
  );
}
