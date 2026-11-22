import React from "react";
import { View, Text, TouchableOpacity } from "react-native";

export interface SegmentedControlProps<T extends string> {
  options: { key: T; label: string; icon?: React.ReactNode }[];
  selected: T;
  onChange: (key: T) => void;
}

export function SegmentedControl<T extends string>({
  options,
  selected,
  onChange,
}: SegmentedControlProps<T>): React.JSX.Element {
  return (
    <View className="flex-row bg-surface-container-lowest p-1 rounded-lg gap-1 border border-border/40">
      {options.map((option) => {
        const isSelected = option.key === selected;
        return (
          <TouchableOpacity
            key={option.key}
            onPress={() => onChange(option.key)}
            activeOpacity={0.7}
            style={[
              {
                flex: 1,
                paddingVertical: 6,
                paddingHorizontal: 8,
                borderRadius: 6,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
              },
              isSelected && {
                backgroundColor: "rgba(255,255,255,0.07)",
                borderWidth: 1,
                borderColor: "rgba(255,255,255,0.1)",
              },
            ]}
          >
            {option.icon}
            <Text
              className={`text-xs font-medium ${
                isSelected
                  ? "text-primary font-semibold"
                  : "text-on-surface-variant"
              }`}
            >
              {option.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
