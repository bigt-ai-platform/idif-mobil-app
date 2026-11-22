import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { FileText, FileImage, FileCode2, FileBox, ShieldCheck, FileArchive } from 'lucide-react-native';
import type { StoredFile, ViewMode } from '@/types/files';

export interface FileTileProps {
  file: StoredFile;
  viewMode: ViewMode;
  onPress: () => void;
}

const EXT_ICONS: Record<string, any> = {
  '.pdf': FileText,
  '.png': FileImage,
  '.jpg': FileImage,
  '.bin': FileArchive,
  '.dwg': FileBox,
  '.step': FileBox,
  '.circom': FileCode2,
};

function formatBytes(bytes: number) {
  const mb = bytes / (1024 * 1024);
  if (mb < 1) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${mb.toFixed(1)} MB`;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

const STATUS_CONFIG: Record<string, { bg: string; color: string; label: string }> = {
  signed: { bg: 'rgba(97,222,151,0.12)', color: '#61DE97', label: 'Signed' },
  attested: { bg: 'rgba(56,189,248,0.12)', color: '#38BDF8', label: 'Attested' },
  encrypted: { bg: 'rgba(255,187,57,0.12)', color: '#FFBB39', label: 'Encrypted' },
  sealed: { bg: 'rgba(167,139,250,0.12)', color: '#C084FC', label: 'Sealed' },
};

export function FileTile({ file, viewMode, onPress }: FileTileProps): React.JSX.Element {
  const IconCmp = EXT_ICONS[file.extension] ?? FileText;
  const statusCfg = STATUS_CONFIG[file.status] ?? STATUS_CONFIG.sealed;

  if (viewMode === 'grid') {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        style={({ pressed }) => ({
          width: '100%',
          backgroundColor: pressed ? '#241F18' : '#1C1914',
          borderRadius: 16,
          padding: 16,
          gap: 12,
          borderWidth: 1,
          borderColor: '#2D2820',
        })}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: '#26211A', alignItems: 'center', justifyContent: 'center' }}>
            <IconCmp size={24} color="#D5C4AE" />
          </View>
          <View style={{ backgroundColor: statusCfg.bg, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6 }}>
            <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 10, color: statusCfg.color }}>
              {statusCfg.label}
            </Text>
          </View>
        </View>
        <View style={{ gap: 4 }}>
          <Text numberOfLines={2} style={{ fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 14, color: '#E9E1D8', lineHeight: 20 }}>
            {file.name}
          </Text>
          <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 11, color: '#9D8F7A' }}>
            {formatBytes(file.sizeBytes)} • {formatDate(file.uploadedAt)}
          </Text>
        </View>
      </Pressable>
    );
  }

  // list view
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        padding: 14,
        backgroundColor: pressed ? '#241F18' : '#1C1914',
        borderRadius: 16,
        borderWidth: 1,
        borderColor: '#2D2820',
      })}
    >
      <View style={{ width: 42, height: 42, borderRadius: 12, backgroundColor: '#26211A', alignItems: 'center', justifyContent: 'center' }}>
        <IconCmp size={22} color="#D5C4AE" />
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text numberOfLines={1} style={{ fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 14, color: '#E9E1D8', flex: 1, marginRight: 8 }}>
            {file.name}
          </Text>
          <View style={{ backgroundColor: statusCfg.bg, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            {(file.status === 'signed' || file.status === 'attested') && (
              <ShieldCheck size={11} color={statusCfg.color} />
            )}
            <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 10, color: statusCfg.color }}>
              {statusCfg.label}
            </Text>
          </View>
        </View>
        <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 12, color: '#9D8F7A' }}>
          {formatBytes(file.sizeBytes)} • {formatDate(file.uploadedAt)}
        </Text>
      </View>
    </Pressable>
  );
}
