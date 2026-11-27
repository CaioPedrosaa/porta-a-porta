// The test that replaces the row level security a local SQLite does not have
// (plano-p1.md item 4.4). It runs on a real engine: a mock that records SQL
// strings would pass a query whose WHERE clause forgot the condominium, which
// is the exact bug this is here to catch.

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
  createOrder,
  createProduct,
  createReview,
  getActiveInvite,
  getMessagesByOrder,
  getMessagesByOrderForParticipant,
  getOrderDetails,
  getOrderDetailsForBuyer,
  getOrders,
  getOrdersBySeller,
  getProducts,
  getProductsBySeller,
  getResidents,
  getReviewsBySeller,
  getSellerMonthlySales,
  getSellerRating,
  getSellerRecentSales,
  getSellerSalesSummary,
  getUserProfile,
  sendMessage,
  setResidentStatus,
  updateOrderStatus,
} from '../database';
import { migrate } from '../migrations';
import { forTenant } from '../tenant';

import type { Database } from '../connection';
import type { Session } from '../session';

let db: Database & { close: () => void };
let a: Building;
let b: Building;

// Sessions as the app builds them: the logged-in user and the building that
// user's row points at.
const vendedorDe = (building: Building): Session => ({
  usuarioId: building.vendedorId,
  condominioId: building.condominioId,
});

const compradorDe = (building: Building): Session => ({
  usuarioId: building.compradorId,
  condominioId: building.condominioId,
});

