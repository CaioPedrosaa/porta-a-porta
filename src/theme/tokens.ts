import type { TextStyle } from 'react-native';

// Grid of 4 (DESIGN.md section 4). Screen layout uses these directly instead of
// a StyleSheet: there is no screen-level style left to name.
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

// Card radius stays between 12 and 16; a pill is only for a small control.
export const radius = { sm: 8, md: 12, lg: 16, pill: 999 } as const;

export const hairline = 1;

// How far a list separator is pushed in, by what opens the row (DESIGN.md
// section 4). The separator never runs under an avatar or a logo.
export const indent = { text: 18, avatar: 71, thumb: 77, logo: 83 } as const;

// Smallest touch target that still qualifies (DESIGN.md section 9.5).
export const touchTarget = 44;

// Bricolage Grotesque 600 for display, Inter 350 for body (DESIGN.md section 3)
// are not loaded yet: shipping a font file is its own task (plan section 7).
// Until then both fall back to the system family, and the swap is these two
// lines. React Native only accepts weights in hundreds, so body 350 renders as
// '300' and item 500 stays 500.
const DISPLAY_FAMILY: string | undefined = undefined;
const BODY_FAMILY: string | undefined = undefined;

// Which colour token each role paints itself with. The Text component reads
// this, so a role can never be used with the wrong ink.
export const typeInk = {
  screen: 'ink',
  store: 'ink',
  nav: 'ink',
  item: 'ink',
  price: 'ink',
  body: 'ink2',
  meta: 'ink3',
  sec: 'ink3',
  lbl: 'ink',
} as const;

export type TypeRole = keyof typeof typeInk;

// The display family has two jobs and only two: screen title and store name.
// Every control -- button, tab, chip, field, pill, form label, nav bar -- is
// body, always (DESIGN.md section 3, decision closed on 27/11).
export const type: Record<TypeRole, TextStyle> = {
  screen: { fontFamily: DISPLAY_FAMILY, fontSize: 30, fontWeight: '600', lineHeight: 36 },
  store: { fontFamily: DISPLAY_FAMILY, fontSize: 20, fontWeight: '600', lineHeight: 26 },
  nav: { fontFamily: BODY_FAMILY, fontSize: 16.5, fontWeight: '500' },
  item: { fontFamily: BODY_FAMILY, fontSize: 15.5, fontWeight: '500', lineHeight: 20 },
  price: {
    fontFamily: BODY_FAMILY,
    fontSize: 16,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  body: { fontFamily: BODY_FAMILY, fontSize: 14.5, fontWeight: '300', lineHeight: 21 },
  meta: { fontFamily: BODY_FAMILY, fontSize: 12.5, fontWeight: '400', lineHeight: 17 },
  sec: {
    fontFamily: BODY_FAMILY,
    fontSize: 11.5,
    fontWeight: '600',
    letterSpacing: 1.38,
    textTransform: 'uppercase',
  },
  lbl: { fontFamily: BODY_FAMILY, fontSize: 15, fontWeight: '400' },
};

// 150-250 ms on most transitions; motion communicates state and nothing else
// (DESIGN.md section 8).
export const motion = { fast: 150, base: 200, slow: 250 } as const;
