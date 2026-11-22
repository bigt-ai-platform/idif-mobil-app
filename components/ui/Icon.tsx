/**
 * Thin wrapper around lucide-react-native icons with a fallback to @expo/vector-icons.
 * Swap icon sets here without touching call sites.
 */
import React from 'react';
import {
  BadgeCheck,
  CircleHelp,
  CirclePlay,
  Folder,
  History,
  LayoutDashboard,
  ShieldCheck,
  Sparkles,
  User,
  Zap,
  type LucideIcon,
} from 'lucide-react-native';
import { Colors } from '@/constants/theme';

const icons: Record<string, LucideIcon> = {
  history: History,
  'play-circle': CirclePlay,
  'badge-check': BadgeCheck,
  zap: Zap,
  'layout-dashboard': LayoutDashboard,
  folder: Folder,
  'shield-check': ShieldCheck,
  sparkles: Sparkles,
  user: User,
};

export interface IconProps {
  icon?: LucideIcon;
  name?: string;
  size?: number;
  color?: string;
  strokeWidth?: number;
}

export function Icon({
  icon,
  name,
  size = 24,
  color = Colors.text,
  strokeWidth = 1.75,
}: IconProps): React.JSX.Element {
  const IconComponent = icon ?? (name ? icons[name] : undefined) ?? CircleHelp;

  return (
    <IconComponent
      size={size}
      color={color}
      strokeWidth={strokeWidth}
    />
  );
}
