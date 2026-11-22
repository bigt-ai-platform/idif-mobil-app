import React, { useRef } from 'react';
import { TextInput, View, Pressable, Text } from 'react-native';
import { Search, X } from 'lucide-react-native';

export interface SearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  onClear?: () => void;
}

export function SearchBar({
  value,
  onChangeText,
  placeholder = 'Search...',
  onClear,
}: SearchBarProps): React.JSX.Element {
  const inputRef = useRef<TextInput>(null);

  function handleClear() {
    onChangeText('');
    onClear?.();
    inputRef.current?.focus();
  }

  return (
    <View
      className="flex-row items-center flex-1 bg-surface-container-low rounded-xl h-11 px-3"
      style={{ gap: 8 }}
    >
      <Search size={18} color="#9D8F7A" />
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#9D8F7A"
        accessibilityLabel="Search input"
        returnKeyType="search"
        style={{
          flex: 1,
          color: '#E9E1D8',
          fontFamily: 'Inter_400Regular',
          fontSize: 14,
          height: 44,
        }}
      />
      {value.length > 0 && (
        <Pressable
          onPress={handleClear}
          hitSlop={8}
          accessibilityLabel="Clear search"
          accessibilityRole="button"
        >
          <X size={16} color="#9D8F7A" />
        </Pressable>
      )}
    </View>
  );
}
