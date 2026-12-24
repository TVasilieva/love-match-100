export const colors = {
  bg: '#F8F0F8',
  bgWarm: '#FDECF3',
  surface: '#FFFFFF',
  surfaceSoft: '#F4EAF6',
  primary: '#E56B9A',
  primaryDark: '#C24A7C',
  primarySoft: '#F7C6D8',
  lilac: '#B79AD9',
  lilacDeep: '#7C5CA8',
  gold: '#E8B86D',
  goldSoft: '#FFF1D6',
  text: '#3A2A38',
  textMuted: '#8A7384',
  /** Placeholders: lighter than muted labels */
  textPlaceholder: '#C9B4C3',
  textOnPrimary: '#FFFFFF',
  danger: '#D45D7A',
  success: '#6AAF8D',
  border: '#E8D5E4',
  /** Outline buttons on pink backgrounds */
  borderStrong: '#C97A9E',
  buttonSecondaryFill: '#FFFFFF',
  buttonSecondaryFillHover: '#FFF5F9',
  overlay: 'rgba(58, 42, 56, 0.45)',
  cell: '#FFFFFF',
  cellSelected: '#E56B9A',
  cellHint: '#E8B86D',
  cellCrossed: '#EDE4EC',
};

export const radii = {
  sm: 12,
  md: 16,
  lg: 22,
  xl: 28,
  pill: 999,
};

export const spacing = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 24,
  xl: 32,
};

export const shadow = {
  card: {
    shadowColor: '#7C5CA8',
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
  soft: {
    shadowColor: '#E56B9A',
    shadowOpacity: 0.16,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
};

export { fontFamilies, museUsesRomanceFont, useAppFonts } from './fonts';

export const typography = {
  title: { fontSize: 28, fontWeight: '700' as const, letterSpacing: 0.2, color: colors.text },
  subtitle: { fontSize: 16, fontWeight: '500' as const, color: colors.textMuted, lineHeight: 22 },
  body: { fontSize: 16, color: colors.text, lineHeight: 22 },
  label: { fontSize: 13, fontWeight: '600' as const, color: colors.lilacDeep, letterSpacing: 0.4 },
  button: { fontSize: 16, fontWeight: '700' as const },
};
