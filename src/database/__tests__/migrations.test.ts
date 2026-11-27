// expo-crypto is a native module; in jest it runs on node's own crypto, so the
// algorithm under test is the real SHA-256 and only the bridge is replaced.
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

import { openTestDatabase } from '../../testing/sqlite';
import {
  LATEST_VERSION,
  currentVersion,
  migrate,
  migrations,
} from '../migrations';
import { isHashed, verifyPassword } from '../password';

import type { Database } from '../connection';

const tableNames = async (db: Database) =>
  (
    await db.getAllAsync<{ name: string }>(
      `SELECT name FROM sqlite_master
       WHERE type = 'table' AND name NOT LIKE 'sqlite_%'
       ORDER BY name`
    )
  ).map((table) => table.name);

describe('Migração versionada (P1 item 4.1)', () => {
  let db: Database & { close: () => void };

  beforeEach(() => {
    db = openTestDatabase();
  });

  afterEach(() => {
    db.close();
  });

  test('1. instalação limpa chega na última versão com todas as tabelas', async () => {
    expect(await currentVersion(db)).toBe(0);

    const version = await migrate(db);

    expect(version).toBe(LATEST_VERSION);
    expect(await tableNames(db)).toEqual([
      'avaliacao',
      'condominio',
      'conversa',
      'convite',
      'item_pedido',
      'mensagem_chat',
      'pedido',
      'produto',
      'sessao',
      'usuario',
    ]);
  });

  test('2. rodar a migração duas vezes não aplica nenhum passo de novo', async () => {
    await migrate(db);

    const applied: number[] = [];
    const spies = migrations.map((step) => {
      const original = step.up;

      step.up = async (database) => {
        applied.push(step.version);
        await original(database);
      };

      return () => {
        step.up = original;
      };
    });

    const version = await migrate(db);

    spies.forEach((restore) => restore());

    expect(applied).toEqual([]);
    expect(version).toBe(LATEST_VERSION);
  });

  test('3. banco antigo com dados é migrado sem perder linha', async () => {
    // Um aparelho que já tinha o app: schema da v1, user_version ainda 0,
    // senha em texto puro e um pedido feito.
    await migrations[0].up(db);

    await db.runAsync(
      `INSERT INTO condominio (id, nome, endereco) VALUES (1, ?, ?)`,
      'Condomínio Porta a Porta',
      'Brasília - DF'
    );
    await db.runAsync(
      `INSERT INTO usuario (id, condominio_id, nome, bloco_unidade, email, senha, tipo_usuario)
       VALUES (1, 1, ?, ?, ?, ?, 'AMBOS')`,
      'Caio Matos',
      'Bloco A - 101',
      'caio@email.com',
      '123456'
    );
    await db.runAsync(
      `INSERT INTO pedido (id, condominio_id, comprador_id, janela_horario, status_entrega, data_pedido)
       VALUES (7, 1, 1, 'A combinar', 'FINALIZADO', '2026-11-01T12:00:00.000Z')`
    );

    expect(await currentVersion(db)).toBe(0);

    await migrate(db);

    expect(await currentVersion(db)).toBe(LATEST_VERSION);

    const pedido = await db.getFirstAsync<{ id: number; status_entrega: string }>(
      'SELECT id, status_entrega FROM pedido WHERE id = 7'
    );

    expect(pedido).toEqual({ id: 7, status_entrega: 'FINALIZADO' });

    const usuario = await db.getFirstAsync<{
      nome: string;
      senha: string;
      status: string;
    }>('SELECT nome, senha, status FROM usuario WHERE id = 1');

    expect(usuario?.nome).toBe('Caio Matos');
    // Quem já estava no prédio continua dentro dele.
    expect(usuario?.status).toBe('CONFIRMADO');
    // E a senha em texto puro vira hash sem o usuário perder o login.
    expect(usuario?.senha).not.toBe('123456');
    expect(isHashed(usuario?.senha ?? '')).toBe(true);
    expect(await verifyPassword('123456', usuario?.senha ?? '')).toBe(true);
    expect(await verifyPassword('123457', usuario?.senha ?? '')).toBe(false);
  });

  test('4. instalação limpa e banco migrado param na mesma versão e no mesmo schema', async () => {
    const antigo = openTestDatabase();

    try {
      await migrations[0].up(antigo);
      await migrate(antigo);
      await migrate(db);

      expect(await currentVersion(antigo)).toBe(await currentVersion(db));
      expect(await tableNames(antigo)).toEqual(await tableNames(db));

      const colunas = async (database: Database) =>
        (
          await database.getAllAsync<{ name: string }>(
            'PRAGMA table_info(usuario)'
          )
        ).map((coluna) => coluna.name);

      expect(await colunas(antigo)).toEqual(await colunas(db));
    } finally {
      antigo.close();
    }
  });

  test('5. depois da migração o tipo SINDICO é aceito e um tipo inventado não', async () => {
    await migrate(db);

    await db.runAsync(
      `INSERT INTO condominio (id, nome) VALUES (1, 'Condomínio Porta a Porta')`
    );

    await expect(
      db.runAsync(
        `INSERT INTO usuario (condominio_id, nome, bloco_unidade, email, senha, tipo_usuario)
         VALUES (1, 'Davi', 'Bloco A - 1', 'davi@email.com', 'x', 'SINDICO')`
      )
    ).resolves.toBeDefined();

    await expect(
      db.runAsync(
        `INSERT INTO usuario (condominio_id, nome, bloco_unidade, email, senha, tipo_usuario)
         VALUES (1, 'Zé', 'Bloco A - 2', 'ze@email.com', 'x', 'PORTEIRO')`
      )
    ).rejects.toThrow();
  });
});
