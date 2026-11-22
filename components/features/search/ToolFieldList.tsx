/**
 * components/features/search/ToolFieldList.tsx
 * Renders the exact fields that will be filled by an AI tool proposal.
 */

import React from 'react';
import { View, Text } from 'react-native';

interface ToolFieldListProps {
  fields: Record<string, any>;
}

export function ToolFieldList({ fields }: ToolFieldListProps): React.JSX.Element {
  const entries = Object.entries(fields);

  return (
    <View className="rounded-xl bg-background/80 border border-border/40 p-3 my-2.5 gap-y-2">
      {entries.map(([key, val]) => {
        const displayVal = Array.isArray(val)
          ? val.join(', ')
          : typeof val === 'object'
            ? JSON.stringify(val)
            : String(val);

        return (
          <View key={key} className="flex-row items-start justify-between gap-x-2">
            <Text className="text-xs text-muted font-medium capitalize shrink-0 w-24">
              {key}:
            </Text>
            <Text className="text-xs text-text flex-1 font-mono" numberOfLines={2}>
              {displayVal}
            </Text>
          </View>
        );
      })}
    </View>
  );
}
