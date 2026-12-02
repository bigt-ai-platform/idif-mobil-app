import { T } from '@/components/ui/T';
import React from 'react';
import { View, Text } from 'react-native';
import Svg, { Circle, Ellipse, Line, Path, Defs, LinearGradient, Stop } from 'react-native-svg';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { Colors } from '@/constants/theme';

export type SlideKey = 'publish' | 'protect' | 'collaborate';

export interface OnboardingSlideProps {
  slideKey: SlideKey;
  title: string;
  subtitle: string;
  pillar: string;
}

/** Slide 1 illustration — spinning dashed ring + shield with hash strip */
function PublishIllustration(): React.JSX.Element {
  const rotation = useSharedValue(0);
  const spinStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  React.useEffect(() => {
    rotation.value = withRepeat(withTiming(360, { duration: 24000 }), -1, false);
  }, []);

  return (
    <View className="w-36 h-36 items-center justify-center">
      {/* Spinning dashed ring */}
      <Animated.View style={[spinStyle, { position: 'absolute', width: 144, height: 144 }]}>
        <Svg width={144} height={144} viewBox="0 0 100 100">
          <Circle
            cx={50}
            cy={50}
            r={46}
            fill="none"
            stroke={Colors.primary}
            strokeWidth={2}
            strokeDasharray="6 6"
            opacity={0.3}
          />
        </Svg>
      </Animated.View>
      {/* Inner core */}
      <View
        className="w-24 h-24 rounded-badge items-center justify-center"
        style={{ backgroundColor: '#1e1b16' }}
      >
        <Svg width={44} height={44} viewBox="0 0 24 24" fill="none">
          <Path
            d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"
            stroke={Colors.primary}
            strokeWidth={1.75}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Path
            d="m9 12 2 2 4-4"
            stroke={Colors.primary}
            strokeWidth={1.75}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      </View>
    </View>
  );
}

/** Slide 2 illustration — globe with orbit rings and jurisdiction nodes */
function ProtectIllustration(): React.JSX.Element {
  return (
    <View className="w-40 h-40 items-center justify-center">
      <Svg width={160} height={160} viewBox="0 0 100 100">
        <Circle cx={50} cy={50} r={42} fill="none" stroke={Colors.muted} strokeWidth={1.5} strokeDasharray="3 3" opacity={0.3} />
        <Ellipse cx={50} cy={50} rx={46} ry={18} fill="none" stroke={Colors.muted} strokeWidth={1.2} opacity={0.2} />
        <Circle cx={50} cy={50} r={20} fill="#231f1a" />
        <Circle cx={50} cy={50} r={20} fill="none" stroke={Colors.primary} strokeWidth={1.5} opacity={0.4} />
      </Svg>
      
    </View>
  );
}

/** Slide 3 illustration — collaborator avatars + progress bar */
function CollaborateIllustration(): React.JSX.Element {
  return (
    <View className="w-full items-center gap-y-3">
      {/* Overlapping avatars */}
      <View className="flex-row" style={{ marginLeft: -8 }}>
        {['JD', 'AK', 'MR', '+4'].map((label, i) => (
          <View
            key={i}
            className="w-11 h-11 rounded-badge border-2 border-surface items-center justify-center"
            style={{
              marginLeft: i === 0 ? 0 : -12,
              backgroundColor: i === 0 ? '#38342e' : i === 1 ? Colors.primary : i === 2 ? '#231f1a' : '#1e1b16',
              zIndex: 4 - i,
            }}
          >
            <Text
              className="font-semibold"
              style={{
                fontSize: 11,
                color: i === 1 ? Colors.background : Colors.text,
              }}
            >
              {label}
            </Text>
          </View>
        ))}
      </View>
      {/* Funding bar */}
      <View className="w-full bg-border rounded-lg p-3 gap-y-2">
        <View className="flex-row justify-between">
          <Text className="text-caption text-text font-semibold"><T k="auto.d88626b626">{"Project funding"}</T></Text>
          <Text className="text-caption text-primary font-semibold"><T k="auth.stepActive">{"In progress"}</T></Text>
        </View>
        <View className="w-full h-2 rounded-badge overflow-hidden bg-background">
          <View
            className="h-full rounded-badge bg-primary"
            style={{ width: '82%' }}
          />
        </View>
        <View className="flex-row justify-between">
          <Text className="text-caption text-muted"><T k="auto.e7bdefe8f8">{"Milestones"}</T></Text>
          <Text className="text-caption text-muted"><T k="auth.stepActive">{"In progress"}</T></Text>
        </View>
      </View>
    </View>
  );
}

export function OnboardingSlide({
  slideKey,
  title,
  subtitle,
  pillar,
}: OnboardingSlideProps): React.JSX.Element {
  return (
    <View className="w-full items-center">
      {/* Illustration card */}
      <View
        className="w-full rounded-xl p-4 items-center justify-between overflow-hidden shadow-xl"
        style={{
          backgroundColor: '#231f1a',
          aspectRatio: 1,
          maxHeight: 300,
        }}
      >
        <View className="flex-row justify-between w-full">
          <View className="flex-row items-center px-2 py-1 rounded-badge gap-x-1.5" style={{ backgroundColor: '#2d2924' }}>
            <View className="w-2 h-2 rounded-badge bg-success" />
            <Text className="text-caption text-success font-semibold" style={{ fontSize: 10 }}>
              {slideKey === 'publish' ? 'Ledger Live' : slideKey === 'protect' ? 'Paris Convention' : 'Milestone Escrow'}
            </Text>
          </View>
          <View className="px-2 py-1 rounded bg-background">
            <Text className="text-caption text-muted font-semibold" style={{ fontSize: 9, fontFamily: 'monospace' }}>
              {slideKey === 'publish' ? 'SIGNED RECORD' : slideKey === 'protect' ? '' : 'MILESTONES'}
            </Text>
          </View>
        </View>

        <View className="flex-1 items-center justify-center">
          {slideKey === 'publish' && <PublishIllustration />}
          {slideKey === 'protect' && <ProtectIllustration />}
          {slideKey === 'collaborate' && <CollaborateIllustration />}
        </View>

        {/* Hash strip */}
        <View className="w-full flex-row items-center justify-between rounded-lg px-2.5 py-2 mt-2" style={{ backgroundColor: '#1e1b16' }}>
          <Text className="text-caption text-muted font-semibold" style={{ fontSize: 9, fontFamily: 'monospace' }}><T k="auto.4dce1fa13c">{"SIGNED RECORD"}</T></Text>
          <Text className="text-caption text-success font-semibold" style={{ fontSize: 9 }}><T k="auto.bb86a4006b">{"Signed ✓"}</T></Text>
        </View>
      </View>

      {/* Text content */}
      <View className="mt-6 items-center px-2">
        <View className="flex-row items-center gap-x-1.5 px-3 py-1 rounded-badge bg-surface mb-2.5">
          <Text className="text-caption text-primary font-semibold">{pillar}</Text>
        </View>
        <Text
          className="text-text font-semibold text-center"
          style={{ fontSize: 28, lineHeight: 34 }}
        >
          {title}
        </Text>
        <Text className="text-label text-muted mt-2 text-center" style={{ maxWidth: 300 }}>
          {subtitle}
        </Text>
      </View>
    </View>
  );
}
