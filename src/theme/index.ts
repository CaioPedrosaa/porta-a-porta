import { useColorScheme } from 'react-native';

import { brand } from './brand';
import { colors } from './colors';
import {
  hairline,
  indent,
  motion,
  radius,
  spacing,
  touchTarget,
  type,
  typeInk,
} from './tokens';

import type { Scheme } from './palette';

export { palette, type Scheme } from './palette';
export { contrast, contrastPairs, type ContrastPair } from './contrast';
export { type TypeRole } from './tokens';
export { indent, spacing, radius, touchTarget };

// useColorScheme() is called inside the hook instead of read once: on Android
// PlatformColor does not re-evaluate on its own when the theme changes, and
// calling the hook forces the re-render that makes it do so.
export function useTheme() {
  const scheme: Scheme = useColorScheme() === 'dark' ? 'dark' : 'light';

  return {
    colors,
    ...brand[scheme],
    spacing,
    type,
    typeInk,
    radius,
    hairline,
    indent,
    touchTarget,
    motion,
    scheme,
  };
}

export type Theme = ReturnType<typeof useTheme>;
