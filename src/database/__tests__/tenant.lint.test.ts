import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// The convention from plano-p1.md section 2: "não compila" is the ideal, and
// where TypeScript cannot say it, a test reading the source says it instead.
// This is the check that fails on the thirty-first function that forgets the
// condominium -- in CI, before anyone runs the app.

const read = (file: string) =>
  readFileSync(join(__dirname, '..', file), 'utf8');

const statements = (source: string) =>
  [...source.matchAll(/`([^`]*)`/g)]
    .map((match) => match[1])
    .filter((text) => /\b(SELECT|INSERT|UPDATE|DELETE)\b/i.test(text));

describe('Fronteira de condomínio no repositório (P1 item 4.3)', () => {
  const repositorio = read('database.ts');

  test('9. database.ts não chama getDatabase: a única porta é o tenant', () => {
    expect(repositorio).not.toContain('getDatabase');
    expect(repositorio).toContain("from './tenant'");
  });

  test('toda query do repositório cita $condominioId', () => {
    const queries = statements(repositorio);

    // Guarda contra o próprio teste virar vazio por uma mudança de formato.
    expect(queries.length).toBeGreaterThan(25);

    const semFronteira = queries
      .filter((sql) => !sql.includes('$condominioId'))
      .map((sql) => sql.trim().split('\n')[0]);

    expect(semFronteira).toEqual([]);
  });

  test('o repositório não usa parâmetro posicional, que burla a checagem', () => {
    // bind() injeta $condominioId num objeto de parâmetros nomeados; misturar
    // posicional com nomeado não é suportado pelo driver, e passaria batido.
    expect(repositorio).not.toMatch(/\?\s*(,|\))/);
  });

  test('só o tenant e o que vive fora da sessão abrem o banco', () => {
    const permitidos = [
      'connection.ts',
      'tenant.ts',
      'session.ts',
      'setup.ts',
      'diagnostics.ts',
    ];

    for (const arquivo of permitidos) {
      expect(read(arquivo)).toContain('getDatabase');
    }
  });
});
