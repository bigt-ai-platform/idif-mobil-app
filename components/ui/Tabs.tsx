import React from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Colors } from '@/constants/theme';

export interface TabItem {
  key: string;
  label: string;
}

export interface TabsProps {
  tabs: TabItem[];
  activeKey: string;
  onSelect: (key: string) => void;
  /** If true, wrap tabs in a horizontal ScrollView */
  scrollable?: boolean;
}

export function Tabs({ tabs, activeKey, onSelect, scrollable = false }: TabsProps): React.JSX.Element {
  const content = (
    <View className="flex-row border-b border-border">
      {tabs.map((tab) => {
        const isActive = tab.key === activeKey;
        return (
          <Pressable
            key={tab.key}
            onPress={() => {
              void Haptics.selectionAsync();
              onSelect(tab.key);
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            accessibilityLabel={tab.label}
            className="pb-3 mr-6"
          >
            <Text
              className={[
                'text-label font-semibold',
                isActive ? 'text-primary' : 'text-muted',
              ].join(' ')}
            >
              {tab.label}
            </Text>
            {isActive && (
              <View className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-badge" />
            )}
          </Pressable>
        );
      })}
    </View>
  );

  if (scrollable) {
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="px-4"
      >
        {content}
      </ScrollView>
    );
  }

  return content;
}
