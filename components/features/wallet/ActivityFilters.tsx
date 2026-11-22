import React from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';

export type ActivityFilterKey = 'all' | 'received' | 'sent' | 'plans';

interface ActivityFiltersProps {
  activeFilter: ActivityFilterKey;
  onChangeFilter: (filter: ActivityFilterKey) => void;
}

const FILTERS: Array<{ key: ActivityFilterKey; label: string }> = [
  { key: 'all', label: 'All Transactions' },
  { key: 'received', label: 'Received' },
  { key: 'sent', label: 'Sent' },
  { key: 'plans', label: 'Plans & Subs' },
];

export function ActivityFilters({ activeFilter, onChangeFilter }: ActivityFiltersProps) {
  return (
    <View className="mb-3">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ columnGap: 8 }}
      >
        {FILTERS.map((f) => {
          const isActive = activeFilter === f.key;
          return (
            <Pressable
              key={f.key}
              onPress={() => onChangeFilter(f.key)}
              className={`px-3.5 py-1.5 rounded-full border ${
                isActive
                  ? 'bg-primary/20 border-primary/50'
                  : 'bg-surface/50 border-border/50'
              } active:opacity-80`}
            >
              <Text
                className={`text-xs ${
                  isActive ? 'text-primary font-semibold' : 'text-muted font-medium'
                }`}
              >
                {f.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
