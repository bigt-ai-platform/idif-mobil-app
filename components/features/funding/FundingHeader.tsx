import { T } from '@/components/ui/T';
import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useT } from '@/hooks/useT';

export type FundingTab = 'discover' | 'my-campaigns' | 'my-investments';

export interface FundingHeaderProps {
  activeTab: FundingTab;
  onTabChange: (tab: FundingTab) => void;
  campaignsCount?: number;
  investmentsCount?: number;
}

export function FundingHeader({
  activeTab,
  onTabChange,
  campaignsCount = 0,
  investmentsCount = 0,
}: FundingHeaderProps): React.JSX.Element {
  const { t } = useT();

  const tabs: Array<{ id: FundingTab; label: string; count?: number }> = [
    { id: 'discover', label: t('funding.discover', 'Discover') },
    { id: 'my-campaigns', label: t('funding.myCampaigns', 'My campaigns'), count: campaignsCount },
    { id: 'my-investments', label: t('funding.myInvestments', 'My investments'), count: investmentsCount },
  ];

  return (
    <View className="pt-2 pb-3 px-4 bg-stone-950 border-b border-stone-800">
      <View className="flex-row items-center justify-between mb-3">
        <View>
          <Text className="text-2xl font-bold text-white tracking-tight">
            {t('funding.title', 'Funding')}
          </Text>
          <Text className="text-xs text-stone-400"><T k="auto.6b7310456e">{"IDIF Vault & Capital Discovery"}</T></Text>
        </View>
        <View className="flex-row items-center gap-1.5 px-2.5 py-1 rounded-full bg-stone-900 border border-stone-800">
          <View className="w-2 h-2 rounded-full bg-emerald-400" />
          <Text className="text-[11px] font-medium text-stone-300"><T k="auto.e24c499deb">{"Live Ledger"}</T></Text>
        </View>
      </View>

      <View className="flex-row gap-2 bg-stone-900 p-1 rounded-xl">
        {tabs.map((tab) => {
          const isSelected = activeTab === tab.id;
          return (
            <TouchableOpacity
              key={tab.id}
              onPress={() => onTabChange(tab.id)}
              className={`flex-1 py-2 px-1 rounded-lg items-center justify-center min-h-[44px] ${
                isSelected ? 'bg-amber-500' : 'bg-transparent'
              }`}
              accessibilityRole="tab"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={tab.label}
            >
              <Text
                className={`text-xs font-semibold ${
                  isSelected ? 'text-stone-950' : 'text-stone-300'
                }`}
                numberOfLines={1}
              >
                {tab.label} {tab.count !== undefined && tab.count > 0 ? `(${tab.count})` : ''}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}
