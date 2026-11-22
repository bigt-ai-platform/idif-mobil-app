import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Icon } from '../../ui/Icon';
import { ChevronDown, ChevronUp } from 'lucide-react-native';

interface FaqItemProps {
  question: string;
  answer: string;
  isOpen: boolean;
  onToggle: () => void;
}

export function FaqItem({ question, answer, isOpen, onToggle }: FaqItemProps) {
  return (
    <View className="mb-2.5 rounded-2xl bg-[#25211B] border border-[#35302A] overflow-hidden">
      <TouchableOpacity
        onPress={onToggle}
        className="p-4 flex-row items-center justify-between active:bg-[#1D1A16]"
      >
        <Text className="text-white text-sm font-semibold flex-1 pr-3">
          {question}
        </Text>
        <Icon icon={isOpen ? ChevronUp : ChevronDown} size={16} color="#A39B8F" />
      </TouchableOpacity>

      {isOpen && (
        <View className="px-4 pb-4 pt-1 border-t border-[#35302A]">
          <Text className="text-[#D3CBBF] text-xs leading-5">
            {answer}
          </Text>
        </View>
      )}
    </View>
  );
}
