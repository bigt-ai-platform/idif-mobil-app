import { T } from '@/components/ui/T';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Check, FileText, X } from 'lucide-react-native';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { formatFileSize } from '@/services/publishService';
import type { DraftFile } from '@/types/publish';

function getFileType(file: DraftFile): string {
  const extension = file.name.split('.').pop()?.toUpperCase();
  if (extension && extension.length <= 6) return extension;
  return file.mimeType.split('/').pop()?.toUpperCase() || 'FILE';
}

export interface FileRowProps {
  file: DraftFile;
  onRemove: (id: string) => void;
  onRetry?: (id: string) => void;
}

export function FileRow({ file, onRemove, onRetry }: FileRowProps): React.JSX.Element {
  return (
    <View
        style={{
        gap: 12,
        padding: 12,
        borderRadius: 12,
        backgroundColor: '#231F1A',
        borderWidth: 1,
        borderColor: 'rgba(157,143,122,0.2)',
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ width: 44, height: 44, borderRadius: 9, backgroundColor: '#2D2924', alignItems: 'center', justifyContent: 'center' }}>
          <FileText size={16} color="#E9E1D8" />
        </View>

        <View style={{ flex: 1, minWidth: 0 }}>
          <Text numberOfLines={1} style={{ color: '#E9E1D8', fontFamily: 'Inter_500Medium', fontSize: 13 }}>
            {file.name}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }}>
            <Text style={{ color: '#D5C4AE', fontFamily: 'Inter_400Regular', fontSize: 11 }}>
              {formatFileSize(file.sizeBytes)}
            </Text>
            <View style={{ paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, backgroundColor: '#2D2924' }}>
              <Text style={{ color: '#E9E1D8', fontFamily: 'Inter_600SemiBold', fontSize: 9 }}>
                {getFileType(file)}
              </Text>
            </View>
          </View>
        </View>

        <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${file.name}`} onPress={() => onRemove(file.id)} hitSlop={8}>
          <X size={16} color="#D5C4AE" />
        </Pressable>
      </View>

      {file.status !== 'done' ? (
        <View style={{ gap: 6 }}>
          <ProgressBar progress={file.progress} height={6} color="#FFBB39" trackColor="#38342E" animated />
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={{ color: '#D5C4AE', fontFamily: 'Inter_400Regular', fontSize: 11 }}>
              {file.status === 'uploading' ? 'Uploading...' : file.error || 'Processing'}
            </Text>
            {file.status === 'failed' && onRetry ? (
              <Pressable onPress={() => onRetry(file.id)} accessibilityRole="button" accessibilityLabel={`Retry upload for ${file.name}`}>
                <Text style={{ color: '#FFBB39', fontFamily: 'Inter_600SemiBold', fontSize: 11 }}><T k="common.retry">{"Retry"}</T></Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Check size={14} color="#61DE97" />
            <Text style={{ color: '#61DE97', fontFamily: 'Inter_600SemiBold', fontSize: 11 }}><T k="auto.bff0976e30">{"Encrypted & Ready"}</T></Text>
          </View>
          <Text style={{ color: '#D5C4AE', fontFamily: 'Inter_400Regular', fontSize: 11 }}>{file.progress}%</Text>
        </View>
      )}
    </View>
  );
}
