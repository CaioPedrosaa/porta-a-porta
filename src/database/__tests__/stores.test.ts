// The showcase by store, proved on a real engine (plano-p2.md section 5, items
// 1 to 6). The isolation test next door says why a mock does not do: a
// recorded SQL string passes even when the WHERE clause forgot the building.

jest.mock('expo-crypto', () => {
  const nodeCrypto = require('node:crypto');

  return {
    CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
    digestStringAsync: async (_algorithm: string, data: string) =>
      nodeCrypto.createHash('sha256').update(data).digest('hex'),
    getRandomBytesAsync: async (size: number) =>
      new Uint8Array(nodeCrypto.randomBytes(size)),
  };
});

jest.mock('expo-sqlite', () => ({ openDatabaseAsync: jest.fn() }));

import * as SQLite from 'expo-sqlite';

import { openTestDatabase } from '../../testing/sqlite';
import { seedTwoCondominiums, type Building } from '../../testing/twoCondominiums';
import { resetDatabaseConnection } from '../connection';
import {
  createProduct,
  deactivateProduct,
  getProductsBySeller,
  getStores,
} from '../database';
import { migrate } from '../migrations';

import type { Database } from '../connection';
import type { Session } from '../session';

let db: Database & { close: () => void };
let a: Building;
let b: Building;

const vendedorDe = (building: Building): Session => ({
  usuarioId: building.vendedorId,
  condominioId: building.condominioId,
});

const compradorDe = (building: Building): Session => ({
  usuarioId: building.compradorId,
  condominioId: building.condominioId,
});

beforeEach(async () => {
  resetDatabaseConnection();
  db = openTestDatabase();
  (SQLite.openDatabaseAsync as jest.Mock).mockResolvedValue(db);

  await migrate(db);

  const buildings = await seedTwoCondominiums(db);

  a = buildings.a;
  b = buildings.b;
});

afterEach(() => {
  db.close();
  resetDatabaseConnection();
});

describe('Vitrine por loja (P2 itens 1 a 6)', () => {
  test('1. getStores numa sessão de A não devolve nenhum vendedor de B', async () => {
    const lojas = await getStores(compradorDe(a));

    expect(lojas.map((loja) => loja.nome_vendedor)).toEqual(['Ana Vendedora']);
    expect(JSON.stringify(lojas)).not.toMatch(/Bia|Breno|Bruno|Bela|Beta/);

    // E a vitrine de B continua trazendo o que é de B: um filtro que devolve
    // lista vazia também não vaza, e não é isso que se quer.
    const lojasDeB = await getStores(compradorDe(b));

    expect(lojasDeB.map((loja) => loja.nome_vendedor)).toEqual(['Bia Vendedora']);
    expect(lojasDeB[0].vendedor_id).toBe(b.vendedorId);
  });

  test('2. vendedor sem nenhum produto ativo não aparece na vitrine', async () => {
    // O comprador de A não tem produto nenhum: não é loja.
    const antes = await getStores(compradorDe(a));

    expect(antes.map((loja) => loja.vendedor_id)).not.toContain(a.compradorId);

    // Ele publica um, vira loja, desativa, e sai da vitrine de novo.
    const produtoId = await createProduct(compradorDe(a), {
      titulo: 'Pudim do Artur',
      descricao: 'Feito hoje',
      preco: 18,
    });

    const comLoja = await getStores(compradorDe(a));

    expect(comLoja.map((loja) => loja.vendedor_id)).toContain(a.compradorId);

    await deactivateProduct(compradorDe(a), produtoId);

    const depois = await getStores(compradorDe(a));

    expect(depois.map((loja) => loja.vendedor_id)).not.toContain(a.compradorId);
  });

  test('3. a contagem de itens bate com o SELECT de produtos ativos', async () => {
    await createProduct(vendedorDe(a), {
      titulo: 'Torta da Ana',
      descricao: 'Nova',
      preco: 50,
    });

    const inativo = await createProduct(vendedorDe(a), {
      titulo: 'Sonho da Ana',
      descricao: 'Fora do ar',
      preco: 9,
    });

    await deactivateProduct(vendedorDe(a), inativo);

    const [loja] = await getStores(compradorDe(a));

    const contagem = await db.getFirstAsync<{ total: number }>(
      `SELECT COUNT(*) AS total FROM produto
        WHERE vendedor_id = $vendedorId
          AND condominio_id = $condominioId
          AND status = 'ATIVO'`,
      { $vendedorId: a.vendedorId, $condominioId: a.condominioId }
    );

    expect(loja.total_itens).toBe(contagem?.total);
    expect(loja.total_itens).toBe(3);
  });

  test('4. loja sem avaliação volta sem nota, não com zero', async () => {
    const [comNota] = await getStores(compradorDe(a));

    expect(comNota.media).toBe(5);
    expect(comNota.total_avaliacoes).toBe(1);

    await createProduct(compradorDe(a), {
      titulo: 'Pudim do Artur',
      descricao: 'Primeira venda ainda não aconteceu',
      preco: 18,
    });

    const nova = (await getStores(compradorDe(a))).find(
      (loja) => loja.vendedor_id === a.compradorId
    );

    // `null` é "ainda não tem nota". Zero seria uma nota ruim, que é outra
    // coisa -- a tela escreve "Sem avaliações ainda" (DESIGN.md seção 11).
    expect(nova?.media).toBeNull();
    expect(nova?.total_avaliacoes).toBe(0);
  });

  test('6. o recorte do comprador esconde o inativo; o vendedor continua vendo', async () => {
    const inativo = await createProduct(vendedorDe(a), {
      titulo: 'Sonho da Ana',
      descricao: 'Fora do ar',
      preco: 9,
    });

    await deactivateProduct(vendedorDe(a), inativo);

    const cardapio = await getProductsBySeller(compradorDe(a), a.vendedorId, {
      activeOnly: true,
    });

    expect(cardapio.map((produto) => produto.titulo).sort()).toEqual([
      'Bolo da Ana',
      'Pão da Ana',
    ]);
    expect(cardapio.every((produto) => produto.status === 'ATIVO')).toBe(true);

    // A tela do vendedor chama sem recorte e continua enxergando o inativo,
    // que é o que permite reativá-lo.
    const daVendedora = await getProductsBySeller(vendedorDe(a), a.vendedorId);

    expect(daVendedora).toHaveLength(3);
    expect(
      daVendedora.filter((produto) => produto.status !== 'ATIVO').map((p) => p.titulo)
    ).toEqual(['Sonho da Ana']);
  });
});
