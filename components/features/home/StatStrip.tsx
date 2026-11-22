import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { Lightbulb, FolderKanban, ListTodo, Megaphone, HandCoins, Bell } from 'lucide-react-native';
import { DashboardSummary } from '@/types/dashboard';
import { useRouter } from 'expo-router';
import { Colors } from '@/constants/theme';

const items = [
  { key: 'publishedProjects', label: 'Projects', Icon: FolderKanban, route: '/(tabs)/projects' },
  { key: 'ideas', label: 'Ideas', Icon: Lightbulb, route: '/(tabs)/publish' },
  { key: 'openTasks', label: 'Tasks', Icon: ListTodo, route: '/tasks' },
  { key: 'campaigns', label: 'Campaigns', Icon: Megaphone, route: '/(tabs)/funding' },
  { key: 'investments', label: 'Invested', Icon: HandCoins, route: '/(tabs)/funding' },
  { key: 'notifications', label: 'Alerts', Icon: Bell, route: '/notifications' },
] as const;

export function StatStrip({ summary }: { summary?: DashboardSummary }): React.JSX.Element | null {
  const router = useRouter();
  if (!summary) return null;

  return (
    <View className="flex-row flex-wrap" style={{ gap: 10 }}>
      {items.map(({ key, label, Icon, route }) => (
        <Pressable
          key={key}
          onPress={() => router.push(route as any)}
          style={{
            width: '31%',
            minWidth: 96,
            paddingVertical: 12,
            paddingHorizontal: 12,
            borderRadius: 12,
            backgroundColor: Colors.surfaceHigh,
          }}
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${summary[key] ?? 0}`}
        >
          <View className="flex-row items-center justify-between" style={{ marginBottom: 6 }}>
            <Text
              numberOfLines={1}
              style={{
                color: Colors.outline,
                fontFamily: 'Inter_500Medium',
                fontSize: 12,
                flex: 1,
              }}
            >
              {label}
            </Text>
            <Icon size={14} color={Colors.primary} strokeWidth={2} />
          </View>
          <Text
            style={{
              color: Colors.text,
              fontFamily: 'PlusJakartaSans_600SemiBold',
              fontSize: 22,
              lineHeight: 28,
            }}
          >
            {summary[key] ?? 0}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
