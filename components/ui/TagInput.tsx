import { T } from '@/components/ui/T';
import React, { useState } from 'react';
import { View, Text, TextInput, Pressable } from 'react-native';
import { X } from 'lucide-react-native';

export interface TagInputProps {
  tags: string[];
  onChangeTags: (tags: string[]) => void;
  placeholder?: string;
  maxTags?: number;
}

export function TagInput({
  tags,
  onChangeTags,
  placeholder = 'Add skill/tag...',
  maxTags = 10,
}: TagInputProps): React.JSX.Element {
  const [input, setInput] = useState('');

  const addTag = () => {
    const trimmed = input.trim();
    if (trimmed && !tags.includes(trimmed) && tags.length < maxTags) {
      onChangeTags([...tags, trimmed]);
      setInput('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    onChangeTags(tags.filter((t) => t !== tagToRemove));
  };

  return (
    <View className="gap-2">
      <View className="flex-row flex-wrap items-center gap-1.5 min-h-[36px]">
        {tags.map((tag) => (
          <View
            key={tag}
            className="flex-row items-center gap-1 bg-surface-variant border border-border px-2.5 py-1 rounded-full"
          >
            <Text className="text-xs text-text">{tag}</Text>
            <Pressable onPress={() => removeTag(tag)} hitSlop={6}>
              <X size={12} color="#9D8F7A" />
            </Pressable>
          </View>
        ))}
      </View>
      <View className="flex-row items-center gap-2">
        <TextInput
          value={input}
          onChangeText={setInput}
          onSubmitEditing={addTag}
          placeholder={placeholder}
          placeholderTextColor="#9D8F7A"
          returnKeyType="done"
          className="flex-1 bg-background border border-border rounded-btn px-3 py-2 text-sm text-text"
        />
        <Pressable
          onPress={addTag}
          disabled={!input.trim()}
          className="px-3 py-2 bg-primary/20 rounded-btn border border-primary/40 active:opacity-75 disabled:opacity-40"
        >
          <Text className="text-xs font-semibold text-primary"><T k="auto.61cc55aa04">{"Add"}</T></Text>
        </Pressable>
      </View>
    </View>
  );
}
