import { Platform, type TextStyle } from 'react-native';

/**
 * Recipio design tokens, derived from the Tataboga Esemba logo.
 *
 * - Blue (from the "TATA BOCA" lettering) = primary interactive color.
 * - Red (from the kitchen shield) = markers, favorites and alerts.
 * - Amber (from the flame highlights) = culinary and category accents.
 * - Cyan (from the shield background) = soft decorative surfaces.
 * Neutrals carry the layout. Use these tokens instead of raw hex.
 */
export type ThemeColors = {
  bg: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  textSecondary: string;
  textTertiary: string;
  border: string;
  /** Primary interactive color (logo blue). */
  accent: string;
  accentPressed: string;
  accentSoft: string;
  onAccent: string;
  /** Support accent for culinary and category details (logo amber). */
  warm: string;
  warmSoft: string;
  /** Text placed on a warm-colored surface. */
  onWarm: string;
  /** Support accent for markers, favorites and alerts (logo red). */
  highlight: string;
  highlightSoft: string;
  /** Decorative brand accent (logo cyan). Use for soft surfaces, not for text. */
  cyan: string;
  cyanSoft: string;
  success: string;
  danger: string;
  skeleton: string;
  overlay: string;
  imagePlaceholder: string;
  tabBar: string;
  /** Text placed over photos. */
  onImage: string;
};

export const palette: { light: ThemeColors; dark: ThemeColors } = {
  light: {
    bg: '#F3F7FA',
    surface: '#FFFFFF',
    surfaceAlt: '#EAF2F6',
    text: '#1A2733',
    textSecondary: '#5C6C7A',
    textTertiary: '#8B9AA7',
    border: '#DEE7ED',
    accent: '#1B76AE',
    accentPressed: '#15618F',
    accentSoft: '#E1F1FA',
    onAccent: '#FFFFFF',
    warm: '#A05C0A',
    warmSoft: '#FCF0D7',
    onWarm: '#FFFFFF',
    highlight: '#DC2A33',
    highlightSoft: '#FCE8EA',
    cyan: '#1FB6CE',
    cyanSoft: '#E2F7FB',
    success: '#1F8F72',
    danger: '#DC2A33',
    skeleton: '#E7EFF4',
    overlay: 'rgba(9, 20, 28, 0.5)',
    imagePlaceholder: '#E2EBF0',
    tabBar: '#FFFFFF',
    onImage: '#FFFFFF',
  },
  dark: {
    bg: '#0C1318',
    surface: '#141E26',
    surfaceAlt: '#1C2A34',
    text: '#F1F6FA',
    textSecondary: '#9BAEBC',
    textTertiary: '#738592',
    border: '#24333E',
    accent: '#4FB4E8',
    accentPressed: '#6EC1EC',
    accentSoft: '#123040',
    onAccent: '#05202D',
    warm: '#F0B34C',
    warmSoft: '#33270F',
    onWarm: '#452007',
    highlight: '#F26A72',
    highlightSoft: '#3A1F23',
    cyan: '#48D4E8',
    cyanSoft: '#0F3038',
    success: '#4FB58F',
    danger: '#F26A72',
    skeleton: '#1B2730',
    overlay: 'rgba(0, 0, 0, 0.62)',
    imagePlaceholder: '#1B2730',
    tabBar: '#101920',
    onImage: '#FFFFFF',
  },
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  xxxl: 40,
} as const;

export const radius = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 20,
  xl: 28,
  full: 999,
} as const;

/**
 * Two families only:
 * - Fraunces (serif) for titles and recipe headlines. It is a soft, warm
 *   "old-style" serif inspired by early cookbook and food-package lettering.
 * - Plus Jakarta Sans for body text and controls, named after Jakarta.
 */
export const fonts = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
  serif: 'Fraunces_600SemiBold',
  serifBold: 'Fraunces_700Bold',
} as const;

/** Type scale. Serif headlines, sans body and controls. */
export const type = {
  display: {
    fontFamily: fonts.serifBold,
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.5,
  },
  h1: {
    fontFamily: fonts.serifBold,
    fontSize: 27,
    lineHeight: 33,
    letterSpacing: -0.3,
  },
  h2: {
    fontFamily: fonts.serif,
    fontSize: 21,
    lineHeight: 27,
    letterSpacing: -0.1,
  },
  h3: {
    fontFamily: fonts.bold,
    fontSize: 16,
    lineHeight: 22,
    letterSpacing: -0.1,
  },
  body: {
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 23,
  },
  bodyStrong: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    lineHeight: 21,
  },
  small: {
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 19,
  },
  smallStrong: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    lineHeight: 18,
  },
  caption: {
    fontFamily: fonts.medium,
    fontSize: 12,
    lineHeight: 16,
  },
  label: {
    fontFamily: fonts.bold,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 1.1,
    textTransform: 'uppercase',
  },
  button: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    lineHeight: 20,
  },
} satisfies Record<string, TextStyle>;

export function cardShadow(isDark: boolean) {
  return Platform.select({
    ios: {
      shadowColor: '#07131B',
      shadowOpacity: isDark ? 0.35 : 0.07,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: 8 },
    },
    android: { elevation: isDark ? 1 : 2 },
    default: {},
  });
}

export const screenPadding = spacing.xl;

export const absoluteFill = {
  position: 'absolute' as const,
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
};
