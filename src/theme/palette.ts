// The hex the design system is specified in (DESIGN.md section 2).
//
// On iOS and Android the chrome neutrals reach the screen through PlatformColor
// (see colors.ts), so these values are three things at once: the documented
// design spec, the fallback for platforms without semantic colors, and what the
// contrast ruler measures. Nothing else in the app may hold a hex literal.
export const palette = {
  light: {
    surface: '#FFFFFF',
    surface2: '#FFFFFF',
    surface3: '#F4F4F4',
    line: '#E2E2E2',
    ink: '#161616',
    ink2: '#595959',
    ink3: '#6D6D6D',
  },
  dark: {
    surface: '#191919',
    surface2: '#0A0A0A',
    surface3: '#242424',
    line: '#323232',
    ink: '#F2F2F2',
    ink2: '#A6A6A6',
    ink3: '#8F8F8F',
  },
} as const;

export type Scheme = keyof typeof palette;
export type NeutralToken = keyof (typeof palette)['light'];
