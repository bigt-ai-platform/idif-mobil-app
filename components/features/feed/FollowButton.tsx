import React from "react";
import { Pressable, Text } from "react-native";
import { useProfileStore } from "@/store/profileStore";
import { useAuthStore } from "@/store/authStore";

interface FollowButtonProps {
  targetDid: string;
}

export function FollowButton({ targetDid }: FollowButtonProps) {
  const activeDid = useAuthStore((s) => s.activeDid);
  const isFollowing = useProfileStore((s) => s.isFollowing(targetDid));
  const follow = useProfileStore((s) => s.follow);
  const unfollow = useProfileStore((s) => s.unfollow);

  if (targetDid === activeDid) {
    return null;
  }

  function handleToggle() {
    if (isFollowing) {
      unfollow(targetDid);
    } else {
      follow(targetDid);
    }
  }

  return (
    <Pressable
      onPress={handleToggle}
      className={`px-2.5 py-1 rounded-full border ${
        isFollowing
          ? "bg-transparent border-border/80"
          : "bg-transparent border-primary"
      }`}
      hitSlop={6}
    >
      <Text
        className={`text-xs font-medium ${
          isFollowing ? "text-muted" : "text-primary font-semibold"
        }`}
      >
        {isFollowing ? "Following" : "Follow"}
      </Text>
    </Pressable>
  );
}
