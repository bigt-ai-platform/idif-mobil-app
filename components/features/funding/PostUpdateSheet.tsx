import { T } from '@/components/ui/T';
import React, { useState } from 'react';
import { View, Text, Modal, TextInput, TouchableOpacity } from 'react-native';
import { campaignService } from '@/services/campaignService';
import { useAuthStore } from '@/store/authStore';

export interface PostUpdateSheetProps {
  campaignId: string;
  visible: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function PostUpdateSheet({
  campaignId,
  visible,
  onClose,
  onSuccess,
}: PostUpdateSheetProps): React.JSX.Element {
  const activeDid = useAuthStore((s) => s.activeDid);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!title.trim() || !body.trim() || loading) return;
    setLoading(true);
    try {
      await campaignService.postUpdate({ campaignId, title, body }, activeDid);
      setTitle('');
      setBody('');
      onSuccess?.();
      onClose();
    } catch {
      // handled
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-black/75">
        <View className="bg-stone-900 border-t border-stone-800 rounded-t-3xl p-5 pb-8">
          <View className="w-12 h-1 bg-stone-700 rounded-full self-center mb-4" />
          <Text className="text-xl font-bold text-white mb-1"><T k="auto.cf0bc24c58">{"Post Campaign Update"}</T></Text>
          <Text className="text-xs text-stone-400 mb-4"><T k="auto.9c7f9d5fca">{"Updates will notify all verified project backers on-chain."}</T></Text>

          <Text className="text-xs font-semibold text-stone-300 mb-1"><T k="auto.2f4023998a">{"Update Title"}</T></Text>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="e.g. Prototype stress testing complete"
            placeholderTextColor="#78716C"
            className="bg-stone-950 border border-stone-800 text-white rounded-xl px-4 py-3 mb-3 text-sm"
          />

          <Text className="text-xs font-semibold text-stone-300 mb-1"><T k="auto.9a330d2a3f">{"Update Body"}</T></Text>
          <TextInput
            value={body}
            onChangeText={setBody}
            placeholder="Write your update details..."
            placeholderTextColor="#78716C"
            multiline
            numberOfLines={4}
            textAlignVertical="top"
            className="bg-stone-950 border border-stone-800 text-white rounded-xl px-4 py-3 mb-5 text-sm min-h-[100px]"
          />

          <View className="flex-row gap-3">
            <TouchableOpacity
              onPress={onClose}
              disabled={loading}
              className="flex-1 bg-stone-800 rounded-xl py-3.5 items-center justify-center min-h-[44px]"
            >
              <Text className="text-sm font-semibold text-stone-300"><T k="common.cancel">{"Cancel"}</T></Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleSubmit}
              disabled={loading || !title.trim() || !body.trim()}
              className={`flex-1 rounded-xl py-3.5 items-center justify-center min-h-[44px] ${
                !title.trim() || !body.trim() ? 'bg-amber-500/40' : 'bg-amber-500'
              }`}
            >
              <Text className="text-sm font-bold text-stone-950">
                {loading ? 'Posting...' : 'Publish Update'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}
