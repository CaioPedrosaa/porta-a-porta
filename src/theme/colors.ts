import { Platform, PlatformColor, type ColorValue } from 'react-native';

import { palette, type Scheme } from './palette';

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

// O que o app realmente usa. A diferença para a tabela acima são as duas
// tintas de texto secundário.
//
// `secondaryLabel` e `tertiaryLabel` são translúcidos: 60% e 30% de
// (60,60,67). Medido no simulador, em claro, o texto de apoio chegava à tela
// a 3,44:1 e o rótulo de seção a 1,72:1 contra o branco -- bem abaixo do piso
// de 4,5:1 que a seção 9 do DESIGN.md chama de regra. A régua de contraste não
// pegava porque mede o hex da paleta (6,9:1 e 5,0:1), que era exatamente o
// valor que nunca chegava ao pixel.
//
// Então texto secundário passa a vir da paleta, por tema, e o cromo --
// superfícies, separador e a tinta principal, que é opaca -- continua com o
// sistema, que é quem sabe responder ao "aumentar contraste" do aparelho.
export function chromeFor(scheme: Scheme) {
  return {
    ...colors,
    ink2: palette[scheme].ink2 as ColorValue,
    ink3: palette[scheme].ink3 as ColorValue,
  } as const;
}
