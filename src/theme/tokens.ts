export const Colors = {
  // Magenta brand palette
  maroonDeep: '#A80E68',
  maroonHero: '#C21878',
  crimsonPrimary: '#C21878',
  crimsonPressed: '#A80E68',
  crimsonSoft: '#FCEAF4',
  creamGold: '#FFFFFF',
  creamLight: '#FFF5FA',

  // Surfaces
  background: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceMuted: '#FFF1F8',

  // Text
  textPrimary: '#24131E',
  textSecondary: '#665360',
  textMuted: '#8E7C89',
  textOnDark: '#FFFFFF',

  // Borders & Dividers
  border: '#EEDCE7',
  borderFocus: '#C21878',

  // Semantic
  success: '#1B7A43',
  successSoft: '#E8F6EE',
  warning: '#B45309',
  warningSoft: '#FEF3C7',
  danger: '#B91C1C',
  dangerSoft: '#FEE2E2',
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const Radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  sheet: 32,
  pill: 999,
} as const;
