import React from "react";
import { View, Text, Pressable } from "react-native";
import { useRouter } from "expo-router";
import { Sparkles, Users } from "lucide-react-native";
import { useT } from "@/hooks/useT";

interface FeedEmptyProps {
  tab: "for-you" | "following";
}

export function FeedEmpty({ tab }: FeedEmptyProps) {
  const router = useRouter();
  const { t } = useT();

  if (tab === "following") {
    return (
      <View className="py-12 items-center px-4">
        <View className="w-12 h-12 rounded-2xl bg-amber/10 items-center justify-center mb-3">
          <Users size={24} color="#E0A01B" />
        </View>
        <Text className="text-base font-semibold text-text text-center">
          {t("feed.emptyFollowing", "No posts from people you follow")}
        </Text>
        <Text className="text-sm text-muted text-center mt-1 max-w-[260px]">
          {t("feed.followHint", "Follow creators, investors and freelancers to see their latest updates here.")}
        </Text>
        <Pressable
          onPress={() => router.push("/people" as any)}
          className="mt-4 px-4 py-2 rounded-xl bg-amber-400active:bg-amber-600"
        >
          <Text className="text-xs font-semibold text-background">
            {t("feed.findPeople", "Find people")}
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View className="py-12 items-center px-4">
      <View className="w-12 h-12 rounded-2xl bg-surface border border-border items-center justify-center mb-3">
        <Sparkles size={24} color="#A39B8F" />
      </View>
      <Text className="text-base font-semibold text-text text-center">
        {t("feed.emptyForYou", "Nothing here yet")}
      </Text>
      <Text className="text-sm text-muted text-center mt-1 max-w-[280px]">
        {t("feed.emptyForYouDesc", "Post something or follow a few people to get the conversation started.")}
      </Text>
    </View>
  );
}
