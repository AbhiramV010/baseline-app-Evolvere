// Material 3 tokens with one fixed dark scheme. There is no light theme, and the phone's
// wallpaper colours are not used.
// https://m3.material.io/styles

import type { TextStyle, ViewStyle } from 'react-native';

// Dark colour roles built around Kilter's green.
export const colors = {
  primary: '#A1D0C1',
  onPrimary: '#04382C',
  primaryContainer: '#204E42',
  onPrimaryContainer: '#BCECDC',
  secondaryContainer: '#354B44',
  onSecondaryContainer: '#CEE9DF',
  errorContainer: '#93000A',
  onErrorContainer: '#FFDAD6',
  surface: '#0F1513',
  surfaceContainer: '#1B211F',
  surfaceContainerHigh: '#252B29',
  surfaceContainerHighest: '#303634',
  onSurface: '#DEE4E0',
  onSurfaceVariant: '#BFC9C4',
  outline: '#89938E',
  outlineVariant: '#3F4945',
};

// Numbers off the usual are bright and usual ones muted, so they differ by more than hue.
export const dataColors = { off: colors.primary, usual: colors.secondaryContainer };

export const fonts = {
  display: 'DotoHeavy',
  text: 'Fraunces_400Regular',
  strong: 'Fraunces_600SemiBold',
};

const style = (fontFamily: string, fontSize: number, lineHeight: number): TextStyle => ({ fontFamily, fontSize, lineHeight });

// Doto is only for headings and big numbers, 20 px and up. Weight comes from the font file,
// so don't set fontWeight: Android would swap in its default font.
export const type = {
  numberLarge: style(fonts.display, 72, 80),
  number: style(fonts.display, 40, 48),
  display: style(fonts.display, 36, 42),
  heading: style(fonts.display, 24, 30),
  lead: style(fonts.text, 22, 31),
  strong: style(fonts.strong, 16, 22),
  body: style(fonts.text, 16, 24),
  bodySmall: style(fonts.text, 14, 20),
  caption: style(fonts.text, 13, 18),
};

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 40 };
export const shape = { xs: 4, md: 12, lg: 20, xl: 28, full: 999 };
export const card: ViewStyle = { backgroundColor: colors.surfaceContainer, borderRadius: shape.xl };
export const ripple = { color: 'rgba(255, 255, 255, 0.12)' };
