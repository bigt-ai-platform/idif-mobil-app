import React from 'react';
import { View, ViewProps } from 'react-native';

export interface CardProps extends ViewProps {
  children: React.ReactNode;
  /** Additional className classes */
  className?: string;
}

export function Card({ children, className = '', style, ...rest }: CardProps): React.JSX.Element {
  return (
    <View
      className={['bg-surface rounded-card border border-border', className].join(' ')}
      style={style}
      {...rest}
    >
      {children}
    </View>
  );
}
