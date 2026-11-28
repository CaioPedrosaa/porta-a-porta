import type { Database } from './connection';
import { hashPassword, isHashed } from './password';

// Why a migration list at all: the schema used to be born from
// CREATE TABLE IF NOT EXISTS on every launch, which never adds a column to a
// phone that already has the database. Any ALTER written that way simply never
// runs for an existing install. PRAGMA user_version records how far a file has
// come; every step below runs once, in order, and only the missing ones.
//
// Rules for a new step: never edit a step that already shipped (a phone out
// there has already run it); add a new one with the next number.

export type MigrationStep = {
  version: number;
  name: string;
  up: (db: Database) => Promise<void>;
};

// Step 1 is the schema exactly as it was created before P1, so a phone that
// already has the database is told "you are at version 1" without a single
// table being rewritten, and a clean install reaches the same place.
const SCHEMA_V1 = `
  CREATE TABLE IF NOT EXISTS condominio (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    endereco TEXT
  );

  CREATE TABLE IF NOT EXISTS usuario (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    condominio_id INTEGER NOT NULL,
    nome TEXT NOT NULL,
    bloco_unidade TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    senha TEXT NOT NULL,
    tipo_usuario TEXT NOT NULL DEFAULT 'AMBOS'
      CHECK (tipo_usuario IN ('COMPRADOR', 'VENDEDOR', 'AMBOS')),
    FOREIGN KEY (condominio_id) REFERENCES condominio(id)
  );

  CREATE TABLE IF NOT EXISTS produto (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    vendedor_id INTEGER NOT NULL,
    condominio_id INTEGER NOT NULL,
    titulo TEXT NOT NULL,
    descricao TEXT,
    preco REAL NOT NULL CHECK (preco >= 0),
    foto_url TEXT,
    status TEXT NOT NULL DEFAULT 'ATIVO',
    FOREIGN KEY (vendedor_id) REFERENCES usuario(id),
    FOREIGN KEY (condominio_id) REFERENCES condominio(id)
  );

  CREATE TABLE IF NOT EXISTS pedido (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    condominio_id INTEGER NOT NULL,
    comprador_id INTEGER NOT NULL,
    janela_horario TEXT NOT NULL,
    status_entrega TEXT NOT NULL DEFAULT 'PENDENTE',
    data_pedido TEXT NOT NULL,
    FOREIGN KEY (condominio_id) REFERENCES condominio(id),
    FOREIGN KEY (comprador_id) REFERENCES usuario(id)
  );

  CREATE TABLE IF NOT EXISTS item_pedido (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    pedido_id INTEGER NOT NULL,
    produto_id INTEGER NOT NULL,
    quantidade INTEGER NOT NULL CHECK (quantidade > 0),
    preco_unitario REAL NOT NULL CHECK (preco_unitario >= 0),
    FOREIGN KEY (pedido_id) REFERENCES pedido(id),
    FOREIGN KEY (produto_id) REFERENCES produto(id)
  );

  CREATE TABLE IF NOT EXISTS avaliacao (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    pedido_id INTEGER NOT NULL,
    comprador_id INTEGER NOT NULL,
    vendedor_id INTEGER NOT NULL,
    nota INTEGER NOT NULL CHECK (nota BETWEEN 1 AND 5),
    comentario TEXT,
    data_avaliacao TEXT NOT NULL,
    FOREIGN KEY (pedido_id) REFERENCES pedido(id),
    FOREIGN KEY (comprador_id) REFERENCES usuario(id),
    FOREIGN KEY (vendedor_id) REFERENCES usuario(id)
  );

  CREATE TABLE IF NOT EXISTS conversa (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    pedido_id INTEGER NOT NULL UNIQUE,
    status TEXT NOT NULL DEFAULT 'ATIVA',
    FOREIGN KEY (pedido_id) REFERENCES pedido(id)
  );

  CREATE TABLE IF NOT EXISTS mensagem_chat (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    pedido_id INTEGER NOT NULL,
    remetente_id INTEGER NOT NULL,
    texto_mensagem TEXT NOT NULL,
    data_envio TEXT NOT NULL,
    FOREIGN KEY (pedido_id) REFERENCES pedido(id),
    FOREIGN KEY (remetente_id) REFERENCES usuario(id)
  );
`;

