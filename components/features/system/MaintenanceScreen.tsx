/**
 * components/features/system/MaintenanceScreen.tsx
 * Full-screen blocking view shown when backend or network services are under maintenance.
 */

import React, { useState } from 'react';
import { View, Text } from 'react-native';
import { Wrench } from 'lucide-react-native';
import { Button } from '@/components/ui/Button';
import { useT } from '@/hooks/useT';

interface MaintenanceScreenProps {
  onRetry?: () => Promise<void> | void;
}

export function MaintenanceScreen({ onRetry }: MaintenanceScreenProps) {
  const { t } = useT();
  const [retrying, setRetrying] = useState(false);

  const handleRetry = async () => {
    setRetrying(true);
    try {
      await onRetry?.();
    } finally {
      setRetrying(false);
    }
  };

  return (
    <View className="flex-1 bg-stone-950 items-center justify-center px-6">
      <View className="w-16 h-16 rounded-full bg-amber-500/10 border border-amber-500/20 items-center justify-center mb-6">
        <Wrench size={28} color="#FFBB39" />
      </View>

      <Text className="text-white text-xl font-bold text-center mb-3">
        {t('maintenance.title', 'Under maintenance')}
      </Text>

      <Text className="text-stone-400 text-sm text-center leading-6 mb-8">
        {t(
          'maintenance.body',
          "We'll be back shortly. Please try again in a few minutes."
        )}
      </Text>

      <Button
        label={t('maintenance.retry', 'Try again')}
        onPress={handleRetry}
        loading={retrying}
        className="w-full"
      />
    </View>
  );
}
