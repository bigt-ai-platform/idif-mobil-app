import { T } from '@/components/ui/T';
import React from 'react';
import { View, Text } from 'react-native';
import { History, ShieldCheck, UserPlus, Wallet } from 'lucide-react-native';
import { ActivityItem } from '@/types/dashboard';
import { Colors } from '@/constants/theme';

const activityStyles = {
  verified: { Icon: ShieldCheck, color: Colors.success, backgroundColor: 'rgba(97,222,151,0.15)' },
  invited: { Icon: UserPlus, color: Colors.primary, backgroundColor: 'rgba(255,187,57,0.15)' },
  funded: { Icon: Wallet, color: Colors.secondarySoft, backgroundColor: 'rgba(254,88,27,0.15)' },
  payment: { Icon: Wallet, color: Colors.primary, backgroundColor: 'rgba(255,187,57,0.15)' },
  pending: { Icon: History, color: Colors.outline, backgroundColor: Colors.surfaceHigh },
};

export function ActivityList({ items }: { items: ActivityItem[] }) {
  if (!items.length) return null;
  return (
    <View style={{ gap: 12 }}>
      <Text
        style={{
          color: Colors.text,
          fontFamily: 'PlusJakartaSans_600SemiBold',
          fontSize: 15,
        }}
      ><T k="auto.72d5617f3f">{"Recent activity"}</T></Text>
      <View
        style={{
          backgroundColor: Colors.surfaceHigh,
          borderRadius: 12,
          padding: 6,
          gap: 2,
        }}
      >
        {items.map((item) => {
          const style = activityStyles[item.type] ?? activityStyles.pending;
          const { Icon, color, backgroundColor } = style;
          return (
            <View
              key={item.id}
              className="flex-row items-start"
              style={{ gap: 12, padding: 10, borderRadius: 10 }}
            >
              <View
                className="items-center justify-center rounded-full"
                style={{ width: 34, height: 34, backgroundColor }}
              >
                <Icon size={16} color={color} />
              </View>
              <View className="flex-1" style={{ minWidth: 0 }}>
                <Text
                  numberOfLines={1}
                  style={{
                    color: Colors.text,
                    fontFamily: 'Inter_500Medium',
                    fontSize: 13,
                    lineHeight: 18,
                  }}
                >
                  {item.title}
                </Text>
                <View
                  className="flex-row items-center justify-between"
                  style={{ gap: 8, marginTop: 2 }}
                >
                  <Text
                    numberOfLines={1}
                    style={{
                      color: Colors.outline,
                      fontFamily: 'Inter_400Regular',
                      fontSize: 12,
                      flex: 1,
                    }}
                  >
                    {item.metadata}
                  </Text>
                  <Text
                    style={{
                      color: Colors.muted,
                      fontFamily: 'Inter_400Regular',
                      fontSize: 12,
                    }}
                  >
                    {item.timestamp}
                  </Text>
                </View>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}
