import { T } from '@/components/ui/T';
import React from 'react';
import { View, Text, Pressable } from 'react-native';

export type BillingTab = 'plans' | 'invoices';

interface BillingSegmentsProps {
  activeTab?: BillingTab;
  onChangeTab?: (tab: BillingTab) => void;
  value?: BillingTab;
  onChange?: (tab: BillingTab) => void;
}

export function BillingSegments({
  activeTab,
  onChangeTab,
  value,
  onChange,
}: BillingSegmentsProps) {
  const currentTab = activeTab ?? value ?? 'plans';
  const handleChange = (tab: BillingTab) => {
    onChangeTab?.(tab);
    onChange?.(tab);
  };
  return (
    <View className="flex-row border-b border-border/40 pb-1 mb-5">
      <Pressable
        onPress={() => handleChange('plans')}
        className="mr-6 pb-2 relative"
      >
        <Text
          className={`text-sm font-semibold ${
            currentTab === 'plans' ? 'text-primary' : 'text-muted'
          }`}
        ><T k="billing.plansTab">{"Plans"}</T></Text>
        {currentTab === 'plans' && (
          <View className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" />
        )}
      </Pressable>

      <Pressable
        onPress={() => handleChange('invoices')}
        className="pb-2 relative"
      >
        <Text
          className={`text-sm font-semibold ${
            currentTab === 'invoices' ? 'text-primary' : 'text-muted'
          }`}
        ><T k="billing.invoicesTab">{"Invoices & Requests"}</T></Text>
        {currentTab === 'invoices' && (
          <View className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" />
        )}
      </Pressable>
    </View>
  );
}
