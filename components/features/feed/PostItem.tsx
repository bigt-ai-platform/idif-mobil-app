import { T } from '@/components/ui/T';
import React, { useRef } from "react";
import { View, Text, Pressable, TouchableOpacity } from "react-native";
import type { ProjectedPost } from "@/domain/projectors";
import { Avatar } from "@/components/ui/Avatar";
import { RoleBadge } from "@/components/ui/RoleBadge";
import { ChainStatusBadge } from "@/components/ui/ChainStatusBadge";
import { FollowButton } from "./FollowButton";
import { PostBody } from "./PostBody";
import { LinkedIdeaBlock } from "./LinkedIdeaBlock";
import { useRouter } from "expo-router";
import { useToast } from "@/hooks/useToast";
import { MoreVertical } from "lucide-react-native";
import { useModerationStore } from "@/store/moderationStore";
import { useBlockedStore } from "@/store/blockedStore";
import {
  RemovedContentPlaceholder,
  OverflowMenuSheet,
  ReportSheet,
  BlockConfirmSheet,
} from "@/components/features/safety";
import type { BottomSheetModal } from "@gorhom/bottom-sheet";

interface PostItemProps {
  post: ProjectedPost;
  last?: boolean;
}

function formatRelativeTime(iso: string): string {
  try {
    const diffMs = Date.now() - Date.parse(iso);
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return "just now";
    if (mins < 60) return `${mins}m`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h`;
    const days = Math.floor(hours / 24);
    if (days < 30) return `${days}d`;
    return new Date(iso).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  } catch {
    return "recently";
  }
}

export function PostItem({ post, last }: PostItemProps) {
  const router = useRouter();
  const toast = useToast();

  const isRemoved = useModerationStore((s) => s.isRemoved);
  const isBlocked = useBlockedStore((s) => s.isBlocked);

  const overflowRef = useRef<BottomSheetModal>(null);
  const reportRef = useRef<BottomSheetModal>(null);
  const blockRef = useRef<BottomSheetModal>(null);

  if (isBlocked(post.authorDid)) {
    return null;
  }

  if (isRemoved(post.id)) {
    return <RemovedContentPlaceholder />;
  }

  const author = {
    name: post.authorDid.replace("did:idif:", "").replace("did:key:", "").slice(0, 16),
    handle: `@${post.authorDid.replace("did:idif:", "").replace("did:key:", "").slice(-8)}`,
    role: "member",
  };

  return (
    <View className={`py-4 ${!last ? "border-b border-border/40" : ""}`}>
      {/* Top author row */}
      <View className="flex-row items-start justify-between">
        <View className="flex-row items-center flex-1 mr-2">
          <Avatar name={author.name} size="md" />
          <View className="ml-3 flex-1">
            <View className="flex-row items-center flex-wrap gap-x-1.5 gap-y-0.5">
              <Text
                className="text-sm font-semibold text-text"
                numberOfLines={1}
              >
                {author.name}
              </Text>
              <Text className="text-xs text-muted" numberOfLines={1}>
                {author.handle}
              </Text>
              <RoleBadge role={author.role} size="sm" />
            </View>
          </View>
        </View>

        <View className="flex-row items-center gap-2">
          <Text className="text-xs text-muted">
            {formatRelativeTime(post.ts)}
          </Text>
          <FollowButton targetDid={post.authorDid} />
          <TouchableOpacity
            onPress={() => overflowRef.current?.present()}
            hitSlop={8}
            className="p-1"
            accessibilityLabel="More options"
          >
            <MoreVertical size={16} color="#A8A29E" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Post content */}
      <View className="ml-[52px]">
        {post.chainStatus === "pending" && (
          <View className="mt-1 self-start">
            <ChainStatusBadge status="pending" />
          </View>
        )}

        <PostBody body={post.body} />

        {/* Linked Idea mini block */}
        {post.linkedIpId && (
          <LinkedIdeaBlock
            linkedIpId={post.linkedIpId}
            linkedIpTitle={post.linkedIpTitle}
            linkedIpVerified={post.linkedIpVerified}
            linkedIpVerifiedAt={post.linkedIpVerifiedAt}
          />
        )}

        {/* Footer actions */}
        <View className="mt-3 flex-row items-center gap-6">
          <Pressable onPress={() => router.push("/(tabs)/profile")} hitSlop={6}>
            <Text className="text-xs text-muted hover:text-text"><T k="feed.viewProfile">{"View profile"}</T></Text>
          </Pressable>
          <Pressable
            onPress={() => toast.show(`Message to ${author.name}`, "info")}
            hitSlop={6}
          >
            <Text className="text-xs text-muted hover:text-text"><T k="feed.message">{"Message"}</T></Text>
          </Pressable>
        </View>
      </View>

      <OverflowMenuSheet
        ref={overflowRef}
        showBlock
        onReport={() => reportRef.current?.present()}
        onBlock={() => blockRef.current?.present()}
      />
      <ReportSheet
        ref={reportRef}
        targetId={post.id}
        targetType="post"
      />
      <BlockConfirmSheet
        ref={blockRef}
        did={post.authorDid}
        displayName={author.name}
      />
    </View>
  );
}
