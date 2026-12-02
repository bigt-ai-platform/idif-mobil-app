import { T } from '@/components/ui/T';
import React from 'react';
import { View, Text, Pressable } from 'react-native';

interface BillingPeriodSwitchProps {
  billing?: 'monthly' | 'yearly';
  onChangeBilling?: (billing: 'monthly' | 'yearly') => void;
  value?: 'monthly' | 'yearly';
  onChange?: (billing: 'monthly' | 'yearly') => void;
}

export function BillingPeriodSwitch({
  billing,
  onChangeBilling,
  value,
  onChange,
}: BillingPeriodSwitchProps) {
  const currentBilling = billing ?? value ?? 'monthly';
  const isYearly = currentBilling === 'yearly';

  const handleChange = (next: 'monthly' | 'yearly') => {
    onChangeBilling?.(next);
    onChange?.(next);
  };

  return (
    <View className="flex-row items-center justify-between p-1.5 rounded-xl bg-surface border border-border/70 mb-5">
      <Pressable
        onPress={() => handleChange('monthly')}
        className={`flex-1 py-2 rounded-lg items-center justify-center ${
          !isYearly ? 'bg-background border border-border/50' : 'bg-transparent'
        }`}
      >
        <Text
          className={`text-xs font-semibold ${
            !isYearly ? 'text-primary' : 'text-muted'
          }`}
        ><T k="auto.faff578fdb">{"Monthly billing"}</T></Text>
      </Pressable>

      <Pressable
        onPress={() => handleChange('yearly')}
        className={`flex-1 py-2 rounded-lg items-center justify-center flex-row gap-1.5 ${
          isYearly ? 'bg-background border border-border/50' : 'bg-transparent'
        }`}
      >
        <Text
          className={`text-xs font-semibold ${
            isYearly ? 'text-primary' : 'text-muted'
          }`}
        ><T k="auto.fc768ee2e5">{"Yearly billing"}</T></Text>
        <View className="px-1.5 py-0.5 rounded-full bg-primary/20">
          <Text className="text-[10px] text-primary font-semibold"><T k="auto.efd94058fb">{"Save 10%"}</T></Text>
        </View>
      </Pressable>
    </View>
  );
}
