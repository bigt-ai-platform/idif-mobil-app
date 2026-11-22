import React from 'react';
import { ScrollView, Pressable, Text, View } from 'react-native';

export interface FilterTab {
  key: string;
  label: string;
  count?: number;
}

export interface FilterTabsProps {
  tabs: FilterTab[];
  activeKey: string;
  onSelect: (key: string) => void;
}

export function FilterTabs({ tabs, activeKey, onSelect }: FilterTabsProps): React.JSX.Element {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: 20, gap: 8, paddingVertical: 2 }}
    >
      {tabs.map((tab) => {
        const isActive = tab.key === activeKey;
        return (
          <Pressable
            key={tab.key}
            onPress={() => onSelect(tab.key)}
            accessibilityRole="button"
            accessibilityLabel={`Filter: ${tab.label}`}
            accessibilityState={{ selected: isActive }}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              paddingHorizontal: 16,
              paddingVertical: 8,
              borderRadius: 999,
              backgroundColor: isActive ? '#FFBB39' : '#1E1B16',
            }}
          >
            <Text
              style={{
                fontFamily: 'Inter_600SemiBold',
                fontSize: 12,
                color: isActive ? '#432C00' : '#D5C4AE',
              }}
            >
              {tab.label}
            </Text>
            {tab.count !== undefined && (
              <View
                style={{
                  backgroundColor: isActive ? 'rgba(67,44,0,0.2)' : '#231F1A',
                  borderRadius: 999,
                  paddingHorizontal: 6,
                  paddingVertical: 1,
                }}
              >
                <Text
                  style={{
                    fontFamily: 'Inter_600SemiBold',
                    fontSize: 10,
                    color: isActive ? '#432C00' : '#9D8F7A',
                  }}
                >
                  {tab.count}
                </Text>
              </View>
            )}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
