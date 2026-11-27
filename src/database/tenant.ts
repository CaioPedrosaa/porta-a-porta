import { getDatabase } from './connection';

import type { Session } from './session';

// The one door to the database inside the repository. Why it exists: the
// condominium columns were there from the start and not a single query used
// them, so two buildings in the same file would have seen each other's
// products. On a server this would be row level security, enforced by the
// database; on a local SQLite there is no such thing, so the rule is enforced
// here and proved by a test (plano-p1.md items 4.3 and 4.4).
//
// The rule: every statement must name $condominioId. A query that does not is
// refused before it reaches SQLite, so forgetting the filter fails loudly on
// the first run instead of leaking quietly on the day a second building signs
// up. tenant.lint.test.ts reads the source and fails the build for the same
// reason, so the mistake does not even need to be executed to be caught.

const TENANT_PARAM = '$condominioId';

export type Params = Record<string, string | number | null>;

export type Tenant = {
  readonly session: Session;
  readonly condominioId: number;
  readonly usuarioId: number;
  all<T>(sql: string, params?: Params): Promise<T[]>;
  first<T>(sql: string, params?: Params): Promise<T | null>;
  run(sql: string, params?: Params): Promise<{ changes: number; lastInsertRowId: number }>;
  transaction(task: () => Promise<void>): Promise<void>;
};

function bind(sql: string, params: Params, condominioId: number): Params {
  if (!sql.includes(TENANT_PARAM)) {
    throw new Error(
      `Query sem fronteira de condomínio: toda consulta do repositório precisa citar ${TENANT_PARAM}. SQL: ${sql
        .trim()
        .slice(0, 80)}`
    );
  }

  return { ...params, [TENANT_PARAM]: condominioId };
}

export function forTenant(session: Session): Tenant {
  const { condominioId, usuarioId } = session;

  return {
    session,
    condominioId,
    usuarioId,

    async all<T>(sql: string, params: Params = {}): Promise<T[]> {
      const database = await getDatabase();

      return database.getAllAsync<T>(sql, bind(sql, params, condominioId));
    },

    async first<T>(sql: string, params: Params = {}): Promise<T | null> {
      const database = await getDatabase();

      return database.getFirstAsync<T>(sql, bind(sql, params, condominioId));
    },

    async run(sql: string, params: Params = {}) {
      const database = await getDatabase();
      const result = await database.runAsync(
        sql,
        bind(sql, params, condominioId)
      );

      return {
        changes: result.changes,
        lastInsertRowId: result.lastInsertRowId,
      };
    },

    async transaction(task: () => Promise<void>) {
      const database = await getDatabase();

      await database.withTransactionAsync(task);
    },
  };
}

// A seller or buyer id that arrives from a screen is not trusted: an id from
// another building is an error, not an empty list (plano-p1.md item 4.3).
export async function requireMember(
  tenant: Tenant,
  usuarioId: number,
  papel = 'usuário'
): Promise<number> {
  const membro = await tenant.first<{ id: number }>(
    `SELECT id FROM usuario
     WHERE id = $usuarioId
       AND condominio_id = $condominioId`,
    { $usuarioId: usuarioId }
  );

  if (!membro) {
    throw new Error(`Esse ${papel} não é do seu condomínio.`);
  }

  return membro.id;
}

// The manager panel is the one place in the app where someone acts on other
// people's accounts, so the role is read from the row at the moment of the
// action, never from what the screen believes.
export async function requireSindico(tenant: Tenant): Promise<void> {
  const sindico = await tenant.first<{ id: number }>(
    `SELECT id FROM usuario
     WHERE id = $usuarioId
       AND condominio_id = $condominioId
       AND tipo_usuario = 'SINDICO'`,
    { $usuarioId: tenant.usuarioId }
  );

  if (!sindico) {
    throw new Error('Só o síndico do condomínio pode fazer isso.');
  }
}
