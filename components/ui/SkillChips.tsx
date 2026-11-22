import React from 'react';
import { View, Text } from 'react-native';

export interface SkillChipsProps {
  skills: string[];
  maxCount?: number;
  size?: 'sm' | 'md';
}

export function SkillChips({ skills, maxCount, size = 'sm' }: SkillChipsProps): React.JSX.Element {
  const visible = maxCount ? skills.slice(0, maxCount) : skills;
  const remaining = maxCount ? Math.max(0, skills.length - maxCount) : 0;
  const pad = size === 'sm' ? 'px-2 py-0.5' : 'px-2.5 py-1';
  const textStyle = size === 'sm' ? 'text-[11px]' : 'text-xs';

  return (
    <View className="flex-row flex-wrap items-center gap-1.5">
      {visible.map((skill, idx) => (
        <View
          key={`${skill}-${idx}`}
          className={`rounded-md bg-surface-variant border border-border/60 ${pad}`}
        >
          <Text className={`${textStyle} text-on-surface-variant`}>{skill}</Text>
        </View>
      ))}
      {remaining > 0 && (
        <View className={`rounded-md bg-surface-container-high ${pad}`}>
          <Text className={`${textStyle} text-muted font-medium`}>+{remaining}</Text>
        </View>
      )}
    </View>
  );
}
