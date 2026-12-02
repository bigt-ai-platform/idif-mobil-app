import { T } from '@/components/ui/T';
import React from "react";
import { View, Text, Pressable } from "react-native";
import { useRouter } from "expo-router";
import { PERSON_DIRECTORY } from "@/utils/search";
import { UserCheck, Copy, ArrowRight } from "lucide-react-native";
import * as Clipboard from "expo-clipboard";
import { useToast } from "@/hooks/useToast";

interface OwnershipSectionProps {
  ipId: string;
  ownerDid: string;
  isOwner: boolean;
}

export function OwnershipSection({
  ipId,
  ownerDid,
  isOwner,
}: OwnershipSectionProps) {
  const router = useRouter();
  const toast = useToast();

  const ownerPerson = PERSON_DIRECTORY.find((p) => p.did === ownerDid);
  const ownerName = ownerPerson?.name ?? ownerDid.replace("did:idif:", "");
  const ownerHandle = ownerPerson?.handle ?? `@${ownerDid.slice(9, 17)}`;
  const shortenedDid = `${ownerDid.slice(0, 16)}...${ownerDid.slice(-6)}`;

  async function handleCopyDid() {
    await Clipboard.setStringAsync(ownerDid);
    toast.show("Owner DID copied to clipboard", "success");
  }

  return (
    <View className="mt-6 mb-8">
      <Text className="text-[13px] text-muted font-medium mb-2 uppercase tracking-wider"><T k="auto.3e90e4cbf4">{"Ownership"}</T></Text>

      <View className="bg-surface/80 border border-border/60 rounded-2xl p-4 gap-y-3">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center flex-1 mr-2">
            <View className="w-9 h-9 rounded-xl bg-amber/10 items-center justify-center mr-3">
              <UserCheck size={18} color="#E0A01B" />
            </View>
            <View className="flex-1">
              <View className="flex-row items-center gap-2">
                <Text className="text-sm font-semibold text-text">
                  {ownerName}
                </Text>
                <Text className="text-xs text-muted">{ownerHandle}</Text>
              </View>
              <Pressable
                onPress={handleCopyDid}
                className="flex-row items-center mt-1"
                hitSlop={6}
              >
                <Text className="text-xs text-primary font-mono mr-1.5">
                  {shortenedDid}
                </Text>
                <Copy size={11} color="#E0A01B" />
              </Pressable>
            </View>
          </View>
        </View>

        {isOwner && (
          <Pressable
            onPress={() => router.push(`/ip/${ipId}/transfer` as any)}
            className="pt-3 border-t border-border/40 flex-row items-center justify-between active:bg-surface/40"
          >
            <View className="flex-1 mr-2">
              <Text className="text-sm font-semibold text-primary"><T k="licensing.transferRights">{"Transfer rights"}</T></Text>
              <Text className="text-xs text-muted mt-0.5"><T k="auto.dba617e44a">{"Moves ownership to someone else. Can't be undone."}</T></Text>
            </View>
            <ArrowRight size={16} color="#E0A01B" />
          </Pressable>
        )}
      </View>
    </View>
  );
}
