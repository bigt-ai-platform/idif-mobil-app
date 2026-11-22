import React, { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { Check } from 'lucide-react-native';
import { Colors } from '@/constants/theme';
import { Button } from '@/components/ui';
import { RecoveryPhraseGrid } from './RecoveryPhraseGrid';

export interface RegisterConfirmData {
  phraseConfirmed: boolean;
}

export interface Props {
  phrase: string[];
  onSubmit: () => void;
  onBack: () => void;
  loading?: boolean;
  submitLabel?: string;
}

export function RegisterStepConfirm({ phrase, onSubmit, onBack, loading, submitLabel = 'Create Account' }: Props): React.JSX.Element {
  const [confirmed, setConfirmed] = useState(false);

  return (
    <View className="gap-y-6">
      <RecoveryPhraseGrid phrase={phrase} />

      <Pressable
        onPress={() => setConfirmed(!confirmed)}
        className="flex-row items-start gap-x-3"
        accessibilityRole="checkbox"
        accessibilityState={{ checked: confirmed }}
      >
        <View
          className={[
            'w-6 h-6 rounded border items-center justify-center mt-0.5',
            confirmed ? 'bg-primary border-primary' : 'bg-surface border-border',
          ].join(' ')}
        >
          {confirmed && <Check size={14} color={Colors.background} strokeWidth={3} />}
        </View>
        <Text className="flex-1 text-body text-text leading-snug">
          I have saved and securely backed up my 12-word recovery phrase in an offline location.
        </Text>
      </Pressable>

      <View className="gap-y-3 mt-2">
        <Button
          label={submitLabel}
          onPress={onSubmit}
          loading={loading}
          disabled={!confirmed}
          fullWidth
        />
        <Button
          label="Back"
          onPress={onBack}
          variant="ghost"
          disabled={loading}
          fullWidth
        />
      </View>
    </View>
  );
}
