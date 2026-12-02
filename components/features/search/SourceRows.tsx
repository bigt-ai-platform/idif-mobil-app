import { T } from '@/components/ui/T';
import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { Database, FileText } from 'lucide-react-native';
import type { AiSource } from '@/services/aiService';
import { useToast } from '@/hooks/useToast';

interface SourceRowsProps {
  sources: AiSource[];
}

export function SourceRows({ sources }: SourceRowsProps) {
  const toast = useToast();
  if (sources.length === 0) return null;

  return (
    <View className="mt-3 pt-3 border-t border-border/30">
      <Text className="text-xs text-muted font-medium mb-1.5"><T k="auto.9429f2d6e5">{"Based on your data:"}</T></Text>
      <View className="gap-y-1.5">
        {sources.map((src, idx) => (
          <Pressable
            key={`${src.type}-${idx}`}
            onPress={() => toast.show(`Source: ${src.title} (${src.type})`, 'info')}
            className="flex-row items-center py-1 px-2 rounded-lg bg-background/50 border border-border/30 active:bg-surface"
          >
            <Database size={13} color="#E0A01B" />
            <Text className="text-xs text-text ml-2 flex-1" numberOfLines={1}>
              {src.title}
            </Text>
            <Text className="text-[10px] text-muted capitalize ml-2">{src.type}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
