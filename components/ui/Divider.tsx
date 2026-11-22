import React from 'react';
import { View } from 'react-native';
import { Colors } from '@/constants/theme';

export interface DividerProps {
  vertical?: boolean;
  className?: string;
}

export function Divider({ vertical = false, className = '' }: DividerProps): React.JSX.Element {
  return (
    <View
      className={[
        vertical ? 'w-px h-full' : 'h-px w-full',
        'bg-border',
        className,
      ].join(' ')}
    />
  );
}
