import { T } from '@/components/ui/T';
import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { ArrowRight, Coins, Rocket, UsersRound } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { Colors } from '@/constants/theme';

export function ThreeClicksSection() {
  const router = useRouter();

  return (
    <View style={{ gap: 12 }}>
      <Text
        style={{
          color: Colors.text,
          fontFamily: 'PlusJakartaSans_600SemiBold',
          fontSize: 15,
        }}
      ><T k="auto.e47e804262">{"Quick actions"}</T></Text>

      <ShortcutRow
        icon={UsersRound}
        title="Collaborate"
        action="Start"
        steps={['Share project', 'Invite team', 'Set rewards']}
        accent={Colors.primary}
        onPress={() => router.push('/(tabs)/projects')}
      />
      <ShortcutRow
        icon={Coins}
        title="Get funded"
        action="Launch"
        steps={['Choose model', 'Invite backers', 'Verify pledges']}
        accent={Colors.secondary}
        highlighted
        onPress={() => router.push('/funding/create' as any)}
      />
    </View>
  );
}

function ShortcutRow({
  icon: Icon,
  title,
  action,
  steps,
  accent,
  highlighted = false,
  onPress,
}: {
  icon: typeof UsersRound;
  title: string;
  action: string;
  steps: [string, string, string];
  accent: string;
  highlighted?: boolean;
  onPress: () => void;
}): React.JSX.Element {
  return (
    <View
      style={{
        padding: 14,
        borderRadius: 12,
        backgroundColor: Colors.surfaceHigh,
        gap: 12,
      }}
    >
      <View className="flex-row items-center justify-between" style={{ gap: 8 }}>
        <View className="flex-row items-center" style={{ gap: 10, flex: 1 }}>
          <View
            className="items-center justify-center"
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              backgroundColor: `${accent}22`,
            }}
          >
            <Icon size={18} color={accent} />
          </View>
          <Text
            style={{
              color: Colors.text,
              fontFamily: 'PlusJakartaSans_600SemiBold',
              fontSize: 15,
            }}
          >
            {title}
          </Text>
        </View>
        <Pressable
          onPress={onPress}
          accessibilityRole="button"
          accessibilityLabel={action}
          className="flex-row items-center"
          style={{
            gap: 4,
            paddingHorizontal: 12,
            paddingVertical: 8,
            borderRadius: 999,
            backgroundColor: highlighted ? Colors.secondary : Colors.surfaceHighest,
          }}
        >
          <Text
            style={{
              color: highlighted ? Colors.onPrimary : Colors.primary,
              fontFamily: 'Inter_600SemiBold',
              fontSize: 12,
            }}
          >
            {action}
          </Text>
          {highlighted ? (
            <Rocket size={13} color={Colors.onPrimary} />
          ) : (
            <ArrowRight size={13} color={Colors.primary} />
          )}
        </Pressable>
      </View>

      <View
        className="flex-row items-center"
        style={{
          gap: 6,
          paddingHorizontal: 10,
          paddingVertical: 10,
          borderRadius: 8,
          backgroundColor: Colors.surfaceLow,
        }}
      >
        {steps.map((step, index) => (
          <React.Fragment key={step}>
            <Text
              numberOfLines={1}
              style={{
                color: index === steps.length - 1 ? accent : Colors.muted,
                fontFamily: 'Inter_500Medium',
                fontSize: 11,
                flexShrink: 1,
              }}
            >
              {index + 1}. {step}
            </Text>
            {index < steps.length - 1 ? (
              <ArrowRight size={11} color={Colors.outline} />
            ) : null}
          </React.Fragment>
        ))}
      </View>
    </View>
  );
}
