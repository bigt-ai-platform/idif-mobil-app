import { T } from '@/components/ui/T';
import React, { useState } from "react";
import { View, Text, Pressable, ActivityIndicator } from "react-native";
import { useToast } from "@/hooks/useToast";
import { chainService } from "@/services/chainService";
import { useAuthStore } from "@/store/authStore";
import type { TeamRole } from "@/types/records";

interface InlineInviteActionsProps {
  notificationId: string;
  groupId?: string;
  role?: string;
  onHandled?: () => void;
}

function appRole(value: string | undefined): TeamRole {
  const role = (value ?? "contributor").toLowerCase();
  if (role === "owner") return "Owner";
  if (role === "maintainer") return "Maintainer";
  if (role === "viewer") return "Viewer";
  return "Contributor";
}

export function InlineInviteActions({
  groupId,
  role,
  onHandled,
}: InlineInviteActionsProps) {
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const [decision, setDecision] = useState<"accepted" | "declined" | null>(
    null,
  );

  async function respond(status: "accepted" | "declined") {
    if (!groupId) {
      toast.show(
        "This invitation is missing its project id. Ask the owner to resend it.",
        "error",
      );
      return;
    }
    setLoading(true);
    try {
      const activeDid = useAuthStore.getState().activeDid;
      const result = await chainService.anchor(
        "group-invite",
        {
          groupId,
          inviteeDid: activeDid,
          role: appRole(role),
          status,
        },
        { from: activeDid, to: groupId },
      );
      setDecision(status);
      toast.show(
        status === "accepted"
          ? result.status === "confirmed"
            ? "Invitation accepted. Access granted to project workspace."
            : "Invitation accepted; waiting for confirmation."
          : "Invitation declined",
        status === "accepted" ? "success" : "info",
      );
      onHandled?.();
    } catch (err: any) {
      toast.show(err?.message || "Failed to respond to invitation", "error");
    } finally {
      setLoading(false);
    }
  }

  async function handleAccept() {
    await respond("accepted");
  }

  async function handleDecline() {
    await respond("declined");
  }

  if (decision === "accepted") {
    return (
      <View className="mt-2 flex-row items-center">
        <Text className="text-xs text-emerald-400 font-semibold"><T k="auto.61a0572c48">{"Accepted"}</T></Text>
      </View>
    );
  }

  if (decision === "declined") {
    return (
      <View className="mt-2 flex-row items-center">
        <Text className="text-xs text-muted font-medium"><T k="auto.ff59b80fe4">{"Declined"}</T></Text>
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
          <Text className="text-xs text-primary font-semibold"><T k="notifications.accept">{"Accept"}</T></Text>
        )}
      </Pressable>

      <Pressable
        onPress={handleDecline}
        disabled={loading}
        className="px-3 py-1 rounded-lg bg-surface border border-border/60 active:bg-surface/50"
        hitSlop={6}
      >
        <Text className="text-xs text-muted font-medium"><T k="notifications.decline">{"Decline"}</T></Text>
      </Pressable>
    </View>
  );
}
