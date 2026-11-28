// O seed roda contra o motor de verdade, não contra um mock que guarda
// strings de SQL: o que se quer provar aqui é o estado em que o banco fica
// depois dele, e uma dupla execução que não duplica nada.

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
import { resetDatabaseConnection } from '../connection';
import { getOrders } from '../database';
import { initializeDatabase, seedDatabase } from '../setup';

import type { Database } from '../connection';
import type { Session } from '../session';

let db: Database & { close: () => void };

async function sessionOf(email: string): Promise<Session> {
  const row = await db.getFirstAsync<{ id: number; condominio_id: number }>(
    `SELECT id, condominio_id FROM usuario WHERE email = ?`,
    email
  );

  if (!row) throw new Error(`O seed não criou ${email}.`);

  return { usuarioId: row.id, condominioId: row.condominio_id };
}

const count = async (sql: string, ...params: unknown[]) =>
  (await db.getFirstAsync<{ total: number }>(sql, ...(params as never[])))?.total ?? 0;

beforeEach(async () => {
  db = openTestDatabase();
  (SQLite.openDatabaseAsync as jest.Mock).mockResolvedValue(db);
  resetDatabaseConnection();

  await initializeDatabase();
  await seedDatabase();
});

afterEach(() => {
  db.close();
  resetDatabaseConnection();
});

describe('o seed deixa a avaliação alcançável', () => {
  // A reprodução do defeito de 28/11: antes deste seed o banco não tinha
  // pedido nenhum, a aba Pedidos abria vazia e "Avaliar" -- que só existe em
  // pedido FINALIZADO -- não tinha de onde ser tocado. O comprador não
  // consegue chegar lá sozinho: quem avança o status é o vendedor.
  it('cada morador abre o app com um pedido finalizado para avaliar', async () => {
    const moradores = [
      'roberta@email.com',
      'caio@email.com',
      'marina@email.com',
      'thiago@email.com',
      'helena@email.com',
      'davi@email.com',
    ];

    for (const email of moradores) {
      const pedidos = await getOrders(await sessionOf(email));
      // `getOrders` devolve o rótulo do comprador, não a coluna: é
      // 'Pedido Finalizado', que `statusOf` normaliza de volta para
      // FINALIZADO -- a mesma comparação que a linha de Pedidos faz para
      // decidir se mostra "Avaliar".
      const finalizados = pedidos.filter((pedido) => pedido.status === 'Pedido Finalizado');

      expect(finalizados).toHaveLength(1);
      expect(finalizados[0].price).toBeGreaterThan(0);
      // O vendedor é outra pessoa: ninguém compra de si mesmo no seed.
      expect(finalizados[0].seller).not.toBe('');
    }
  });

  it('o pedido do morador é de um vizinho, nunca dele mesmo', async () => {
    const proprios = await count(
      `SELECT COUNT(*) AS total
         FROM pedido
         INNER JOIN item_pedido ON item_pedido.pedido_id = pedido.id
         INNER JOIN produto ON produto.id = item_pedido.produto_id
        WHERE produto.vendedor_id = pedido.comprador_id`
    );

    expect(proprios).toBe(0);
  });

  it('rodar o seed de novo não cria um segundo pedido', async () => {
    const antes = await count(`SELECT COUNT(*) AS total FROM pedido`);
    const itensAntes = await count(`SELECT COUNT(*) AS total FROM item_pedido`);

    expect(antes).toBe(6);

    await seedDatabase();
    await seedDatabase();

    expect(await count(`SELECT COUNT(*) AS total FROM pedido`)).toBe(antes);
    expect(await count(`SELECT COUNT(*) AS total FROM item_pedido`)).toBe(itensAntes);
  });

  it('todo pedido semeado tem exatamente um item, com preço do produto', async () => {
    const soltos = await count(
      `SELECT COUNT(*) AS total
         FROM pedido
        WHERE NOT EXISTS (
          SELECT 1 FROM item_pedido WHERE item_pedido.pedido_id = pedido.id
        )`
    );

    const precoErrado = await count(
      `SELECT COUNT(*) AS total
         FROM item_pedido
         INNER JOIN produto ON produto.id = item_pedido.produto_id
        WHERE item_pedido.preco_unitario <> produto.preco`
    );

    expect(soltos).toBe(0);
    expect(precoErrado).toBe(0);
  });
});
