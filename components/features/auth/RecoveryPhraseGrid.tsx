import React, { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Colors } from '@/constants/theme';
import { useToast } from '@/hooks';

export interface RecoveryPhraseGridProps {
  phrase: string[];
}

export function RecoveryPhraseGrid({ phrase }: RecoveryPhraseGridProps): React.JSX.Element {
  const [hidden, setHidden] = useState(false);
  const toast = useToast();

  async function handleCopy() {
    await Clipboard.setStringAsync(phrase.join(' '));
    toast.show('Recovery phrase copied!', 'success');
  }

  return (
    <View className="bg-surface rounded-card p-4 gap-y-4">
      <View className="flex-row items-center justify-between">
        <Text className="text-body font-semibold text-text">12-Word Phrase</Text>
        <View className="flex-row gap-x-2">
          <Pressable
            onPress={() => setHidden(!hidden)}
            className="px-3 py-1.5 rounded-btn bg-surface-high border border-border"
          >
            <Text className="text-caption text-text font-medium">
              {hidden ? 'Show' : 'Hide'}
            </Text>
          </Pressable>
          <Pressable
            onPress={handleCopy}
            className="px-3 py-1.5 rounded-btn bg-surface-high border border-border"
          >
            <Text className="text-caption text-text font-medium">Copy</Text>
          </Pressable>
        </View>
      </View>

      <View className="flex-row flex-wrap gap-2">
        {phrase.map((word, i) => (
          <View
            key={i}
            className="w-[31%] bg-surface-high rounded-btn p-2 flex-row items-center border border-border"
          >
            <Text className="text-caption text-muted mr-1.5 w-4 font-mono">
              {String(i + 1).padStart(2, '0')}
            </Text>
            <Text
              className="text-label text-text font-semibold flex-1"
              numberOfLines={1}
            >
              {hidden ? '••••' : word}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}
