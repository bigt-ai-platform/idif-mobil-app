import { T } from '@/components/ui/T';
import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { Folder, ChevronRight, Cpu, Microchip, Network, Award } from 'lucide-react-native';
import type { StorageFolder } from '@/types/files';

export interface FolderTileProps {
  folder: StorageFolder;
  onPress: () => void;
  selected?: boolean;
}

const ICONS: Record<string, any> = {
  Cpu,
  Microchip,
  Network,
  Award,
};

const COLORS: Record<string, { bg: string; icon: string }> = {
  amber: { bg: 'rgba(255,187,57,0.12)', icon: '#FFBB39' },
  green: { bg: 'rgba(97,222,151,0.12)', icon: '#61DE97' },
  orange: { bg: 'rgba(254,88,27,0.12)', icon: '#FE581B' },
  rose: { bg: 'rgba(255,180,171,0.12)', icon: '#FFB4AB' },
};

function formatBytes(bytes: number) {
  const mb = bytes / (1024 * 1024);
  if (mb > 1000) return `${(mb / 1024).toFixed(1)} GB`;
  return `${mb.toFixed(0)} MB`;
}

export function FolderTile({ folder, onPress, selected = false }: FolderTileProps): React.JSX.Element {
  const colorObj = COLORS[folder.color] ?? COLORS.amber;
  const IconCmp = ICONS[folder.iconName] ?? Folder;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={({ pressed }) => ({
        width: '100%',
        padding: 14,
        gap: 12,
        backgroundColor: selected
          ? 'rgba(255,187,57,0.08)'
          : pressed
          ? '#231F1A'
          : '#1C1914',
        borderRadius: 16,
        borderWidth: 1.5,
        borderColor: selected ? '#FFBB39' : '#2D2820',
      })}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ width: 42, height: 42, borderRadius: 12, backgroundColor: colorObj.bg, alignItems: 'center', justifyContent: 'center' }}>
          <IconCmp size={22} color={colorObj.icon} />
        </View>
        {selected ? (
          <View style={{ backgroundColor: 'rgba(255,187,57,0.2)', paddingHorizontal: 7, paddingVertical: 2.5, borderRadius: 6 }}>
            <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 10, color: '#FFBB39' }}><T k="collaboration.active">{"Active"}</T></Text>
          </View>
        ) : null}
      </View>
      <View style={{ gap: 3 }}>
        <Text numberOfLines={1} style={{ fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 14, color: '#E9E1D8' }}>
          {folder.name}
        </Text>
        <Text numberOfLines={1} style={{ fontFamily: 'Inter_400Regular', fontSize: 11, color: '#9D8F7A' }}>
          {folder.itemCount} files • {formatBytes(folder.sizeBytes)}
        </Text>
      </View>
    </Pressable>
  );
}
