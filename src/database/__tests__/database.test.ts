
jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn(),
}));

import * as SQLite from 'expo-sqlite';
import {
  getProducts,
  getSellerSalesSummary,
  getSellerSalesByPeriod,
  getOrders,
} from '../database';
import { initializeDatabase, seedDatabase } from '../setup';

import type { Session } from '../session';

// Every repository function is scoped to a session now; these tests still
// check the SQL each one builds, so the session is the same for all of them.
const sessao: Session = { usuarioId: 2, condominioId: 1 };

const mockDatabase = {
  execAsync: jest.fn(),
  getFirstAsync: jest.fn(),
  runAsync: jest.fn(),
  getAllAsync: jest.fn(),
  withTransactionAsync: jest.fn(async (task: () => Promise<void>) => task()),
};

beforeAll(() => {
  (SQLite.openDatabaseAsync as jest.Mock).mockResolvedValue(
    mockDatabase
  );
});

beforeEach(() => {
  jest.clearAllMocks();

  (SQLite.openDatabaseAsync as jest.Mock).mockResolvedValue(
    mockDatabase
  );
});

describe('Testes do banco de dados', () => {
  test('1. Deve criar as tabelas do banco de dados', async () => {
    await initializeDatabase();

    expect(mockDatabase.execAsync).toHaveBeenCalled();

    // O schema agora nasce da lista de migração, então ele está em um dos
    // execAsync da inicialização e não necessariamente no primeiro.
    const sql = mockDatabase.execAsync.mock.calls
      .map((call) => String(call[0]))
      .join('\n');

    expect(sql).toContain(
      'CREATE TABLE IF NOT EXISTS condominio'
    );
    expect(sql).toContain(
      'CREATE TABLE IF NOT EXISTS mensagem_chat'
    );
  });

  test('2. Deve consultar os produtos ativos', async () => {
    const produtos = [
      {
        id: 1,
        titulo: 'Misto Quente',
        descricao: 'Misto quente artesanal',
        preco: 29.5,
        foto_url: null,
      },
      {
        id: 2,
        titulo: 'Hamburguer Duplo',
        descricao: 'Hamburguer artesanal',
        preco: 39.9,
        foto_url: null,
      },
    ];

    mockDatabase.getAllAsync.mockResolvedValue(produtos);

    const resultado = await getProducts(sessao);

    expect(resultado).toEqual(produtos);
    expect(mockDatabase.getAllAsync).toHaveBeenCalled();

    const sql = mockDatabase.getAllAsync.mock.calls[0][0];

   expect(sql).toContain("WHERE produto.status = 'ATIVO'");
expect(sql).toContain('ORDER BY produto.id');
  });

  
test('3. Deve verificar os dados antes de evitar duplicações', async () => {
  // O seed pergunta o id do condomínio, o do síndico e o de cada vendedor
  // do cardápio de demonstração -- todos respondem a mesma linha aqui.
  mockDatabase.getFirstAsync.mockResolvedValue({ id: 1 });

  mockDatabase.getAllAsync.mockResolvedValue([
    { id: 1, titulo: 'Misto Quente', status: 'ATIVO' },
  ]);

  // O que o expo-sqlite devolve de verdade num runAsync. O seed lê o
  // `changes` do pedido de demonstração para saber se chegou a inserir, e um
  // mock que devolve undefined fingiria uma API que não existe.
  mockDatabase.runAsync.mockResolvedValue({ changes: 1, lastInsertRowId: 1 });

  await seedDatabase();

  expect(mockDatabase.getFirstAsync).toHaveBeenCalled();
  expect(mockDatabase.runAsync).toHaveBeenCalled();

  const comandos = mockDatabase.runAsync.mock.calls.map(
    (call) => call[0] as string
  );

  // Todo INSERT do seed é guardado: rodar duas vezes não pode duplicar nada.
  const inserts = comandos.filter((sql) => sql.includes('INSERT INTO'));

  expect(inserts.length).toBeGreaterThan(0);
  expect(inserts.every((sql) => sql.includes('WHERE NOT EXISTS'))).toBe(true);

  // Os UPDATE existem porque o INSERT é pulado em quem já tem o banco, e aí a
  // foto nova nunca chegaria. Eles também têm que ser guardados -- por isso a
  // condição que impede de sobrescrever foto que não seja nula ou hotlink
  // antigo -- senão o seed passaria por cima de escolha do morador.
  const updates = comandos.filter((sql) => sql.includes('UPDATE '));

  expect(updates.length).toBeGreaterThan(0);
  expect(
    updates.every(
      (sql) => sql.includes('foto_url IS NULL') || sql.includes("LIKE 'http%'")
    )
  ).toBe(true);
});

test('4. O resumo de vendas conta só pedido FINALIZADO (D4)', async () => {
  mockDatabase.getFirstAsync.mockResolvedValue({
    totalPedidos: 0,
    faturamentoTotal: 0,
  });

  await getSellerSalesSummary(sessao);

  const sql = mockDatabase.getFirstAsync.mock.calls[0][0] as string;

  // O card da tela diz "Pedidos Finalizados": a query tem que dizer o mesmo.
  expect(sql).toContain("pedido.status_entrega = 'FINALIZADO'");
  expect(sql).not.toContain("!= 'CANCELADO'");
});

test('5. Resumo e receita por período filtram o mesmo status (D4)', async () => {
  mockDatabase.getFirstAsync.mockResolvedValue({
    totalPedidos: 0,
    faturamentoTotal: 0,
  });

  await getSellerSalesSummary(sessao);
  await getSellerSalesByPeriod(sessao, '2026-11-01T03:00:00.000Z', '2026-12-01T03:00:00.000Z');

  const [resumoSql, periodoSql] = mockDatabase.getFirstAsync.mock.calls.map(
    (call) => call[0] as string
  );

  const statusDoFiltro = (sql: string) =>
    sql.match(/pedido\.status_entrega\s*(!?=)\s*'(\w+)'/)?.slice(1).join(' ');

  expect(statusDoFiltro(resumoSql)).toBe(statusDoFiltro(periodoSql));
});

test('6. getOrders devolve data do pedido e vendedor (D7, D8)', async () => {
  mockDatabase.getAllAsync.mockResolvedValue([]);

  await getOrders(sessao);

  const sql = mockDatabase.getAllAsync.mock.calls[0][0] as string;

  expect(sql).toContain('pedido.data_pedido AS orderedAt');
  expect(sql).toContain('MIN(produto.vendedor_id) AS sellerId');
});
});
