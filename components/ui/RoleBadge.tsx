import React from "react";
import { View, Text } from "react-native";

export type RoleType =
  | "Owner"
  | "Maintainer"
  | "Contributor"
  | "Viewer"
  | "Creator"
  | "Freelancer"
  | "Investor"
  | "Supporter"
  | string;

export interface RoleBadgeProps {
  role: RoleType;
  size?: "sm" | "md";
}

const roleStyles: Record<string, { bg: string; text: string; border: string }> = {
  Owner: {
    bg: "bg-primary/15",
    text: "text-primary",
    border: "border-primary/40",
  },
  Maintainer: {
    bg: "bg-folder-teal/15",
    text: "text-folder-teal",
    border: "border-folder-teal/40",
  },
  Contributor: {
    bg: "bg-folder-blue/15",
    text: "text-folder-blue",
    border: "border-folder-blue/40",
  },
  Viewer: {
    bg: "bg-surface/60",
    text: "text-muted",
    border: "border-border",
  },
  Creator: {
    bg: "bg-primary/15",
    text: "text-primary",
    border: "border-primary/40",
  },
  Freelancer: {
    bg: "bg-folder-yellow/15",
    text: "text-folder-yellow",
    border: "border-folder-yellow/40",
  },
  Investor: {
    bg: "bg-success/15",
    text: "text-success",
    border: "border-success/40",
  },
  Supporter: {
    bg: "bg-primary/15",
    text: "text-primary",
    border: "border-primary/40",
  },
};

export function RoleBadge({
  role,
  size = "sm",
}: RoleBadgeProps): React.JSX.Element {
  const style = roleStyles[role] ?? {
    bg: "bg-surface",
    text: "text-muted",
    border: "border-border",
  };
  const pad = size === "sm" ? "px-2 py-0.5" : "px-2.5 py-1";
  const font = size === "sm" ? "text-[10px]" : "text-xs";

  return (
    <View
      className={`rounded-full border ${style.bg} ${style.border} ${pad} self-start`}
    >
      <Text className={`${font} font-medium ${style.text}`}>{role}</Text>
    </View>
  );
}
