import { brand } from '../brand';
import { AA_BODY, check, contrast, contrastPairs, schemes, tokenHex } from '../contrast';
import { palette } from '../palette';

describe('Regua de contraste (DESIGN.md secao 9.1)', () => {
  it('1. Calcula as razoes de referencia do WCAG', () => {
    expect(contrast('#000000', '#FFFFFF')).toBe(21);
    expect(contrast('#FFFFFF', '#FFFFFF')).toBe(1);
    // Valor de referencia publicado para #767676 sobre branco.
    expect(contrast('#767676', '#FFFFFF')).toBeCloseTo(4.54, 1);
  });

  it.each(schemes)('2. Nenhuma reprovacao no tema %s', (scheme) => {
    const failures = contrastPairs
      .map((pair) => check(scheme, pair))
      .filter((result) => !result.passes)
      .map((r) => `${r.where}: ${r.fg} sobre ${r.bg} = ${r.ratio}:1 (piso ${r.floor}:1)`);

    expect(failures).toEqual([]);
  });

  it('3. A marca aprovada esta em uso e o vermelho antigo saiu', () => {
    expect(brand.light.brand).toBe('#1F6E68');
    expect(brand.dark.brand).toBe('#7FD2C6');

    const every = JSON.stringify([palette, brand]).toLowerCase();
    expect(every).not.toContain('#e74747');
    expect(every).not.toContain('#d94a4a');
  });

  it('4. A hora no balao enviado passa AA nos dois temas', () => {
    for (const scheme of schemes) {
      const ratio = contrast(tokenHex(scheme, 'inkOn'), tokenHex(scheme, 'brand'));
      expect(ratio).toBeGreaterThanOrEqual(AA_BODY);
    }
  });

  it('5. Todo token de cor e hex de 6 digitos', () => {
    const hexes = [
      ...Object.values(palette.light),
      ...Object.values(palette.dark),
      ...Object.values(brand.light),
      ...Object.values(brand.dark),
    ];

    for (const hex of hexes) expect(hex).toMatch(/^#[0-9A-F]{6}$/);
  });
});
