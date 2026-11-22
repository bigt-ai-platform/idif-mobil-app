// components/features/projects/ProjectHeaderSkeleton.tsx
import React from "react";
import { View } from "react-native";
import { colors, spacing, radius } from "@/constants/token";

interface BarProps {
  w: number | `${number}%`;
  h: number;
  r?: number;
}

function Bar({ w, h, r = radius.lg }: BarProps) {
  return (
    <View
      style={{
        width: w,
        height: h,
        borderRadius: r,
        backgroundColor: colors.surfaceContainerHigh,
      }}
    />
  );
}

export function ProjectHeaderSkeleton() {
  return (
    <View style={{ gap: spacing.sm, marginBottom: spacing.lg }}>
      {/* Row 1: status pill + category chip */}
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          gap: spacing.xs,
          marginBottom: 4,
        }}
      >
        <Bar w={168} h={24} r={radius.full} />
        <Bar w={120} h={24} r={radius.full} />
      </View>

      {/* Row 2: title — 28px line, ~90% width */}
      <Bar w="90%" h={34} r={radius.lg} />

      {/* Row 3: description — 14px line, ~75% width */}
      <Bar w="75%" h={20} r={radius.DEFAULT} />

      {/* Row 4: contributor strip — full width, 44px tall */}
      <Bar w="100%" h={44} r={radius.xl} />
    </View>
  );
}
