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

// Bricolage Grotesque for display, Inter for body (DESIGN.md section 3).
//
// These are STATIC per-weight files from @expo-google-fonts, so the weight is
// part of the family name and `fontWeight` is not used anywhere below. Putting
// fontWeight on top of a static face asks the platform to invent the missing
// weight: Android draws synthetic bold and iOS picks the nearest system face,
// and the two stop matching. One family per weight is the only way both agree.
//
// DESIGN.md asks for body 350; Inter ships 300 and 400, and 300 is the one that
// keeps the page light, which was the point of asking for 350.
const DISPLAY_600 = 'BricolageGrotesque_600SemiBold';

const BODY = {
  300: 'Inter_300Light',
  400: 'Inter_400Regular',
  500: 'Inter_500Medium',
  600: 'Inter_600SemiBold',
  700: 'Inter_700Bold',
} as const;

export type BodyWeight = keyof typeof BODY;

// The only sanctioned way to change weight outside this file. A component that
// writes fontWeight gets synthetic bold; one that writes a family name by hand
// puts a font decision outside the theme.
export const weight = (w: BodyWeight): TextStyle => ({ fontFamily: BODY[w] });

// Everything the app has to load before it draws its first glyph.
export const fontsToLoad = [DISPLAY_600, ...Object.values(BODY)] as const;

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
  screen: { fontFamily: DISPLAY_600, fontSize: 30, lineHeight: 36, letterSpacing: -0.75 },
  store: { fontFamily: DISPLAY_600, fontSize: 20, lineHeight: 26, letterSpacing: -0.5 },
  nav: { fontFamily: BODY[500], fontSize: 16.5, lineHeight: 21 },
  item: { fontFamily: BODY[500], fontSize: 15.5, lineHeight: 20 },
  price: { fontFamily: BODY[600], fontSize: 16, lineHeight: 21, fontVariant: ['tabular-nums'] },
  body: { fontFamily: BODY[300], fontSize: 14.5, lineHeight: 21 },
  meta: { fontFamily: BODY[400], fontSize: 12.5, lineHeight: 17 },
  sec: {
    fontFamily: BODY[600],
    fontSize: 11.5,
    lineHeight: 14,
    letterSpacing: 1.38,
    textTransform: 'uppercase',
  },
  lbl: { fontFamily: BODY[400], fontSize: 15, lineHeight: 20 },
};

// A barra do app, e onde o título dela comeca. A barra centra um bloco de
// duas linhas (nome da marca + linha de apoio), então o topo desse bloco fica
// a `titleTop` da área segura. Uma aba que não tem barra -- Pedidos,
// Mensagens, Perfil -- põe o mesmo valor acima do próprio conteúdo, e as
// quatro abas passam a começar na mesma altura (DESIGN.md 12.1). Calculado e
// não digitado: mexer na altura da barra ou na escala tipográfica reposiciona
// as três telas junto.
export const appBarHeight = 64;

export const titleTop =
  (appBarHeight - ((type.store.lineHeight ?? 0) + (type.meta.lineHeight ?? 0))) / 2;

// 150-250 ms on most transitions; motion communicates state and nothing else
// (DESIGN.md section 8).
export const motion = { fast: 150, base: 200, slow: 250 } as const;
