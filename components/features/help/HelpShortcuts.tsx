import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useT } from '@/hooks/useT';
import { Icon } from '../../ui/Icon';
import { ShieldCheck, MessageSquare, FileText } from 'lucide-react-native';

interface HelpShortcutsProps {
  onOpenFeedback: () => void;
  onOpenDocs: () => void;
}

export function HelpShortcuts({ onOpenFeedback, onOpenDocs }: HelpShortcutsProps) {
  const { t } = useT();

  return (
    <View className="flex-row gap-3 mb-6">
      <TouchableOpacity
        onPress={onOpenDocs}
        className="flex-1 p-3.5 rounded-2xl bg-[#25211B] border border-[#35302A] items-center active:bg-[#1D1A16]"
      >
        <View className="w-10 h-10 rounded-full bg-amber-500/10 items-center justify-center mb-2">
          <Icon icon={FileText} size={20} color="#E0A01B" />
        </View>
        <Text className="text-white text-xs font-bold text-center">
          {t('help.docs', 'Documentation')}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={onOpenFeedback}
        className="flex-1 p-3.5 rounded-2xl bg-[#25211B] border border-[#35302A] items-center active:bg-[#1D1A16]"
      >
        <View className="w-10 h-10 rounded-full bg-amber-500/10 items-center justify-center mb-2">
          <Icon icon={MessageSquare} size={20} color="#E0A01B" />
        </View>
        <Text className="text-white text-xs font-bold text-center">
          {t('help.sendFeedback', 'Feedback')}
        </Text>
      </TouchableOpacity>
    </View>
  );
}
