import React from "react";
import { View, Text, TextInput } from "react-native";

interface TransferConfirmFieldProps {
  value: string;
  onChangeText: (text: string) => void;
  expectedWord?: string;
}

export function TransferConfirmField({
  value,
  onChangeText,
  expectedWord = "TRANSFER",
}: TransferConfirmFieldProps) {
  const isMatch = value.trim() === expectedWord;

  return (
    <View className="gap-y-1.5">
      <Text className="text-xs text-muted">
        Type{" "}
        <Text className="font-mono text-primary font-semibold">
          {expectedWord}
        </Text>{" "}
        to confirm this irreversible transfer:
      </Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={expectedWord}
        placeholderTextColor="#A39B8F50"
        autoCapitalize="characters"
        autoCorrect={false}
        testID="transfer-confirm-input"
        accessibilityLabel="Type TRANSFER to confirm"
        className={`p-3 rounded-xl bg-surface border text-sm text-text font-mono ${
          isMatch ? "border-amber/80" : "border-border"
        }`}
      />
    </View>
  );
}
