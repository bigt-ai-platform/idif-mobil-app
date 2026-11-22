import React from 'react';
import { Image, View, Text } from 'react-native';

type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export interface AvatarProps {
  uri?: string;
  name: string;
  size?: AvatarSize;
}

const sizeMap: Record<AvatarSize, { container: string; text: string; px: number }> = {
  xs: { container: 'w-7 h-7', text: 'text-caption', px: 28 },
  sm: { container: 'w-9 h-9', text: 'text-caption', px: 36 },
  md: { container: 'w-11 h-11', text: 'text-label', px: 44 },
  lg: { container: 'w-14 h-14', text: 'text-body', px: 56 },
  xl: { container: 'w-20 h-20', text: 'text-heading', px: 80 },
};

/** Derive initials from a display name */
function getInitials(name: string): string {
  return name
    .split(' ')
    .map((w) => w[0] ?? '')
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export function Avatar({ uri, name, size = 'md' }: AvatarProps): React.JSX.Element {
  const { container, text, px } = (size && sizeMap[size]) ? sizeMap[size] : sizeMap.md;
  return (
    <View
      className={[
        container,
        'rounded-badge overflow-hidden bg-border items-center justify-center',
      ].join(' ')}
      accessibilityRole="image"
      accessibilityLabel={name}
    >
      {uri ? (
        <Image
          source={{ uri }}
          style={{ width: px, height: px }}
          resizeMode="cover"
        />
      ) : (
        <Text className={[text, 'text-primary font-semibold'].join(' ')}>
          {getInitials(name)}
        </Text>
      )}
    </View>
  );
}
