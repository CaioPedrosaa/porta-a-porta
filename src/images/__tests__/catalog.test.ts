import { bundledKeys, resolveImage } from '../catalog';

describe('resolveImage', () => {
  it('gives nothing when there is no photo, so the placeholder takes over', () => {
    expect(resolveImage(null)).toBeNull();
    expect(resolveImage(undefined)).toBeNull();
    expect(resolveImage('')).toBeNull();
  });

  it('resolves a bundled key to an asset', () => {
    expect(resolveImage('coxinha')).not.toBeNull();
    expect(resolveImage('loja-roberta')).not.toBeNull();
  });

  // The seed speaks in keys, but createProduct still writes whatever URL a
  // neighbour typed. Dropping this branch would blank every photo they added.
  it('keeps a remote url working', () => {
    expect(resolveImage('https://example.com/foto.jpg')).toEqual({
      uri: 'https://example.com/foto.jpg',
    });
  });

  it('treats an unknown key as no photo rather than a broken frame', () => {
    expect(resolveImage('prato-que-nao-existe')).toBeNull();
    expect(resolveImage('/caminho/relativo.jpg')).toBeNull();
  });

  it('carries every photo the seed asks for', () => {
    expect(bundledKeys).toHaveLength(24);
  });
});
