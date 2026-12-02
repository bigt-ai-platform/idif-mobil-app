import { T } from '@/components/ui/T';
import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { ShieldCheck, Check } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import type { IdeaSearchResult } from '@/utils/search';

interface IdeaResultRowProps {
  idea: IdeaSearchResult;
  last?: boolean;
}

export function IdeaResultRow({ idea, last }: IdeaResultRowProps) {
  const router = useRouter();

  return (
    <Pressable
      onPress={() => router.push(`/ip/${idea.ipId}/license` as any)}
      className={`py-3 flex-row items-center justify-between active:bg-surface/40 ${
        !last ? 'border-b border-border/30' : ''
      }`}
    >
      <View className="flex-row items-center flex-1 mr-3">
        <View className="w-9 h-9 rounded-xl bg-amber/10 items-center justify-center mr-3">
          <ShieldCheck size={18} color="#E0A01B" />
        </View>
        <View className="flex-1">
          <Text className="text-sm font-semibold text-text" numberOfLines={1}>
            {idea.title}
          </Text>
          <View className="flex-row items-center gap-2 mt-0.5">
            <Text className="text-xs text-muted capitalize">{idea.kind}</Text>
            <Text className="text-xs text-muted font-mono">{idea.ownerHandle}</Text>
          </View>
        </View>
      </View>

      {idea.verified && (
        <View className="flex-row items-center bg-emerald-500/10 px-2 py-0.5 rounded-full">
          <Check size={12} color="#10B981" />
          <Text className="text-[10px] text-emerald-400 font-semibold ml-1"><T k="common.verified">{"Verified"}</T></Text>
        </View>
      )}
    </Pressable>
  );
}