const sindicoDe = (building: Building): Session => ({
  usuarioId: building.sindicoId,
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

const texto = (value: unknown) => JSON.stringify(value);

describe('Isolamento entre condomínios (P1 item 4.4)', () => {
  test('10. getProducts na sessão A não devolve nenhum produto de B', async () => {
    const produtos = await getProducts(compradorDe(a));

    expect(produtos).toHaveLength(2);
    expect(produtos.map((produto) => produto.titulo).sort()).toEqual([
      'Bolo da Ana',
      'Pão da Ana',
    ]);
    expect(texto(produtos)).not.toContain('Bia');
  });

  test('11. nenhuma listagem da sessão A devolve linha de B', async () => {
    const vendedorA = vendedorDe(a);
    const compradorA = compradorDe(a);

    const listagens: Record<string, unknown> = {
      getOrders: await getOrders(compradorA),
      getOrdersBySeller: await getOrdersBySeller(vendedorA),
      getProductsBySeller: await getProductsBySeller(vendedorA, a.vendedorId),
      getReviewsBySeller: await getReviewsBySeller(vendedorA, a.vendedorId),
      getMessagesByOrder: await getMessagesByOrder(compradorA, a.pedidoId),
      getSellerSalesSummary: await getSellerSalesSummary(vendedorA),
      getSellerRecentSales: await getSellerRecentSales(vendedorA),
      getSellerMonthlySales: await getSellerMonthlySales(
        vendedorA,
        new Date().getFullYear()
      ),
      getSellerRating: await getSellerRating(vendedorA, a.vendedorId),
      getOrderDetails: await getOrderDetails(compradorA, a.pedidoId),
      getUserProfile: await getUserProfile(compradorA),
    };

    for (const [nome, resultado] of Object.entries(listagens)) {
      // 'Bia', 'Breno', 'Bruno', 'Beta': qualquer nome do prédio B dentro do
      // resultado de A é vazamento.
      expect(`${nome}: ${texto(resultado)}`).not.toMatch(
        /Bia|Breno|Bruno|Bela|Beta/
      );
    }

    // E as listas de A continuam trazendo o que é de A -- um filtro que
    // devolve lista vazia também "não vaza", e não é isso que se quer.
    expect(listagens.getOrders).toHaveLength(1);
    expect(listagens.getOrdersBySeller).toHaveLength(1);
    expect(listagens.getProductsBySeller).toHaveLength(2);
    expect(listagens.getReviewsBySeller).toHaveLength(1);
    expect(listagens.getMessagesByOrder).toHaveLength(1);
    expect(listagens.getSellerSalesSummary).toEqual({
      totalPedidos: 1,
      faturamentoTotal: 30,
    });
  });

  test('11b. o vendedor de B, pela sessão de A, não traz os dados dele', async () => {
    // O id existe no banco, mas é de outro prédio: erro, não lista vazia.
    await expect(
      getProductsBySeller(vendedorDe(a), b.vendedorId)
    ).rejects.toThrow('não é do seu condomínio');

    await expect(
      getReviewsBySeller(vendedorDe(a), b.vendedorId)
    ).rejects.toThrow('não é do seu condomínio');

    await expect(
      getSellerRating(vendedorDe(a), b.vendedorId)
    ).rejects.toThrow('não é do seu condomínio');
  });

  test('12. pedir detalhe de um pedido de B estando em A dá erro, não dados', async () => {
    await expect(
      getOrderDetailsForBuyer(compradorDe(a), b.pedidoId)
    ).rejects.toThrow('não tem permissão');

    // E a listagem crua do mesmo pedido volta vazia, nunca com os itens de B.
    expect(await getOrderDetails(compradorDe(a), b.pedidoId)).toEqual([]);

    await expect(
      getMessagesByOrderForParticipant(compradorDe(a), b.pedidoId)
    ).rejects.toThrow('não tem permissão');

    expect(await getMessagesByOrder(compradorDe(a), b.pedidoId)).toEqual([]);
  });

  test('13. mandar mensagem numa conversa de B estando em A é recusado', async () => {
    await expect(
      sendMessage(compradorDe(a), { pedidoId: b.pedidoId, texto: 'oi' })
    ).rejects.toThrow('não tem permissão');

    const mensagens = await db.getAllAsync<{ total: number }>(
      'SELECT COUNT(*) AS total FROM mensagem_chat WHERE pedido_id = ?',
      b.pedidoId
    );

    expect(mensagens[0].total).toBe(1);
  });

  test('13b. avançar o status de um pedido de B estando em A é recusado', async () => {
    await expect(
      updateOrderStatus(vendedorDe(a), b.pedidoId, 'ACEITO')
    ).rejects.toThrow('não tem permissão');

    const pedido = await db.getFirstAsync<{ status_entrega: string }>(
      'SELECT status_entrega FROM pedido WHERE id = ?',
      b.pedidoId
    );

    expect(pedido?.status_entrega).toBe('FINALIZADO');
  });

  test('13c. avaliar um pedido de B estando em A é recusado', async () => {
    await expect(
      createReview(compradorDe(a), {
        pedidoId: b.pedidoId,
        vendedorId: b.vendedorId,
        nota: 1,
        comentario: 'não deveria entrar',
      })
    ).rejects.toThrow('não tem permissão');

    const avaliacoes = await db.getAllAsync<{ total: number }>(
      'SELECT COUNT(*) AS total FROM avaliacao WHERE pedido_id = ?',
      b.pedidoId
    );

    expect(avaliacoes[0].total).toBe(1);
  });

  test('14. criar produto na sessão A grava o condominio_id de A', async () => {
    const produtoId = await createProduct(vendedorDe(a), {
      titulo: 'Torta nova',
      descricao: 'Feita hoje',
      preco: 42,
    });

    const linha = await db.getFirstAsync<{
      condominio_id: number;
      vendedor_id: number;
    }>('SELECT condominio_id, vendedor_id FROM produto WHERE id = ?', produtoId);

    expect(linha?.condominio_id).toBe(a.condominioId);
    expect(linha?.vendedor_id).toBe(a.vendedorId);
    // E não aparece na vitrine de B.
    expect(texto(await getProducts(compradorDe(b)))).not.toContain(
      'Torta nova'
    );
  });

  test('14b. um produto de B não entra num pedido feito em A', async () => {
    await expect(
      createOrder(compradorDe(a), {
        janelaHorario: 'A combinar',
        itens: [
          { produtoId: b.produtoIds[0], quantidade: 1, precoUnitario: 40 },
        ],
      })
    ).rejects.toThrow('não é do seu condomínio');
  });

  test('21. síndico de A não vê morador pendente de B, nem age sobre ele', async () => {
    const pendentes = await getResidents(sindicoDe(a), 'PENDENTE');

    expect(pendentes.map((morador) => morador.nome)).toEqual(['Alex Pendente']);

    await expect(
      setResidentStatus(sindicoDe(a), b.pendenteId, 'CONFIRMADO')
    ).rejects.toThrow('não está aguardando confirmação');

    const pendenteDeB = await db.getFirstAsync<{ status: string }>(
      'SELECT status FROM usuario WHERE id = ?',
      b.pendenteId
    );

    expect(pendenteDeB?.status).toBe('PENDENTE');
  });

  test('22. quem não é síndico não consegue abrir o painel do síndico', async () => {
    await expect(getResidents(vendedorDe(a), 'PENDENTE')).rejects.toThrow(
      'Só o síndico'
    );

    await expect(getActiveInvite(compradorDe(a))).rejects.toThrow(
      'Só o síndico'
    );

    await expect(
      setResidentStatus(vendedorDe(a), a.pendenteId, 'CONFIRMADO')
    ).rejects.toThrow('Só o síndico');
  });

  test('o executor recusa uma query sem a fronteira de condomínio', async () => {
    const tenant = forTenant(compradorDe(a));

    await expect(tenant.all('SELECT id FROM produto')).rejects.toThrow(
      'Query sem fronteira de condomínio'
    );
  });
});
