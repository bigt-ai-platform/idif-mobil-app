import { T } from '@/components/ui/T';
import React from "react";
import { View, Text, Pressable, ScrollView, Modal } from "react-native";
import { useIdifState } from "@/hooks/useIdifState";
import { useAuthStore } from "@/store/authStore";
import { Check, X, ShieldCheck } from "lucide-react-native";

interface LinkIdeaSheetProps {
  visible: boolean;
  selectedIpId?: string;
  onSelect: (ipId: string | undefined) => void;
  onClose: () => void;
}

export function LinkIdeaSheet({
  visible,
  selectedIpId,
  onSelect,
  onClose,
}: LinkIdeaSheetProps) {
  const state = useIdifState();
  const activeDid = useAuthStore((s) => s.activeDid);

  // Filter ideas owned by active DID
  const myIdeas = state.ipAssets.filter(
    (a) =>
      state.currentOwnerByIpId?.[a.ipId] === activeDid ||
      a.ownerDid === activeDid,
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-end bg-black/60">
        <View className="bg-surface rounded-t-3xl border-t border-border p-5 max-h-[70%]">
          <View className="flex-row items-center justify-between pb-4 border-b border-border/40">
            <Text className="text-lg font-semibold text-text"><T k="feed.linkIdea">{"Link a protected idea"}</T></Text>
            <Pressable onPress={onClose} hitSlop={8}>
              <X size={20} color="#A39B8F" />
            </Pressable>
          </View>

          <ScrollView className="py-2">
            {selectedIpId && (
              <Pressable
                onPress={() => {
                  onSelect(undefined);
                  onClose();
                }}
                className="py-3 border-b border-border/30 flex-row items-center justify-between"
              >
                <Text className="text-sm text-primary"><T k="auto.d4ebde016b">{"Remove linked idea"}</T></Text>
              </Pressable>
            )}

            {myIdeas.length === 0 ? (
              <View className="py-8 items-center">
                <Text className="text-muted text-sm"><T k="auto.1f9620ebd3">{"No protected ideas registered yet."}</T></Text>
              </View>
            ) : (
              myIdeas.map((idea) => {
                const isSelected = selectedIpId === idea.ipId;
                return (
                  <Pressable
                    key={idea.ipId}
                    onPress={() => {
                      onSelect(idea.ipId);
                      onClose();
                    }}
                    className={`py-3.5 px-3 rounded-xl flex-row items-center justify-between mb-2 ${
                      isSelected
                        ? "bg-amber/15 border border-amber/40"
                        : "bg-background/50 border border-border/30"
                    }`}
                  >
                    <View className="flex-row items-center flex-1 mr-2">
                      <ShieldCheck size={18} color="#E0A01B" />
                      <View className="ml-3 flex-1">
                        <Text
                          className="text-sm font-medium text-text"
                          numberOfLines={1}
                        >
                          {idea.title}
                        </Text>
                        <Text className="text-xs text-muted capitalize">
                          {idea.kind} · Verified
                        </Text>
                      </View>
                    </View>
                    {isSelected && <Check size={18} color="#E0A01B" />}
                  </Pressable>
                );
              })
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