// SQLite cannot widen a CHECK constraint in place, so tipo_usuario gaining
// 'SINDICO' and usuario gaining `status` are one table rebuild -- the twelve
// step procedure from the SQLite docs, which is why migrate() turns foreign
// keys off around the whole run.
//
// Everyone already in the database was already living in the condominium:
// they come out CONFIRMADO. PENDENTE only exists from P1 onwards, for whoever
// signs up with an invite code and waits for the manager.
const SCHEMA_V2 = `
  CREATE TABLE usuario_nova (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    condominio_id INTEGER NOT NULL,
    nome TEXT NOT NULL,
    bloco_unidade TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    senha TEXT NOT NULL,
    tipo_usuario TEXT NOT NULL DEFAULT 'AMBOS'
      CHECK (tipo_usuario IN ('COMPRADOR', 'VENDEDOR', 'AMBOS', 'SINDICO')),
    status TEXT NOT NULL DEFAULT 'CONFIRMADO'
      CHECK (status IN ('PENDENTE', 'CONFIRMADO', 'RECUSADO')),
    FOREIGN KEY (condominio_id) REFERENCES condominio(id)
  );

  INSERT INTO usuario_nova
    (id, condominio_id, nome, bloco_unidade, email, senha, tipo_usuario, status)
  SELECT
    id, condominio_id, nome, bloco_unidade, email, senha, tipo_usuario, 'CONFIRMADO'
  FROM usuario;

  DROP TABLE usuario;

  ALTER TABLE usuario_nova RENAME TO usuario;

  CREATE TABLE IF NOT EXISTS convite (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    condominio_id INTEGER NOT NULL,
    codigo TEXT NOT NULL UNIQUE,
    criado_por INTEGER NOT NULL,
    criado_em TEXT NOT NULL,
    expira_em TEXT NOT NULL,
    ativo INTEGER NOT NULL DEFAULT 1 CHECK (ativo IN (0, 1)),
    FOREIGN KEY (condominio_id) REFERENCES condominio(id),
    FOREIGN KEY (criado_por) REFERENCES usuario(id)
  );

  CREATE TABLE IF NOT EXISTS sessao (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    usuario_id INTEGER NOT NULL,
    iniciada_em TEXT NOT NULL,
    FOREIGN KEY (usuario_id) REFERENCES usuario(id)
  );
`;

export const migrations: MigrationStep[] = [
  {
    version: 1,
    name: 'schema inicial',
    up: async (db) => {
      await db.execAsync(SCHEMA_V1);
    },
  },
  {
    version: 2,
    name: 'status do morador, papel de síndico, convite e sessão',
    up: async (db) => {
      await db.execAsync(SCHEMA_V2);
    },
  },
  {
    version: 3,
    name: 'senha deixa de ser texto puro',
    up: async (db) => {
      const usuarios =
        (await db.getAllAsync<{ id: number; senha: string }>(
          'SELECT id, senha FROM usuario'
        )) ?? [];

      for (const usuario of usuarios) {
        if (isHashed(usuario.senha)) continue;

        await db.runAsync(
          'UPDATE usuario SET senha = ? WHERE id = ?',
          await hashPassword(usuario.senha),
          usuario.id
        );
      }
    },
  },
  {
    version: 4,
    name: 'loja ganha foto',
    // A vitrine listava nome, unidade, contagem e nota, e nada mais: não havia
    // onde guardar a foto de uma loja. ALTER TABLE ADD COLUMN é barato no
    // SQLite (reescreve só o cabeçalho) e a coluna nasce NULL, que é
    // exatamente o que um morador sem foto tem que ter.
    up: async (db) => {
      await db.execAsync('ALTER TABLE usuario ADD COLUMN foto_url TEXT;');
    },
  },
];

export const LATEST_VERSION = migrations[migrations.length - 1].version;

export async function currentVersion(db: Database): Promise<number> {
  const row = await db.getFirstAsync<{ user_version: number }>(
    'PRAGMA user_version'
  );

  return row?.user_version ?? 0;
}

// Idempotent by construction: it reads how far this file has come and runs only
// what is missing, each step in its own transaction, so an interrupted launch
// leaves the database on the last version that finished and not halfway
// through one.
export async function migrate(db: Database): Promise<number> {
  const from = await currentVersion(db);
  const pending = migrations.filter((step) => step.version > from);

  if (pending.length === 0) return from;

  // Outside the transaction on purpose: SQLite ignores this pragma while one
  // is open, and step 2 drops and recreates `usuario`, which every other table
  // points at.
  await db.execAsync('PRAGMA foreign_keys = OFF');

  try {
    for (const step of pending) {
      await db.withTransactionAsync(async () => {
        await step.up(db);
        // The version is a number from the list above, never user input --
        // PRAGMA does not accept a bound parameter.
        await db.execAsync(`PRAGMA user_version = ${step.version}`);
      });
    }
  } finally {
    await db.execAsync('PRAGMA foreign_keys = ON');
  }

  return currentVersion(db);
}
