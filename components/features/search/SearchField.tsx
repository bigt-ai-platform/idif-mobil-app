import React from 'react';
import { View, TextInput, Pressable } from 'react-native';
import { Search, X } from 'lucide-react-native';

interface SearchFieldProps {
  value: string;
  onChangeText: (text: string) => void;
  onClear: () => void;
  placeholder?: string;
  autoFocus?: boolean;
}

export function SearchField({
  value,
  onChangeText,
  onClear,
  placeholder = 'Search ideas, projects, people, campaigns',
  autoFocus = true,
}: SearchFieldProps) {
  return (
    <View className="flex-row items-center bg-surface border border-border/80 rounded-xl px-3.5 h-11 flex-1">
      <Search size={18} color="#A39B8F" />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#A39B8F"
        autoFocus={autoFocus}
        returnKeyType="search"
        className="flex-1 ml-2.5 text-sm text-text p-0 h-full"
      />
      {value.length > 0 && (
        <Pressable onPress={onClear} hitSlop={8} className="p-1">
          <X size={16} color="#A39B8F" />
        </Pressable>
      )}
    </View>
  );
}
