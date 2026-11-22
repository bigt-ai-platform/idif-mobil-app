import React from "react";
import { View, Text, TextInput, TouchableOpacity } from "react-native";
import { useT } from "@/hooks/useT";

export interface AmountInputProps {
  value: number;
  onChangeValue: (val: number) => void;
  currency?: string;
  tokenRate?: number;
  tokenSymbol?: string;
  presets?: number[];
  minAmount?: number;
}

export function AmountInput({
  value,
  onChangeValue,
  currency = "USD",
  tokenRate = 2,
  tokenSymbol = "BIG",
  presets = [25, 50, 100, 250],
  minAmount = 1,
}: AmountInputProps): React.JSX.Element {
  const { t } = useT();

  const handleTextChange = (text: string) => {
    const clean = text.replace(/[^0-9.]/g, "");
    const num = parseFloat(clean);
    onChangeValue(isNaN(num) ? 0 : num);
  };

  const tokenEquivalent = Math.round(value * tokenRate);

  return (
    <View className="w-full">
      <Text className="text-sm font-medium text-stone-300 mb-2">
        {t("funding.support.pledgeAmount", "Pledge Amount")}
      </Text>

      <View className="flex-row items-center bg-stone-900 border border-stone-700 rounded-xl px-4 py-3 min-h-[52px]">
        <Text className="text-xl font-bold text-primary/90 mr-2">$</Text>
        <TextInput
          value={value > 0 ? String(value) : ""}
          onChangeText={handleTextChange}
          placeholder="0"
          placeholderTextColor="#78716C"
          keyboardType="numeric"
          className="flex-1 text-2xl font-bold text-white p-0"
          accessibilityLabel="Pledge amount"
        />
        <Text className="text-sm font-semibold text-stone-400">{currency}</Text>
      </View>

      {tokenRate > 0 && (
        <Text className="text-xs text-stone-400 mt-1.5">
          ≈ {tokenEquivalent.toLocaleString()} {tokenSymbol} (1 {currency} ={" "}
          {tokenRate} {tokenSymbol})
        </Text>
      )}

      {presets && presets.length > 0 && (
        <View className="flex-row gap-2 mt-3 flex-wrap">
          {presets.map((preset) => {
            const isSelected = value === preset;
            return (
              <TouchableOpacity
                key={preset}
                onPress={() => onChangeValue(preset)}
                className={`px-4 py-2 rounded-lg border min-h-[44px] items-center justify-center ${
                  isSelected
                    ? "bg-amber-500/20 border-amber-500"
                    : "bg-stone-800/80 border-stone-700"
                }`}
                accessibilityRole="button"
                accessibilityLabel={`Preset $${preset}`}
              >
                <Text
                  className={`text-sm font-semibold ${
                    isSelected ? "text-primary/90" : "text-stone-300"
                  }`}
                >
                  ${preset}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}
    </View>
  );
}
