import React from 'react';
import { Text as RNText, type TextProps } from 'react-native';

import { toneColor, useTheme, type Tone, type TypeRole } from '../theme';

// RN's own TextProps already has `role` (the ARIA one). Ours is typographic,
// so it replaces it; accessibilityRole stays available for the ARIA meaning.
type Props = Omit<TextProps, 'role'> & {
  /** Typographic class from DESIGN.md section 3. */
  role?: TypeRole;
  /** Overrides the colour the role paints itself with -- status, brand, or ink over the brand. */
  tone?: Tone;
};

// One Text for the whole app: the role carries size, weight, family and ink
// together, so no screen can pick 17px bold grey by hand. The display family
// belongs to `screen` and `store` and nowhere else; every control is body.
export function Text({ role = 'lbl', tone, style, ...rest }: Props) {
  const theme = useTheme();
  const color = toneColor(theme, tone ?? theme.typeInk[role]);

  return <RNText style={[theme.type[role], { color }, style]} {...rest} />;
}
