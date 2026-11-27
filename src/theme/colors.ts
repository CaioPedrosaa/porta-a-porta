import { Platform, PlatformColor, type ColorValue } from 'react-native';

import { palette } from './palette';

// Chrome comes from the system: it resolves on the device and honours "increase
// contrast" on iOS, which a table of hex never does. Brand and status stay
// explicit (brand.ts) because they are not platform concepts.
const platform = (ios: string, android: string, fallback: ColorValue): ColorValue =>
  Platform.select({
    ios: PlatformColor(ios),
    android: PlatformColor(android),
    default: fallback,
  })!;

export const colors = {
  surface: platform('systemBackground', '?attr/colorSurface', palette.light.surface),
  surface2: platform('systemBackground', '?attr/colorSurface', palette.light.surface2),
  surface3: platform(
    'secondarySystemBackground',
    '?attr/colorSurfaceVariant',
    palette.light.surface3
  ),
  line: platform('separator', '?attr/colorOutlineVariant', palette.light.line),
  ink: platform('label', '?attr/colorOnSurface', palette.light.ink),
  ink2: platform('secondaryLabel', '?attr/colorOnSurfaceVariant', palette.light.ink2),
  ink3: platform('tertiaryLabel', '?attr/colorOnSurfaceVariant', palette.light.ink3),
} as const;

export type ChromeToken = keyof typeof colors;
