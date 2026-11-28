import { useColorScheme, type ColorValue } from 'react-native';

import { brand } from './brand';
import { chromeFor } from './colors';
import {
  appBarHeight,
  hairline,
  indent,
  motion,
  radius,
  spacing,
  titleTop,
  touchTarget,
  type,
  typeInk,
} from './tokens';

import type { Scheme } from './palette';

export { palette, type Scheme } from './palette';
export { contrast, contrastPairs, type ContrastPair } from './contrast';
export { type TypeRole, type BodyWeight } from './tokens';
export { weight, fontsToLoad } from './tokens';
export { indent, spacing, radius, touchTarget, hairline, motion, type as typeScale };
export { appBarHeight, titleTop };

// useColorScheme() is called inside the hook instead of read once: on Android
// PlatformColor does not re-evaluate on its own when the theme changes, and
// calling the hook forces the re-render that makes it do so.
export function useTheme() {
  const scheme: Scheme = useColorScheme() === 'dark' ? 'dark' : 'light';

  return {
    colors: chromeFor(scheme),
    ...brand[scheme],
    spacing,
    type,
    typeInk,
    radius,
    hairline,
    indent,
    touchTarget,
    appBarHeight,
    titleTop,
    motion,
    scheme,
  };
}

export type Theme = ReturnType<typeof useTheme>;

// Every colour a component may ask for by name. Chrome tokens come from
// PlatformColor, brand and status from hex -- the caller does not need to know
// which, only the role the colour plays.
export type Tone =
  | 'ink'
  | 'ink2'
  | 'ink3'
  | 'surface'
  | 'surface2'
  | 'surface3'
  | 'line'
  | 'brand'
  | 'brandSoft'
  | 'inkOn'
  | 'ok'
  | 'okSoft'
  | 'wait'
  | 'waitSoft'
  | 'go'
  | 'goSoft'
  | 'stop'
  | 'stopSoft'
  | 'gold'
  | 'mediaScrim'
  | 'inkOnMedia';

export function toneColor(theme: Theme, name: Tone): ColorValue {
  return name in theme.colors
    ? theme.colors[name as keyof Theme['colors']]
    : (theme[name as Exclude<Tone, keyof Theme['colors']>] as ColorValue);
}
