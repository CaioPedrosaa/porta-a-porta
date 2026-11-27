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
import { getResidents, setResidentStatus } from '../database';
import { migrate } from '../migrations';
import {
  clearSession,
  loadSession,
  refreshAccount,
  signIn,
  signUp,
} from '../session';
import { initializeDatabase, seedDatabase } from '../setup';

import type { Database } from '../connection';

let db: Database & { close: () => void };

const SENHA_DEMO = '123456';

beforeEach(async () => {
  resetDatabaseConnection();
  db = openTestDatabase();
  (SQLite.openDatabaseAsync as jest.Mock).mockResolvedValue(db);

  await initializeDatabase();
  await seedDatabase();
});

afterEach(() => {
  db.close();
  resetDatabaseConnection();
});

describe('Sessão, senha e convite (P1 item 4.2 e 4.5)', () => {
  test('4. nenhuma senha legível sobra no banco', async () => {
    const senhas = await db.getAllAsync<{ email: string; senha: string }>(
      'SELECT email, senha FROM usuario'
    );

    expect(senhas.length).toBeGreaterThan(0);

    for (const linha of senhas) {
      expect(linha.senha).not.toBe(SENHA_DEMO);
      expect(linha.senha).toMatch(/^sha256\$[0-9a-f]{32}\$[0-9a-f]{64}$/);
    }
  });

  test('5. e-mail certo com senha certa entra; senha errada não', async () => {
    const conta = await signIn('caio@email.com', SENHA_DEMO);

    expect(conta.nome).toBe('Caio Matos');
    expect(conta.status).toBe('CONFIRMADO');
    expect(conta.session.condominioId).toBeGreaterThan(0);

    await expect(signIn('caio@email.com', 'senha errada')).rejects.toThrow(
      'E-mail ou senha incorretos.'
    );
  });

  test('6. e-mail inexistente dá a mesma mensagem de senha errada', async () => {
    const semEmail = await signIn('ninguem@email.com', SENHA_DEMO).catch(
      (erro: Error) => erro.message
    );
    const senhaErrada = await signIn('caio@email.com', 'outra').catch(
      (erro: Error) => erro.message
    );

    expect(semEmail).toBe(senhaErrada);
  });

  test('8. a sessão sobrevive a reabrir o app, e sair volta para o login', async () => {
    await signIn('caio@email.com', SENHA_DEMO);

    // Reabrir o app é exatamente isto: a conexão cai e loadSession lê de novo.
    resetDatabaseConnection();

    const reaberta = await loadSession();

    expect(reaberta?.email).toBe('caio@email.com');

    await clearSession();

    expect(await loadSession()).toBeNull();
  });

  test('16. cadastro com código inválido não cria usuário', async () => {
    const antes = await db.getFirstAsync<{ total: number }>(
      'SELECT COUNT(*) AS total FROM usuario'
    );

    await expect(
      signUp({
        codigo: 'NAOEXISTE',
        nome: 'Marcos Lemes',
        email: 'marcos@email.com',
        senha: 'senhaboa123',
        bloco: 'B',
        apartamento: '204',
      })
    ).rejects.toThrow('Código não encontrado');

    const depois = await db.getFirstAsync<{ total: number }>(
      'SELECT COUNT(*) AS total FROM usuario'
    );

    expect(depois?.total).toBe(antes?.total);
  });

  test('17. cadastro com código válido cria usuário PENDENTE', async () => {
    const conta = await signUp({
      codigo: 'porta1',
      nome: 'Marcos Lemes',
      email: 'Marcos@Email.com',
      senha: 'senhaboa123',
      bloco: 'B',
      apartamento: '204',
    });

    expect(conta.status).toBe('PENDENTE');
    expect(conta.blocoUnidade).toBe('Bloco B - 204');
    // E-mail normalizado, para o login não depender de maiúscula.
    expect(conta.email).toBe('marcos@email.com');

    const linha = await db.getFirstAsync<{ status: string; senha: string }>(
      'SELECT status, senha FROM usuario WHERE email = ?',
      'marcos@email.com'
    );

    expect(linha?.status).toBe('PENDENTE');
    expect(linha?.senha).not.toContain('senhaboa123');
  });

  test('18 e 19. o pendente vira confirmado quando o síndico confirma', async () => {
    const novo = await signUp({
      codigo: 'PORTA1',
      nome: 'Marcos Lemes',
      email: 'marcos@email.com',
      senha: 'senhaboa123',
      bloco: 'B',
      apartamento: '204',
    });

    expect(novo.status).toBe('PENDENTE');

    const sindico = await signIn('davi@email.com', SENHA_DEMO);
    const pendentes = await getResidents(sindico.session, 'PENDENTE');

    expect(pendentes.map((morador) => morador.nome)).toEqual(['Marcos Lemes']);

    await setResidentStatus(
      sindico.session,
      novo.session.usuarioId,
      'CONFIRMADO'
    );

    // Sem novo login: a sessão relê a linha.
    const atualizado = await refreshAccount(novo.session);

    expect(atualizado?.status).toBe('CONFIRMADO');
    expect(await getResidents(sindico.session, 'PENDENTE')).toEqual([]);
    expect(
      (await getResidents(sindico.session, 'CONFIRMADO')).map((m) => m.nome)
    ).toContain('Marcos Lemes');
  });

  test('19b. recusado não entra, e a mensagem diz o que fazer', async () => {
    const novo = await signUp({
      codigo: 'PORTA1',
      nome: 'Tereza Nunes',
      email: 'tereza@email.com',
      senha: 'senhaboa123',
      bloco: 'A',
      apartamento: '1102',
    });

    const sindico = await signIn('davi@email.com', SENHA_DEMO);

    await setResidentStatus(
      sindico.session,
      novo.session.usuarioId,
      'RECUSADO'
    );

    await expect(
      signIn('tereza@email.com', 'senhaboa123')
    ).rejects.toThrow('Procure a administração do prédio.');
  });

  test('20. código expirado é recusado, com mensagem que diz o que fazer', async () => {
    await db.runAsync(
      `UPDATE convite SET expira_em = ? WHERE codigo = 'PORTA1'`,
      '2020-01-01T00:00:00.000Z'
    );

    await expect(
      signUp({
        codigo: 'PORTA1',
        nome: 'Marcos Lemes',
        email: 'marcos@email.com',
        senha: 'senhaboa123',
        bloco: 'B',
        apartamento: '204',
      })
    ).rejects.toThrow('Este código expirou. Peça um novo ao síndico.');
  });

  test('senha curta é recusada antes de escrever qualquer linha', async () => {
    await expect(
      signUp({
        codigo: 'PORTA1',
        nome: 'Marcos Lemes',
        email: 'marcos@email.com',
        senha: '1234',
        bloco: 'B',
        apartamento: '204',
      })
    ).rejects.toThrow('pelo menos 8 caracteres');

    expect(
      await db.getFirstAsync('SELECT id FROM usuario WHERE email = ?', 'marcos@email.com')
    ).toBeNull();
  });

  test('o mesmo e-mail não cria duas contas', async () => {
    await expect(
      signUp({
        codigo: 'PORTA1',
        nome: 'Outro Caio',
        email: 'caio@email.com',
        senha: 'senhaboa123',
        bloco: 'B',
        apartamento: '204',
      })
    ).rejects.toThrow('Já existe uma conta com esse e-mail.');
  });
});
