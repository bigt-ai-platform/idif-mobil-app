/* eslint-disable react-hooks/immutability -- Reanimated shared values are intentionally mutable. */
import React, { useEffect } from 'react';
import { View, Text, Pressable } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  runOnJS,
} from 'react-native-reanimated';
import { CheckCircle, AlertCircle, Info, X } from 'lucide-react-native';
import { useToastStore } from '@/store/toastStore';
import { Colors } from '@/constants/theme';

const TOAST_HEIGHT = 64;

interface ToastItemProps {
  id: string;
  message: string;
  variant: 'success' | 'error' | 'info';
}

const variantConfig = {
  success: { icon: CheckCircle, color: Colors.success, bg: 'bg-success/10 border-success/30' },
  error: { icon: AlertCircle, color: Colors.danger, bg: 'bg-danger/10 border-danger/30' },
  info: { icon: Info, color: Colors.primary, bg: 'bg-primary/10 border-primary/30' },
};

function ToastItem({ id, message, variant }: ToastItemProps): React.JSX.Element {
  const dismiss = useToastStore((s) => s.dismiss);
  const translateY = useSharedValue(-80);
  const opacity = useSharedValue(0);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
    opacity: opacity.value,
  }));

  useEffect(() => {
    translateY.value = withSpring(0, { damping: 20, stiffness: 200 });
    opacity.value = withTiming(1, { duration: 250 });
  }, []);

  const { icon: IconComponent, color, bg } = variantConfig[variant];

  return (
    <Animated.View
      style={animStyle}
      className={[
        'flex-row items-center rounded-btn border px-4 py-3 gap-x-3',
        bg,
      ].join(' ')}
    >
      <IconComponent size={20} color={color} />
      <Text className="flex-1 text-label text-text font-medium" numberOfLines={2}>
        {message}
      </Text>
      <Pressable onPress={() => dismiss(id)} hitSlop={8} accessibilityLabel="Dismiss">
        <X size={16} color={Colors.muted} />
      </Pressable>
    </Animated.View>
  );
}

/** Global Toast container — render once in the root layout above everything */
export function Toast(): React.JSX.Element {
  const toasts = useToastStore((s) => s.toasts);

  if (toasts.length === 0) return <></>;

  return (
    <View
      className="absolute top-14 left-4 right-4 gap-y-2"
      pointerEvents="box-none"
      style={{ zIndex: 9999 }}
    >
      {toasts.map((t) => (
        <ToastItem key={t.id} {...t} />
      ))}
    </View>
  );
}
