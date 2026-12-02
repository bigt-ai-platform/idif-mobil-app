import { T } from '@/components/ui/T';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { CloudUpload, FileText, Image, Video, Code2 } from 'lucide-react-native';

export interface FilePickerAreaProps {
  onPickDocument: () => void;
  onPickImage: () => void;
  onPickVideo: () => void;
  onPickCode: () => void;
}

export function FilePickerArea({ onPickDocument, onPickImage, onPickVideo, onPickCode }: FilePickerAreaProps): React.JSX.Element {
  return (
    <View style={{ gap: 14 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Tap to browse or choose project files"
        onPress={onPickDocument}
        style={{
          minHeight: 220,
          borderRadius: 16,
          borderWidth: 1,
          borderColor: 'rgba(157,143,122,0.38)',
          borderStyle: 'dashed',
          backgroundColor: '#1E1B16',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 20,
        }}
      >
        <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: '#2D2924', alignItems: 'center', justifyContent: 'center', marginBottom: 14 }}>
          <CloudUpload size={30} color="#FFBB39" />
        </View>
        <Text style={{ color: '#E9E1D8', fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 16, textAlign: 'center' }}><T k="auto.ba652633d7">{"Tap to browse or choose files"}</T></Text>
        <Text style={{ color: '#D5C4AE', fontFamily: 'Inter_400Regular', fontSize: 12, marginTop: 6, textAlign: 'center' }}><T k="auto.3548869a87">{"Up to 10 files • Max 100 MB each • Hashed locally before upload"}</T></Text>
        <Text style={{ color: '#E0A01B', fontFamily: 'Inter_500Medium', fontSize: 11, marginTop: 6, textAlign: 'center' }}><T k="auto.eb103ced71">{"Files are not encrypted client-side. Do not upload confidential material."}</T></Text>
        <View style={{ minHeight: 40, paddingHorizontal: 16, borderRadius: 9, backgroundColor: '#38342E', alignItems: 'center', justifyContent: 'center', marginTop: 14 }}>
          <Text style={{ color: '#E9E1D8', fontFamily: 'Inter_600SemiBold', fontSize: 12 }}><T k="auto.91b808bea3">{"Browse Files"}</T></Text>
        </View>
      </Pressable>

      <View style={{ flexDirection: 'row', gap: 7 }}>
        <ActionChip icon={<FileText size={14} color="#FE581B" />} label="Document" detail="PDF/DOCX" onPress={onPickDocument} />
        <ActionChip icon={<Image size={14} color="#61DE97" />} label="Image" detail="PNG/JPG" onPress={onPickImage} />
        <ActionChip icon={<Video size={14} color="#FFB59E" />} label="Video" detail="MP4/MOV" onPress={onPickVideo} />
        <ActionChip icon={<Code2 size={14} color="#FFBB39" />} label="Code" detail="ZIP/GIT" onPress={onPickCode} />
      </View>
    </View>
  );
}

function ActionChip({ icon, label, detail, onPress }: { icon: React.ReactNode; label: string; detail: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={{
        flex: 1,
        minWidth: 0,
        minHeight: 44,
        borderRadius: 999,
        paddingHorizontal: 5,
        backgroundColor: '#2D2924',
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'row',
        gap: 4,
      }}
    >
      {icon}
      <Text numberOfLines={1} style={{ color: '#E9E1D8', fontFamily: 'Inter_500Medium', fontSize: 9, flexShrink: 1 }}>
        {label} <Text style={{ color: '#9D8F7A' }}>({detail})</Text>
      </Text>
    </Pressable>
  );
}
