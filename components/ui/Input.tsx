import React, { useState, forwardRef } from 'react';
import { TextInput, View, Text, Pressable, TextInputProps } from 'react-native';
import { Eye, EyeOff } from 'lucide-react-native';
import { Colors } from '@/constants/theme';

export interface InputProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  error?: string;
  hint?: string;
  rightElement?: React.ReactNode;
  /** If true, shows a toggle to reveal/hide the password */
  isPassword?: boolean;
}

export const Input = forwardRef<TextInput, InputProps>(function Input(
  { label, error, hint, rightElement, isPassword = false, ...rest },
  ref
) {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <View className="gap-y-1.5">
      {label ? (
        <Text className="text-label font-medium text-muted">{label}</Text>
      ) : null}
      <View
        className={[
          'flex-row items-center h-14 px-4 rounded-btn border',
          error ? 'border-danger bg-surface' : 'border-border bg-surface',
        ].join(' ')}
      >
        <TextInput
          ref={ref}
          className="flex-1 text-body text-text"
          placeholderTextColor={Colors.muted}
          selectionColor={Colors.primary}
          secureTextEntry={isPassword && !isVisible}
          autoCapitalize={isPassword ? 'none' : rest.autoCapitalize}
          {...rest}
        />
        {isPassword ? (
          <Pressable
            onPress={() => setIsVisible((v) => !v)}
            accessibilityRole="button"
            accessibilityLabel={isVisible ? 'Hide password' : 'Show password'}
            className="pl-2"
            hitSlop={8}
          >
            {isVisible ? (
              <EyeOff size={20} color={Colors.muted} />
            ) : (
              <Eye size={20} color={Colors.muted} />
            )}
          </Pressable>
        ) : rightElement ? (
          rightElement
        ) : null}
      </View>
      {error ? (
        <Text
          className="text-caption text-danger"
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
        >
          {error}
        </Text>
      ) : hint ? (
        <Text className="text-caption text-muted">{hint}</Text>
      ) : null}
    </View>
  );
});
