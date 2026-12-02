import { T } from '@/components/ui/T';
import React from 'react';
import { Text, View } from 'react-native';
import { FileRow } from './FileRow';
import type { DraftFile } from '@/types/publish';

export interface FileListProps {
  files: DraftFile[];
  onRemove: (id: string) => void;
  onRetry?: (id: string) => void;
}

export function FileList({ files, onRemove, onRetry }: FileListProps): React.JSX.Element {
  if (!files.length) {
    return (
      <View style={{ paddingVertical: 12 }}>
        <Text style={{ color: '#D5C4AE', fontFamily: 'Inter_400Regular', fontSize: 12, textAlign: 'center' }}><T k="auto.79b51fa302">{"No files added yet."}</T></Text>
      </View>
    );
  }

  return (
    <View style={{ gap: 12 }}>
      {files.map((file) => (
        <FileRow key={file.id} file={file} onRemove={onRemove} onRetry={onRetry} />
      ))}
    </View>
  );
}
