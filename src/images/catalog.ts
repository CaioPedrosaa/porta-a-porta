import type { ImageSourcePropType } from 'react-native';

// Why a key in the database and not a path: a bundled asset is not a string.
// `require` hands Metro a module id (a number), and it has to be written out
// literally -- Metro resolves it when it builds the bundle, so a path put
// together at runtime resolves to nothing. Meanwhile the photo travels as TEXT
// from `produto.foto_url` all the way to <Image>.
//
// So the column keeps a short key and this map is the only place that knows
// which file the key stands for. Renaming a file touches one line here instead
// of a row in the database on every phone that already installed the app.
//
// Store keys carry a `loja-` prefix so a store and a dish can never collide.
const bundled: Record<string, ImageSourcePropType> = {
  'misto-quente': require('../../assets/produtos/misto-quente.jpg'),
  'hamburguer-duplo': require('../../assets/produtos/hamburguer-duplo.jpg'),
  'bolo-chocolate': require('../../assets/produtos/bolo-chocolate.jpg'),
  'suco-natural': require('../../assets/produtos/suco-natural.jpg'),
  coxinha: require('../../assets/produtos/coxinha.jpg'),
  marmita: require('../../assets/produtos/marmita.jpg'),
  'pao-fermentacao': require('../../assets/produtos/pao-fermentacao.jpg'),
  brigadeiro: require('../../assets/produtos/brigadeiro.jpg'),
  'cafe-coado': require('../../assets/produtos/cafe-coado.jpg'),
  'pizza-calabresa': require('../../assets/produtos/pizza-calabresa.jpg'),
  calzone: require('../../assets/produtos/calzone.jpg'),
  focaccia: require('../../assets/produtos/focaccia.jpg'),
  'acai-500ml': require('../../assets/produtos/acai-500ml.jpg'),
  'suco-vermelho': require('../../assets/produtos/suco-vermelho.jpg'),
  'bowl-iogurte': require('../../assets/produtos/bowl-iogurte.jpg'),
  combinado: require('../../assets/produtos/combinado.jpg'),
  gyoza: require('../../assets/produtos/gyoza.jpg'),
  yakisoba: require('../../assets/produtos/yakisoba.jpg'),

  'loja-roberta': require('../../assets/lojas/roberta.jpg'),
  'loja-caio': require('../../assets/lojas/caio.jpg'),
  'loja-davi': require('../../assets/lojas/davi.jpg'),
  'loja-pizza': require('../../assets/lojas/pizza.jpg'),
  'loja-acai': require('../../assets/lojas/acai.jpg'),
  'loja-japonesa': require('../../assets/lojas/japonesa.jpg'),
};

/**
 * Turns what the database stored into something <Image> accepts.
 *
 * Three cases, and the remote one has to stay: a product a neighbour creates
 * goes through `createProduct`, which still writes whatever URL they typed.
 * Only the seed speaks in keys.
 */
export function resolveImage(
  value: string | null | undefined
): ImageSourcePropType | null {
  if (!value) return null;

  const asset = bundled[value];
  if (asset) return asset;

  if (/^https?:\/\//i.test(value)) return { uri: value };

  // A key that no longer exists falls through to the tinted placeholder rather
  // than to a broken frame: a photo that went missing should look like no
  // photo, not like a bug.
  return null;
}

/** Only for tests and tooling: which keys the bundle actually carries. */
export const bundledKeys = Object.keys(bundled);
