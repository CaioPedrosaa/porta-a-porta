import { brand, type BrandToken } from './brand';
import { palette, type NeutralToken, type Scheme } from './palette';

// Contrast is measured, not eyeballed (DESIGN.md section 9.1). WCAG AA is the
// floor: 4.5:1 for body text, 3:1 for large text and for a graphic that carries
// meaning. This file is the ruler; the test in __tests__ is what runs it.
//
// It measures the token hex, not the pixels on a device: on iOS the chrome
// neutrals reach the screen through PlatformColor, so a device with "increase
// contrast" on renders better than this, never worse.

export const AA_BODY = 4.5;
export const AA_LARGE = 3;

export type Token = NeutralToken | BrandToken;

export function tokenHex(scheme: Scheme, token: Token): string {
  if (token in palette[scheme]) return palette[scheme][token as NeutralToken];

  return brand[scheme][token as BrandToken];
}

function channel(value: number): number {
  const srgb = value / 255;

  return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
}

export function luminance(hex: string): number {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;

  if (!/^[0-9a-fA-F]{6}$/.test(full)) {
    throw new Error(`Cor fora do formato esperado: ${hex}`);
  }

  const [r, g, b] = [0, 2, 4].map((i) => channel(parseInt(full.slice(i, i + 2), 16)));

  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(foreground: string, background: string): number {
  const a = luminance(foreground);
  const b = luminance(background);
  const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

  return Math.round(ratio * 100) / 100;
}

export type ContrastPair = {
  /** Where this pair shows up on screen, so a failure says what to go look at. */
  where: string;
  fg: Token;
  bg: Token;
  /** Body text needs 4.5:1; large text and meaningful graphics need 3:1. */
  level: 'body' | 'large';
};

// The hairline is deliberately absent: WCAG 1.4.11 covers interactive
// components and graphics that carry meaning, and a list separator carries
// none -- the row is delimited by layout and text. A separator forced to 3:1
// stops being a hairline and becomes a rule.
export const contrastPairs: ContrastPair[] = [
  // Neutrals on every surface they can land on.
  { where: 'titulo e nome sobre conteudo', fg: 'ink', bg: 'surface', level: 'body' },
  { where: 'titulo de tela sobre o canvas', fg: 'ink', bg: 'surface2', level: 'large' },
  { where: 'rotulo dentro de campo', fg: 'ink', bg: 'surface3', level: 'body' },
  { where: 'descricao sobre conteudo', fg: 'ink2', bg: 'surface', level: 'body' },
  { where: 'descricao sobre o canvas', fg: 'ink2', bg: 'surface2', level: 'body' },
  { where: 'descricao dentro de bloco de secao', fg: 'ink2', bg: 'surface3', level: 'body' },
  { where: 'metadado e timestamp sobre conteudo', fg: 'ink3', bg: 'surface', level: 'body' },
  { where: 'metadado sobre o canvas', fg: 'ink3', bg: 'surface2', level: 'body' },
  { where: 'placeholder dentro de campo', fg: 'ink3', bg: 'surface3', level: 'body' },

  // Brand.
  { where: 'icone e aba ativa sobre conteudo', fg: 'brand', bg: 'surface', level: 'body' },
  { where: 'icone e aba ativa sobre o canvas', fg: 'brand', bg: 'surface2', level: 'body' },
  { where: 'texto dentro de botao primario', fg: 'inkOn', bg: 'brand', level: 'body' },
  // Was grey on the brand colour and failed the ruler -- open finding of the
  // P0 (DESIGN.md section 11), closed here.
  { where: 'hora dentro do balao de mensagem enviada', fg: 'inkOn', bg: 'brand', level: 'body' },
  { where: 'texto sobre a marca suave', fg: 'brand', bg: 'brandSoft', level: 'body' },
  { where: 'titulo sobre a marca suave', fg: 'ink', bg: 'brandSoft', level: 'body' },

  // Status: the pill paints the text on its own soft background, and the same
  // ink is used as plain text on a list row.
  { where: 'pilula Aberta e Finalizado', fg: 'ok', bg: 'okSoft', level: 'body' },
  { where: 'status Finalizado sobre conteudo', fg: 'ok', bg: 'surface', level: 'body' },
  { where: 'pilula Pendente e Em preparo', fg: 'wait', bg: 'waitSoft', level: 'body' },
  { where: 'status Pendente sobre conteudo', fg: 'wait', bg: 'surface', level: 'body' },
  { where: 'pilula Aceito e A caminho', fg: 'go', bg: 'goSoft', level: 'body' },
  { where: 'status Aceito sobre conteudo', fg: 'go', bg: 'surface', level: 'body' },
  { where: 'pilula Cancelado', fg: 'stop', bg: 'stopSoft', level: 'body' },
  { where: 'erro e sair da conta sobre conteudo', fg: 'stop', bg: 'surface', level: 'body' },
  { where: 'estrela de avaliacao sobre conteudo', fg: 'gold', bg: 'surface', level: 'large' },
  { where: 'estrela de avaliacao sobre o canvas', fg: 'gold', bg: 'surface2', level: 'large' },
];

export function check(scheme: Scheme, pair: ContrastPair) {
  const ratio = contrast(tokenHex(scheme, pair.fg), tokenHex(scheme, pair.bg));
  const floor = pair.level === 'body' ? AA_BODY : AA_LARGE;

  return { ...pair, scheme, ratio, floor, passes: ratio >= floor };
}

export const schemes: Scheme[] = ['light', 'dark'];
