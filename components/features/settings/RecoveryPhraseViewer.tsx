import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Alert } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useT } from '@/hooks/useT';
import { Icon } from '../../ui/Icon';
import { Eye, EyeOff, Copy, Check, ShieldAlert } from 'lucide-react-native';

const MOCK_MNEMONIC = [
  'venture', 'falcon', 'harvest', 'cipher', 'quantum', 'beacon',
  'timber', 'gravity', 'solar', 'lattice', 'orbit', 'matrix'
];

export function RecoveryPhraseViewer() {
  const { t } = useT();
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await Clipboard.setStringAsync(MOCK_MNEMONIC.join(' '));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <View className="p-4 rounded-2xl bg-[#25211B] border border-[#35302A] mb-4">
      <View className="flex-row items-center justify-between mb-3">
        <View className="flex-row items-center gap-2">
          <Icon icon={ShieldAlert} size={18} color="#E0A01B" />
          <Text className="text-white text-sm font-bold">
            {t('settings.recoveryPhrase', 'Secret Recovery Phrase')}
          </Text>
        </View>

        <TouchableOpacity
          onPress={() => setRevealed((v) => !v)}
          className="flex-row items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#1D1A16] border border-[#35302A]"
        >
          <Icon icon={revealed ? EyeOff : Eye} size={14} color="#A39B8F" />
          <Text className="text-[#A39B8F] text-xs font-semibold">
            {revealed ? t('settings.hide', 'Hide') : t('settings.reveal', 'Reveal')}
          </Text>
        </TouchableOpacity>
      </View>

      <View className="p-3 rounded-xl bg-[#1D1A16] border border-[#35302A] mb-3">
        <View className="flex-row flex-wrap gap-2 justify-between">
          {MOCK_MNEMONIC.map((word, index) => (
            <View
              key={index}
              className="w-[30%] py-1.5 px-2 rounded-lg bg-[#25211B] border border-[#35302A] flex-row items-center gap-1.5"
            >
              <Text className="text-[#7A7265] text-[10px] font-mono">{index + 1}.</Text>
              <Text
                className={`text-xs font-mono font-medium ${
                  revealed ? 'text-white' : 'text-stone-600 bg-stone-800 rounded px-1'
                }`}
              >
                {revealed ? word : '••••••'}
              </Text>
            </View>
          ))}
        </View>
      </View>

      <View className="flex-row items-center justify-between">
        <Text className="text-[#7A7265] text-[11px] flex-1 pr-2">
          {t('settings.phraseWarning', 'Never share these 12 words with anyone.')}
        </Text>

        <TouchableOpacity
          onPress={handleCopy}
          className="flex-row items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1D1A16] border border-[#35302A]"
        >
          <Icon icon={copied ? Check : Copy} size={14} color={copied ? '#10B981' : '#A39B8F'} />
          <Text className={`text-xs font-semibold ${copied ? 'text-emerald-400' : 'text-[#A39B8F]'}`}>
            {copied ? t('common.copied', 'Copied') : t('common.copy', 'Copy')}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
