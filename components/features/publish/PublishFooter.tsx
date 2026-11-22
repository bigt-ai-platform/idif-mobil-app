import React from "react";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export interface PublishFooterProps {
  label: string;
  disabled?: boolean;
  loading?: boolean;
  helperText?: string;
  secondaryLabel?: string;
  onSecondaryPress?: () => void;
  onPress: () => void;
}

export function PublishFooter({
  label,
  disabled,
  loading,
  helperText,
  secondaryLabel,
  onSecondaryPress,
  onPress,
}: PublishFooterProps): React.JSX.Element {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 100,
        elevation: 24,
        paddingHorizontal: 20,
        paddingTop: 12,
        paddingBottom: Math.max(insets.bottom + 12, 20),
        backgroundColor: "#16130E",
        borderTopWidth: 1,
        borderTopColor: "rgba(157,143,122,0.2)",
      }}
    >
      {helperText ? (
        <Text
          style={{
            color: "#D5C4AE",
            fontFamily: "Inter_400Regular",
            fontSize: 11,
            textAlign: "center",
            marginBottom: 8,
          }}
        >
          {helperText}
        </Text>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        disabled={disabled || loading}
        onPress={onPress}
        style={{
          height: 52,
          borderRadius: 12,
          backgroundColor: disabled ? "#38342E" : "#FFBB39",
          alignItems: "center",
          justifyContent: "center",
          opacity: disabled ? 0.6 : 1,
        }}
      >
        <Text
          style={{
            color: disabled ? "#D5C4AE" : "#432C00",
            fontFamily: "PlusJakartaSans_600SemiBold",
            fontSize: 15,
          }}
        >
          {loading ? "Working…" : label}
        </Text>
      </Pressable>
      {secondaryLabel && onSecondaryPress ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={secondaryLabel}
          onPress={onSecondaryPress}
          style={{ height: 40, alignItems: "center", justifyContent: "center" }}
        >
          <Text
            style={{
              color: "#D5C4AE",
              fontFamily: "Inter_500Medium",
              fontSize: 12,
            }}
          >
            {secondaryLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}
