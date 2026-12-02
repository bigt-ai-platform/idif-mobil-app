import { T } from '@/components/ui/T';
import React, { useState, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ActivityIndicator,
} from "react-native";
import { Avatar } from "@/components/ui/Avatar";
import { useAuthStore } from "@/store/authStore";
import { LinkIdeaSheet } from "./LinkIdeaSheet";
import { feedService, type PublishPostAttachment } from "@/services/feedService";
import * as ImagePicker from "expo-image-picker";
import { useToast } from "@/hooks/useToast";
import { useT } from "@/hooks/useT";
import { ShieldCheck, Image as ImageIcon, X } from "lucide-react-native";
import { useIdifState } from "@/hooks/useIdifState";
import { mayViolateGuidelines } from "@/utils/moderation";
import { ContentWarningSheet } from "@/components/features/safety";
import type { BottomSheetModal } from "@gorhom/bottom-sheet";

const MAX_POST_LENGTH = 5000;

interface FeedComposerProps {
  onPublished?: () => void;
}

export function FeedComposer({ onPublished }: FeedComposerProps) {
  const user = useAuthStore((s) => s.user);
  const toast = useToast();
  const { locale } = useT();
  const state = useIdifState();

  const [body, setBody] = useState("");
  const [linkedIpId, setLinkedIpId] = useState<string | undefined>();
  const [sheetVisible, setSheetVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [attachment, setAttachment] = useState<PublishPostAttachment | null>(null);

  const warningSheetRef = useRef<BottomSheetModal>(null);

  const linkedAsset = linkedIpId
    ? state.ipAssets.find((a) => a.ipId === linkedIpId)
    : undefined;
  const isOverLimit = body.length > MAX_POST_LENGTH;
  const canPublish = body.trim().length > 0 && !isOverLimit && !submitting;

  function handlePublishClick() {
    if (!canPublish) return;
    if (mayViolateGuidelines(body, locale)) {
      warningSheetRef.current?.present();
      return;
    }
    executePublish();
  }

  async function pickImage() {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsMultipleSelection: false,
        quality: 0.85,
      });
      if (result.canceled || !result.assets[0]) return;
      const asset = result.assets[0];
      setAttachment({
        uri: asset.uri,
        mime: asset.mimeType || "image/jpeg",
        name: asset.fileName || "image.jpg",
      });
    } catch (error) {
      toast.show(
        error instanceof Error ? error.message : "Could not open the photo library.",
        "error",
      );
    }
  }

  async function executePublish() {
    setSubmitting(true);
    try {
      await feedService.publish({
        body,
        linkedIpId,
        attachments: attachment ? [attachment] : undefined,
      });
      setBody("");
      setLinkedIpId(undefined);
      setAttachment(null);
      toast.show("Post anchored to ledger", "success");
      onPublished?.();
    } catch (err: any) {
      toast.show(err?.message || "Failed to publish post", "error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <View className="bg-surface rounded-2xl border border-border p-4 mb-4">
      <View className="flex-row items-start">
        <Avatar name={user?.name ?? "Member"} uri={user?.avatarUrl} size="md" />
        <View className="flex-1 ml-3">
          <TextInput
            multiline
            placeholder="What's happening?"
            placeholderTextColor="#A39B8F"
            value={body}
            onChangeText={setBody}
            style={{ minHeight: 64, maxHeight: 180, textAlignVertical: "top" }}
            className="text-base text-text leading-6 p-0"
          />

          {linkedAsset && (
            <View className="mt-2 flex-row items-center justify-between bg-background/60 border border-amber/30 rounded-lg px-2.5 py-1.5">
              <View className="flex-row items-center flex-1 mr-2">
                <ShieldCheck size={14} color="#E0A01B" />
                <Text
                  className="text-xs text-primary font-medium ml-1.5"
                  numberOfLines={1}
                >
                  Linked: {linkedAsset.title}
                </Text>
              </View>
              <Pressable onPress={() => setLinkedIpId(undefined)} hitSlop={6}>
                <X size={14} color="#A39B8F" />
              </Pressable>
            </View>
          )}

          {attachment && (
            <View className="mt-2 flex-row items-center justify-between bg-background/60 border border-border/40 rounded-lg px-2.5 py-1.5">
              <Text className="text-xs text-muted" numberOfLines={1}>
                {attachment.name || "Image attached"}
              </Text>
              <Pressable onPress={() => setAttachment(null)} hitSlop={6}>
                <X size={14} color="#A39B8F" />
              </Pressable>
            </View>
          )}
        </View>
      </View>

      <View className="mt-3 pt-3 border-t border-border/30 flex-row items-center justify-between">
        <View className="flex-row items-center gap-4">
          <Pressable
            onPress={() => setSheetVisible(true)}
            className="flex-row items-center"
            hitSlop={6}
          >
            <ShieldCheck size={16} color="#E0A01B" />
            <Text className="text-xs text-primary font-medium ml-1">
              {linkedIpId ? "Change idea" : "Link a protected idea"}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => void (attachment ? setAttachment(null) : pickImage())}
            className="flex-row items-center"
            hitSlop={6}
          >
            <ImageIcon size={16} color="#A39B8F" />
            <Text className="text-xs text-muted ml-1">
              {attachment ? "Remove image" : "Add image"}
            </Text>
          </Pressable>
        </View>

        <View className="flex-row items-center gap-3">
          <Text
            className={`text-xs ${
              isOverLimit ? "text-red-400 font-semibold" : "text-muted"
            }`}
          >
            {body.length}/{MAX_POST_LENGTH}
          </Text>

          <Pressable
            onPress={handlePublishClick}
            disabled={!canPublish}
            className={`px-4 py-1.5 rounded-xl ${
              canPublish
                ? "bg-amber-400 active:bg-amber-600"
                : "bg-surface border border-border/60 opacity-40"
            }`}
          >
            {submitting ? (
              <ActivityIndicator size="small" color="#14110C" />
            ) : (
              <Text
                className={`text-xs font-semibold ${
                  canPublish ? "text-background" : "text-muted"
                }`}
              ><T k="publish.title">{"Publish"}</T></Text>
            )}
          </Pressable>
        </View>
      </View>

      <LinkIdeaSheet
        visible={sheetVisible}
        selectedIpId={linkedIpId}
        onSelect={setLinkedIpId}
        onClose={() => setSheetVisible(false)}
      />

      <ContentWarningSheet
        ref={warningSheetRef}
        onConfirmPublish={executePublish}
      />
    </View>
  );
}
