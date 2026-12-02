import { T } from '@/components/ui/T';
import React from 'react';
import { Pressable, Text, View, Image } from 'react-native';
import type { PublishDraft } from '@/types/publish';
import { getVisibilityLabel } from '@/store/publishStore';
import { Lock, Gavel, EyeOff, Archive } from 'lucide-react-native';

export interface ReviewSummaryProps {
  draft: PublishDraft;
  onEdit: (step: 'details' | 'protection' | 'files') => void;
}

export function ReviewSummary({ draft, onEdit }: ReviewSummaryProps): React.JSX.Element {
  return (
    <View style={{ width: '100%', backgroundColor: '#1E1B16', borderRadius: 12, padding: 16, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 4, elevation: 2, marginBottom: 16, gap: 16 }}>
      
      <View style={{ flexDirection: 'column', gap: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,187,57,0.1)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 }}>
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#FFBB39' }} />
            <Text style={{ color: '#FFBB39', fontFamily: 'Inter_600SemiBold', fontSize: 12 }}>
              {draft.category || 'Category'}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Lock size={12} color="#FFBB39" />
            <Text style={{ color: '#D5C4AE', fontFamily: 'Inter_600SemiBold', fontSize: 10 }}><T k="auto.37da2d5741">{"Digest Signed"}</T></Text>
          </View>
        </View>
        <Text style={{ color: '#E9E1D8', fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 20, lineHeight: 26, paddingTop: 4 }}>
          {draft.title || 'Untitled Project'}
        </Text>
      </View>

      <View style={{ flexDirection: 'column', gap: 8, paddingTop: 8, backgroundColor: '#231F1A', borderRadius: 8, padding: 8 }}>
        <Pressable onPress={() => onEdit('protection')} style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Gavel size={16} color="#D5C4AE" />
            <Text style={{ color: '#D5C4AE', fontFamily: 'Inter_600SemiBold', fontSize: 12 }}><T k="auto.fb001b2c29">{"Framework"}</T></Text>
          </View>
          <Text style={{ color: '#E9E1D8', fontFamily: 'Inter_600SemiBold', fontSize: 14, textAlign: 'right' }}>
            {draft.protection ? (draft.protection === 'patent' ? 'Patent Prior Art (WIPO)' : draft.protection.replace('-', ' ')) : 'None'}
          </Text>
        </Pressable>
        <Pressable onPress={() => onEdit('details')} style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <EyeOff size={16} color="#D5C4AE" />
            <Text style={{ color: '#D5C4AE', fontFamily: 'Inter_600SemiBold', fontSize: 12 }}><T k="auto.7d9ff4f0de">{"Visibility"}</T></Text>
          </View>
          <Text style={{ color: '#E9E1D8', fontFamily: 'Inter_600SemiBold', fontSize: 14, textAlign: 'right' }}>
            {getVisibilityLabel(draft.visibility)} (metadata only)
          </Text>
        </Pressable>
        <Pressable onPress={() => onEdit('files')} style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Archive size={16} color="#D5C4AE" />
            <Text style={{ color: '#D5C4AE', fontFamily: 'Inter_600SemiBold', fontSize: 12 }}><T k="auto.c30415eacc">{"Payload"}</T></Text>
          </View>
          <Text style={{ color: '#E9E1D8', fontFamily: 'Inter_600SemiBold', fontSize: 14, textAlign: 'right' }}>
            {draft.files.length} file(s) ({draft.files.reduce((sum, file) => sum + file.sizeBytes, 0) / (1024 * 1024) > 0 ? `${(draft.files.reduce((sum, file) => sum + file.sizeBytes, 0) / (1024 * 1024)).toFixed(1)} MB` : `${draft.files.reduce((sum, file) => sum + file.sizeBytes, 0)} B`})
          </Text>
        </Pressable>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}><Text style={{ color: '#D5C4AE', fontFamily: 'Inter_600SemiBold', fontSize: 12 }}><T k="legal.license">{"License"}</T></Text><Text style={{ color: '#E9E1D8', fontFamily: 'Inter_600SemiBold', fontSize: 13, textAlign: 'right' }}>{draft.license}</Text></View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}><Text style={{ color: '#D5C4AE', fontFamily: 'Inter_600SemiBold', fontSize: 12 }}><T k="auto.f5c46b8a7a">{"Jurisdictions"}</T></Text><Text style={{ color: '#E9E1D8', fontFamily: 'Inter_600SemiBold', fontSize: 13, textAlign: 'right', flex: 1 }}>{draft.jurisdictions.join(', ') || 'None selected'}</Text></View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}><Text style={{ color: '#D5C4AE', fontFamily: 'Inter_600SemiBold', fontSize: 12 }}><T k="auto.c836e1282f">{"Co-authors"}</T></Text><Text style={{ color: '#E9E1D8', fontFamily: 'Inter_600SemiBold', fontSize: 13, textAlign: 'right', flex: 1 }}>{draft.coAuthors.join(', ') || 'None'}</Text></View>
        {draft.timestampOnly ? <Text style={{ color: '#FFBB39', fontFamily: 'Inter_600SemiBold', fontSize: 12 }}><T k="auto.012eebd96d">{"Timestamp only · stored as copyright with timestampOnly=true"}</T></Text> : null}
      </View>
    </View>
  );
}
