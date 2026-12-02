import { T } from '@/components/ui/T';
import React from "react";
import { View, Text, Pressable } from "react-native";
import { Avatar } from "@/components/ui/Avatar";
import { RoleBadge } from "@/components/ui/RoleBadge";
import { useRouter } from "expo-router";
import type { PersonSearchResult } from "@/utils/search";

interface PersonResultRowProps {
  person: PersonSearchResult;
  last?: boolean;
}

export function PersonResultRow({ person, last }: PersonResultRowProps) {
  const router = useRouter();

  return (
    <Pressable
      onPress={() =>
        router.push(`/people/${encodeURIComponent(person.did)}` as any)
      }
      className={`py-3 flex-row items-center justify-between active:bg-surface/40 ${
        !last ? "border-b border-border/30" : ""
      }`}
    >
      <View className="flex-row items-center flex-1 mr-3">
        <Avatar name={person.name} size="md" />
        <View className="ml-3 flex-1">
          <View className="flex-row items-center gap-1.5 flex-wrap">
            <Text className="text-sm font-semibold text-text" numberOfLines={1}>
              {person.name}
            </Text>
            <Text className="text-xs text-muted">{person.handle}</Text>
            <RoleBadge role={person.role} size="sm" />
          </View>
          <Text className="text-xs text-muted mt-0.5" numberOfLines={1}>
            {person.skills.join(" · ")}
          </Text>
        </View>
      </View>

      <Text className="text-xs text-primary font-medium"><T k="auto.99897b4e6d">{"View ›"}</T></Text>
    </Pressable>
  );
}
