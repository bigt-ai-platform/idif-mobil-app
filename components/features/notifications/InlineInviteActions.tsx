import React, { useState } from "react";
import { View, Text, Pressable, ActivityIndicator } from "react-native";
import { useToast } from "@/hooks/useToast";
import { chainService } from "@/services/chainService";

interface InlineInviteActionsProps {
  notificationId: string;
  groupId?: string;
  onHandled?: () => void;
}

export function InlineInviteActions({
  notificationId,
  groupId,
  onHandled,
}: InlineInviteActionsProps) {
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const [decision, setDecision] = useState<"accepted" | "declined" | null>(
    null,
  );

  async function handleAccept() {
    setLoading(true);
    try {
      if (groupId) {
        await chainService.anchor(
          "group-join",
          { groupId, inviteId: notificationId },
          { to: groupId },
        );
      }
      setDecision("accepted");
      toast.show(
        "Invitation accepted. Access granted to project workspace.",
        "success",
      );
      onHandled?.();
    } catch (err: any) {
      toast.show(err?.message || "Failed to accept invitation", "error");
    } finally {
      setLoading(false);
    }
  }

  function handleDecline() {
    setDecision("declined");
    toast.show("Invitation declined", "info");
    onHandled?.();
  }

  if (decision === "accepted") {
    return (
      <View className="mt-2 flex-row items-center">
        <Text className="text-xs text-emerald-400 font-semibold">Accepted</Text>
      </View>
    );
  }

  if (decision === "declined") {
    return (
      <View className="mt-2 flex-row items-center">
        <Text className="text-xs text-muted font-medium">Declined</Text>
      </View>
    );
  }

  return (
    <View className="mt-2 flex-row items-center gap-4">
      <Pressable
        onPress={handleAccept}
        disabled={loading}
        className="px-3 py-1 rounded-lg bg-amber/20 border border-amber/40 active:bg-amber/30"
        hitSlop={6}
      >
        {loading ? (
          <ActivityIndicator size="small" color="#E0A01B" />
        ) : (
          <Text className="text-xs text-primary font-semibold">Accept</Text>
        )}
      </Pressable>

      <Pressable
        onPress={handleDecline}
        disabled={loading}
        className="px-3 py-1 rounded-lg bg-surface border border-border/60 active:bg-surface/50"
        hitSlop={6}
      >
        <Text className="text-xs text-muted font-medium">Decline</Text>
      </Pressable>
    </View>
  );
}
