/**
 * Design tokens — single source of truth for JS/TS (StyleSheet, gradients, SVG).
 * Keep in sync with tailwind.config.js.
 */

export const Colors = {
  // Background layers (warm dark)
  background: '#16130E',
  surfaceDim: '#16130E',
  surface: '#231F1A',
  surfaceLow: '#1E1B16',
  surfaceHigh: '#2D2924',
  surfaceHighest: '#38342E',
  surfaceVariant: '#38342E',
  border: '#504534',
  outline: '#9D8F7A',

  // Primary (amber / gold)
  primary: '#FFBB39',
  primaryContainer: '#E0A01B',
  primaryPressed: '#B97F0F',
  onPrimary: '#432C00',

  // Secondary (warm orange)
  secondary: '#FE581B',
  secondarySoft: '#FFB59E',

  // Hero gradient
  heroFrom: '#F04E0F',
  heroTo: '#E8A010',

  // Text
  text: '#E9E1D8',
  muted: '#D5C4AE',
  onSurfaceVariant: '#D5C4AE',

  // Folder accents
  folderBlue: '#4F6BED',
  folderYellow: '#F2B01E',
  folderRed: '#E0414B',
  folderTeal: '#25C2C2',

  // Status
  success: '#61DE97',
  pending: '#E0A01B',
  danger: '#E0414B',
  error: '#FFB4AB',
} as const;

export const Radius = {
  sm: 4,
  md: 8,
  card: 12,
  btn: 12,
  lg: 16,
  badge: 9999,
} as const;

export const Spacing = {
  grid: 8,
  screen: 20,
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const FontSize = {
  display: 28,
  heading: 22,
  body: 16,
  label: 14,
  caption: 12,
  micro: 10,
} as const;

export const LineHeight = {
  display: 34,
  heading: 28,
  body: 24,
  label: 20,
  caption: 16,
} as const;

export const FontFamily = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semiBold: 'Inter_600SemiBold',
  displayMedium: 'PlusJakartaSans_500Medium',
  displaySemiBold: 'PlusJakartaSans_600SemiBold',
} as const;

export const HeroGradient = [Colors.heroFrom, Colors.heroTo] as const;

export type ColorKey = keyof typeof Colors;
export type FolderColor = 'blue' | 'yellow' | 'red' | 'teal';

export const FolderColorMap: Record<FolderColor, string> = {
  blue: Colors.folderBlue,
  yellow: Colors.folderYellow,
  red: Colors.folderRed,
  teal: Colors.folderTeal,
};
