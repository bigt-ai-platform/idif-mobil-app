import React from 'react';
import { View, Text, Pressable } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import {
  BadgeCheck,
  Ellipsis,
  Fingerprint,
  KeyRound,
  LoaderCircle,
  UserRound,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useT } from '@/hooks/useT';

const colors = {
  surface: '#231F1A',
  surfaceHigh: '#2D2924',
  surfaceHighest: '#38342E',
  outline: '#9D8F7A',
  text: '#E9E1D8',
  muted: '#D5C4AE',
  primary: '#FFBB39',
  success: '#61DE97',
};

export interface SmartIdPromptProps {
  identity: string;
  onBiometricPress: () => void;
  onPinFallback: () => void;
  onPasswordFallback: () => void;
  onHardwareKeyPress: () => void;
  biometricsAvailable: boolean;
  loading: boolean;
  status: string;
}

export function SmartIdPrompt({
  identity,
  onBiometricPress,
  onPinFallback,
  onPasswordFallback,
  onHardwareKeyPress,
  biometricsAvailable,
  loading,
  status,
}: SmartIdPromptProps): React.JSX.Element {
  const { t } = useT();
  const pulseOpacity = useSharedValue(0.15);
  const rotation = useSharedValue(0);

  const pulseStyle = useAnimatedStyle(() => ({
    opacity: pulseOpacity.value,
  }));
  const rotationStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  React.useEffect(() => {
    pulseOpacity.value = withRepeat(
      withSequence(
        withTiming(0.4, { duration: 1200 }),
        withTiming(0.15, { duration: 1200 })
      ),
      -1,
      false
    );
    rotation.value = withRepeat(withTiming(360, { duration: 40000 }), -1, false);
  }, []);

  return (
    <View className="flex-1 items-center" style={{ paddingTop: 8 }}>
      <View
        className="flex-row items-center rounded-full"
        style={{
          gap: 8,
          paddingLeft: 8,
          paddingRight: 12,
          paddingVertical: 6,
          borderRadius: 24,
          borderWidth: 1,
          borderColor: 'rgba(80,69,52,0.45)',
          backgroundColor: 'rgba(35,31,26,0.9)',
        }}
      >
        <View
          className="items-center justify-center rounded-full"
          style={{ width: 28, height: 28, backgroundColor: 'rgba(255,187,57,0.17)' }}
        >
          <UserRound size={16} color={colors.primary} />
        </View>
        <Text
          numberOfLines={1}
          style={{ color: colors.text, fontFamily: 'PlusJakartaSans_500Medium', fontSize: 14, maxWidth: 180 }}
        >
          {identity}
        </Text>
        <View
          className="flex-row items-center rounded-full"
          style={{
            gap: 3,
            paddingHorizontal: 8,
            paddingVertical: 3,
            backgroundColor: biometricsAvailable ? 'rgba(97,222,151,0.15)' : colors.surfaceHigh,
          }}
        >
          <BadgeCheck size={13} color={biometricsAvailable ? colors.success : colors.outline} />
          <Text
            style={{
              color: biometricsAvailable ? colors.success : colors.outline,
              fontFamily: 'Inter_600SemiBold',
              fontSize: 10,
            }}
          >
            {biometricsAvailable ? 'Verified' : 'Unavailable'}
          </Text>
        </View>
      </View>

      <View className="items-center justify-center" style={{ width: 256, height: 256, marginTop: 20 }}>
        <Animated.View
          style={[
            pulseStyle,
            {
              position: 'absolute',
              width: 220,
              height: 220,
              borderRadius: 110,
              backgroundColor: colors.primary,
            },
          ]}
        />
        <View
          className="absolute rounded-full"
          style={{ width: 224, height: 224, borderWidth: 1, borderColor: 'rgba(255,187,57,0.2)' }}
        />
        <Animated.View
          style={[rotationStyle, { position: 'absolute', width: 224, height: 224 }]}
          pointerEvents="none"
        >
          <Svg width="100%" height="100%" viewBox="0 0 224 224">
            <Circle
              cx={112}
              cy={112}
              r={104}
              fill="none"
              stroke={colors.primary}
              strokeOpacity={0.34}
              strokeWidth={1}
              strokeDasharray="3 7"
            />
          </Svg>
        </Animated.View>
        <Pressable
          onPress={() => {
            void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            onBiometricPress();
          }}
          disabled={!biometricsAvailable || loading}
          accessibilityRole="button"
          accessibilityLabel="Authenticate with biometrics"
          className="items-center justify-center overflow-hidden rounded-full"
          style={{
            width: 160,
            height: 160,
            borderWidth: 2,
            borderColor: 'rgba(255,187,57,0.34)',
            backgroundColor: colors.surfaceHigh,
            shadowColor: colors.primary,
            shadowOpacity: 0.15,
            shadowRadius: 24,
            shadowOffset: { width: 0, height: 8 },
            elevation: 8,
            opacity: !biometricsAvailable || loading ? 0.72 : 1,
          }}
        >
          <LinearGradient
            colors={['rgba(255,187,57,0.16)', 'rgba(35,31,26,0.15)', 'rgba(17,14,9,0.65)']}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={{ position: 'absolute', width: '100%', height: '100%' }}
          />
          {loading ? (
            <LoaderCircle size={52} color={colors.primary} strokeWidth={1.6} />
          ) : (
            <Fingerprint size={52} color={biometricsAvailable ? colors.primary : colors.outline} strokeWidth={1.6} />
          )}
          <Text style={{ color: colors.muted, fontFamily: 'Inter_500Medium', fontSize: 10, letterSpacing: 0.4, marginTop: 8 }}>
            {biometricsAvailable ? 'Touch or Look' : 'Not available'}
          </Text>
        </Pressable>
      </View>

      <View
        className="flex-row items-center rounded-full"
        style={{
          gap: 8,
          paddingHorizontal: 12,
          paddingVertical: 7,
          marginTop: 8,
          backgroundColor: 'rgba(45,41,36,0.65)',
        }}
      >
        <View
          className="rounded-full"
          style={{ width: 7, height: 7, backgroundColor: loading ? colors.success : colors.primary }}
        />
        <Text
          numberOfLines={1}
          style={{ color: loading ? colors.success : colors.primary, fontFamily: 'Inter_600SemiBold', fontSize: 12, maxWidth: 290 }}
        >
          {status}
        </Text>
      </View>

      <View className="items-center" style={{ paddingHorizontal: 8, marginTop: 16, marginBottom: 18 }}>
        <Text style={{ color: colors.text, fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 24, lineHeight: 30 }}>
          {t('auth.welcomeBack', 'Welcome back')}
        </Text>
        <Text
          className="text-center"
          style={{ color: colors.muted, fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 21, maxWidth: 300, marginTop: 6 }}
        >
          {t('auth.smartIdPromptDesc', 'Quick & secure passwordless sign-in with your device biometrics.')}
        </Text>
      </View>

      <View className="w-full" style={{ gap: 12, marginTop: 'auto' }}>
        <Pressable
          onPress={onPinFallback}
          accessibilityRole="button"
          accessibilityLabel={t('auth.usePinOrPasscode', 'Use PIN or passcode')}
          className="flex-row items-center justify-center"
          style={{ height: 56, gap: 10, borderRadius: 12, backgroundColor: colors.primary }}
        >
          <View style={{ transform: [{ rotate: '90deg' }] }}>
            <KeyRound size={21} color="#432C00" />
          </View>
          <Text style={{ color: '#432C00', fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 16 }}>
            {t('auth.usePinOrPasscode', 'Use PIN or Passcode')}
          </Text>
        </Pressable>

        <View className="flex-row" style={{ gap: 12 }}>
          <Pressable
            onPress={onHardwareKeyPress}
            disabled={!biometricsAvailable || loading}
            accessibilityRole="button"
            accessibilityLabel={t('auth.hardwareKey', 'Hardware Key')}
            className="flex-1 flex-row items-center justify-center"
            style={{
              height: 48,
              gap: 8,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: 'rgba(80,69,52,0.4)',
              backgroundColor: colors.surfaceHigh,
              opacity: !biometricsAvailable || loading ? 0.55 : 1,
            }}
          >
            <KeyRound size={18} color={colors.text} />
            <Text style={{ color: colors.text, fontFamily: 'Inter_600SemiBold', fontSize: 12 }}>
              {t('auth.hardwareKey', 'Hardware Key')}
            </Text>
          </Pressable>
          <Pressable
            onPress={onPasswordFallback}
            accessibilityRole="button"
            accessibilityLabel={t('auth.otherOptions', 'Other Options')}
            className="flex-1 flex-row items-center justify-center"
            style={{
              height: 48,
              gap: 8,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: 'rgba(80,69,52,0.4)',
              backgroundColor: colors.surfaceHigh,
            }}
          >
            <Ellipsis size={18} color={colors.text} />
            <Text style={{ color: colors.text, fontFamily: 'Inter_600SemiBold', fontSize: 12 }}>
              {t('auth.otherOptions', 'Other Options')}
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}
