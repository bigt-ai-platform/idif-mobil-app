// theme/tokens.ts
// Extracted 1:1 from the HTML Tailwind config
export const colors = {
  background: "#16130e",
  surface: "#16130e",
  surfaceDim: "#16130e",
  surfaceContainerLowest: "#110e09",
  surfaceContainerLow: "#1e1b16",
  surfaceContainer: "#231f1a",
  surfaceContainerHigh: "#2d2924",
  surfaceContainerHighest: "#38342e",
  surfaceVariant: "#38342e",
  onSurface: "#e9e1d8",
  onSurfaceVariant: "#d5c4ae",
  onBackground: "#e9e1d8",
  inverseSurface: "#e9e1d8",
  inverseOnSurface: "#34302a",
  outline: "#9d8f7a",
  outlineVariant: "#504534",
  primary: "#ffbb39",
  primaryContainer: "#e0a01b",
  primaryFixed: "#ffdeac",
  primaryFixedDim: "#feba38",
  onPrimary: "#432c00",
  onPrimaryContainer: "#573b00",
  onPrimaryFixed: "#281900",
  onPrimaryFixedVariant: "#5f4100",
  secondary: "#ffb59e",
  secondaryContainer: "#fe581b",
  onSecondary: "#5e1700",
  onSecondaryContainer: "#521300",
  tertiary: "#61de97",
  tertiaryContainer: "#42c27e",
  tertiaryFixed: "#7efbb0",
  tertiaryFixedDim: "#60dd96",
  onTertiary: "#00391e",
  onTertiaryContainer: "#004a29",
  onTertiaryFixed: "#00210f",
  error: "#ffb4ab",
  errorContainer: "#93000a",
  onError: "#690005",
  onErrorContainer: "#ffdad6",
  surfaceTint: "#feba38",
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  gutter: 16,
  margin: 20,
} as const;

export const radius = {
  DEFAULT: 4,
  lg: 8,
  xl: 12,
  full: 9999,
} as const;

export const typography = {
  headlineXlMobile: {
    fontFamily: "PlusJakartaSans_700Bold",
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.5,
  },
  headlineMd: {
    fontFamily: "PlusJakartaSans_600SemiBold",
    fontSize: 20,
    lineHeight: 26,
  },
  titleSm: {
    fontFamily: "PlusJakartaSans_600SemiBold",
    fontSize: 16,
    lineHeight: 22,
  },
  bodyMd: { fontFamily: "Inter_400Regular", fontSize: 14, lineHeight: 20 },
  labelMd: { fontFamily: "Inter_600SemiBold", fontSize: 12, lineHeight: 16 },
  labelXs: { fontFamily: "Inter_600SemiBold", fontSize: 10, lineHeight: 12 },
  mono: { fontFamily: "monospace", fontSize: 12 },
} as const;
