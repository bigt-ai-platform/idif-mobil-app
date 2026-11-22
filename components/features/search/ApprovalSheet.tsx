import React from "react";
import { View, Text, Pressable, ScrollView, Modal } from "react-native";
import { useRouter } from "expo-router";
import { useCampaignDraftStore } from "@/store/campaignDraftStore";
import { usePublishStore } from "@/store/publishStore";
import { useAiActivityStore } from "@/store/aiActivityStore";
import { useToast } from "@/hooks/useToast";
import { ShieldCheck, X } from "lucide-react-native";
import type { ToolProposal } from "@/services/aiService";
import { useT } from "@/hooks/useT";

interface ApprovalSheetProps {
  visible: boolean;
  draft?: {
    type: string;
    targetField: "story";
    targetRoute: string;
    content: string;
    title: string;
  };
  proposal?: ToolProposal;
  onClose: () => void;
}

export function ApprovalSheet({ visible, draft, proposal, onClose }: ApprovalSheetProps) {
  const router = useRouter();
  const setStory = useCampaignDraftStore((s) => s.setStory);
  const setTitle = useCampaignDraftStore((s) => s.setTitle);
  const setGoal = useCampaignDraftStore((s) => s.setGoal);
  const setMilestones = useCampaignDraftStore((s) => s.setMilestones);
  const updatePublishDraft = usePublishStore((s) => s.updateDraft);
  const updateOutcome = useAiActivityStore((s) => s.updateOutcome);
  const toast = useToast();
  const { t } = useT();

  if (!draft && !proposal) return null;

  function handleUseDraft() {
    if (proposal) {
      if (proposal.id) {
        updateOutcome(proposal.id, "approved");
      }

      if (proposal.tool === "ip_register") {
        updatePublishDraft({
          title: proposal.args.title ?? "",
          description: proposal.args.description ?? "",
          category: "Ideas",
          license: proposal.args.license ?? "proprietary",
          jurisdictions: ["US", "EP", "DE", "GB"],
        });
        toast.show(
          t("aiTools.prefillPublishSuccess", "Draft prefilled into Publish flow. Nothing submitted."),
          "success"
        );
        onClose();
        router.push("/(tabs)/publish" as any);
        return;
      }

      if (proposal.tool === "campaign_draft") {
        setTitle(proposal.args.title ?? "");
        setStory(proposal.args.story ?? "");
        if (proposal.args.goal) setGoal(proposal.args.goal);
        if (proposal.args.milestones) setMilestones(proposal.args.milestones);

        toast.show(
          t("aiTools.prefillCampaignSuccess", "Draft prefilled into Campaign wizard. Nothing submitted."),
          "success"
        );
        onClose();
        router.push("/funding/create" as any);
        return;
      }
    }

    if (draft) {
      setStory(draft.content);
      toast.show(
        "Draft copied to campaign editor. Nothing submitted.",
        "success"
      );
      onClose();
      router.push(draft.targetRoute as any);
    }
  }

  const titleText = proposal?.toolLabel ?? draft?.title ?? "AI Draft";

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-end bg-black/70">
        <View className="bg-surface rounded-t-3xl border-t border-border p-5 max-h-[85%]">
          <View className="flex-row items-center justify-between pb-3 border-b border-border/40">
            <View className="flex-row items-center flex-1 mr-2">
              <ShieldCheck size={20} color="#E0A01B" />
              <Text
                className="text-base font-semibold text-text ml-2"
                numberOfLines={1}
              >
                {t("aiTools.approvalTitle", "Review AI Proposal")}
              </Text>
            </View>
            <Pressable onPress={onClose} hitSlop={8} accessibilityRole="button" accessibilityLabel="Close">
              <X size={20} color="#A39B8F" />
            </Pressable>
          </View>

          <ScrollView className="py-4 max-h-[360px]">
            <Text className="text-sm font-semibold text-primary mb-2">
              {titleText}
            </Text>

            {proposal ? (
              <View className="p-3.5 rounded-xl bg-background border border-border/40 gap-y-2">
                {Object.entries(proposal.args).map(([k, v]) => (
                  <View key={k}>
                    <Text className="text-[11px] font-semibold text-muted uppercase tracking-wider">
                      {k}
                    </Text>
                    <Text className="text-xs text-text leading-5">
                      {Array.isArray(v) ? v.join("\n• ") : String(v)}
                    </Text>
                  </View>
                ))}
              </View>
            ) : (
              <View className="p-3.5 rounded-xl bg-background border border-border/40">
                <Text className="text-sm text-text leading-6">
                  {draft?.content}
                </Text>
              </View>
            )}
          </ScrollView>

          <View className="pt-3 border-t border-border/40 gap-y-2">
            <Text className="text-xs text-muted text-center mb-1">
              {t(
                "aiTools.unsubmittedNotice",
                "Nothing is submitted. You review everything first."
              )}
            </Text>

            <Pressable
              onPress={handleUseDraft}
              className="w-full py-3 rounded-xl bg-amber-500 active:bg-amber-600 items-center justify-center"
              accessibilityRole="button"
              accessibilityLabel={t("aiTools.reviewAndUse", "Review and use")}
            >
              <Text className="text-sm font-bold text-stone-950">
                {t("aiTools.reviewAndUse", "Review and use")}
              </Text>
            </Pressable>

            <Pressable
              onPress={onClose}
              className="w-full py-2.5 rounded-xl items-center justify-center active:bg-surface/60"
              accessibilityRole="button"
              accessibilityLabel={t("aiTools.discard", "Discard")}
            >
              <Text className="text-sm text-muted">
                {t("aiTools.discard", "Discard")}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
