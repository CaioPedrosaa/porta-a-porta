import { getDatabase } from './connection';
import { hashPassword, verifyPassword } from './password';

// The tenant key. Every repository function takes one, and tenant.ts turns it
// into the condominium every query is pinned to. It is built from the database
// row, never from what a screen happens to hold.
export type Session = Readonly<{
  usuarioId: number;
  condominioId: number;
}>;

export type UserType = 'COMPRADOR' | 'VENDEDOR' | 'AMBOS' | 'SINDICO';
export type UserStatus = 'PENDENTE' | 'CONFIRMADO' | 'RECUSADO';

// What the screens need about who is logged in. The session inside it is the
// only part the database layer looks at.
export type Account = Readonly<{
  session: Session;
  nome: string;
  email: string;
  blocoUnidade: string;
  tipo: UserType;
  status: UserStatus;
  nomeCondominio: string;
}>;

export const isSindico = (account: Account) => account.tipo === 'SINDICO';

// The same sentence for an e-mail that does not exist and for a wrong
// password: telling them apart tells a stranger who lives in the building.
const CREDENTIALS_REFUSED = 'E-mail ou senha incorretos.';

const MIN_PASSWORD = 8;

type AccountRow = {
  id: number;
  condominio_id: number;
  nome: string;
  email: string;
  bloco_unidade: string;
  tipo_usuario: UserType;
  status: UserStatus;
  nome_condominio: string;
};

const toAccount = (row: AccountRow): Account => ({
  session: { usuarioId: row.id, condominioId: row.condominio_id },
  nome: row.nome,
  email: row.email,
  blocoUnidade: row.bloco_unidade,
  tipo: row.tipo_usuario,
  status: row.status,
  nomeCondominio: row.nome_condominio,
});

const ACCOUNT_COLUMNS = `
  usuario.id,
  usuario.condominio_id,
  usuario.nome,
  usuario.email,
  usuario.bloco_unidade,
  usuario.tipo_usuario,
  usuario.status,
  condominio.nome AS nome_condominio
`;

async function accountById(usuarioId: number): Promise<Account | null> {
  const database = await getDatabase();

  const row = await database.getFirstAsync<AccountRow>(
    `SELECT ${ACCOUNT_COLUMNS}
     FROM usuario
     INNER JOIN condominio ON condominio.id = usuario.condominio_id
     WHERE usuario.id = ?`,
    usuarioId
  );

  return row ? toAccount(row) : null;
}

// Only the user id is stored. The condominium, the role and the status are
// read again from the row on every launch, so a resident the manager confirmed
// (or refused) yesterday sees that today without a fresh login.
export async function loadSession(): Promise<Account | null> {
  const database = await getDatabase();

  const row = await database.getFirstAsync<{ usuario_id: number }>(
    'SELECT usuario_id FROM sessao WHERE id = 1'
  );

  if (!row) return null;

  const account = await accountById(row.usuario_id);

  if (!account) {
    await clearSession();
    return null;
  }

  return account;
}

async function saveSession(usuarioId: number): Promise<void> {
  const database = await getDatabase();

  await database.runAsync(
    `INSERT INTO sessao (id, usuario_id, iniciada_em)
     VALUES (1, ?, ?)
     ON CONFLICT (id) DO UPDATE SET usuario_id = excluded.usuario_id,
                                    iniciada_em = excluded.iniciada_em`,
    usuarioId,
    new Date().toISOString()
  );
}

export async function clearSession(): Promise<void> {
  const database = await getDatabase();

  await database.runAsync('DELETE FROM sessao WHERE id = 1');
}

export async function signIn(
  email: string,
  senha: string
): Promise<Account> {
  const database = await getDatabase();

  const credencial = await database.getFirstAsync<{
    id: number;
    senha: string;
    status: UserStatus;
  }>(
    'SELECT id, senha, status FROM usuario WHERE email = ?',
    email.trim().toLowerCase()
  );

  if (!credencial) throw new Error(CREDENTIALS_REFUSED);

  if (!(await verifyPassword(senha, credencial.senha))) {
    throw new Error(CREDENTIALS_REFUSED);
  }

  // Only reachable with the right password, so it tells a stranger nothing.
  if (credencial.status === 'RECUSADO') {
    throw new Error(
      'O síndico não confirmou este cadastro. Procure a administração do prédio.'
    );
  }

  const account = await accountById(credencial.id);

  if (!account) throw new Error(CREDENTIALS_REFUSED);

  await saveSession(account.session.usuarioId);

  return account;
}

export type Invite = Readonly<{
  condominioId: number;
  nomeCondominio: string;
}>;

// The invite code is what decides which building the new resident joins, so it
// is read before any session exists -- the one place that legitimately has no
// tenant yet.
export async function checkInvite(codigo: string): Promise<Invite> {
  const database = await getDatabase();

  const convite = await database.getFirstAsync<{
    condominio_id: number;
    expira_em: string;
    ativo: number;
    nome_condominio: string;
  }>(
    `SELECT convite.condominio_id,
            convite.expira_em,
            convite.ativo,
            condominio.nome AS nome_condominio
     FROM convite
     INNER JOIN condominio ON condominio.id = convite.condominio_id
     WHERE convite.codigo = ?`,
    codigo.trim().toUpperCase()
  );

  if (!convite || convite.ativo !== 1) {
    throw new Error(
      'Código não encontrado. Confira com o síndico do seu prédio.'
    );
  }

  if (new Date(convite.expira_em).getTime() <= Date.now()) {
    throw new Error('Este código expirou. Peça um novo ao síndico.');
  }

  return {
    condominioId: convite.condominio_id,
    nomeCondominio: convite.nome_condominio,
  };
}

export async function signUp(params: {
  codigo: string;
  nome: string;
  email: string;
  senha: string;
  bloco: string;
  apartamento: string;
}): Promise<Account> {
  const database = await getDatabase();

  const nome = params.nome.trim();
  const email = params.email.trim().toLowerCase();
  const bloco = params.bloco.trim();
  const apartamento = params.apartamento.trim();

  if (!nome) throw new Error('Informe seu nome completo.');
  if (!email.includes('@')) throw new Error('Informe um e-mail válido.');
  if (!bloco || !apartamento) {
    throw new Error('Informe o bloco e o apartamento onde você mora.');
  }
  if (params.senha.length < MIN_PASSWORD) {
    throw new Error(`Use pelo menos ${MIN_PASSWORD} caracteres na senha.`);
  }

  // An invalid code stops here, before any row is written.
  const convite = await checkInvite(params.codigo);

  const existente = await database.getFirstAsync<{ id: number }>(
    'SELECT id FROM usuario WHERE email = ?',
    email
  );

  if (existente) {
    throw new Error('Já existe uma conta com esse e-mail.');
  }

  const result = await database.runAsync(
    `INSERT INTO usuario
       (condominio_id, nome, bloco_unidade, email, senha, tipo_usuario, status)
     VALUES (?, ?, ?, ?, ?, 'AMBOS', 'PENDENTE')`,
    convite.condominioId,
    nome,
    `Bloco ${bloco} - ${apartamento}`,
    email,
    await hashPassword(params.senha)
  );

  const account = await accountById(result.lastInsertRowId);

  if (!account) throw new Error('Não foi possível criar a conta.');

  // The account is signed in right away and lands on the waiting screen: the
  // resident should not have to log in again to find out they were confirmed.
  await saveSession(account.session.usuarioId);

  return account;
}

// Used after the manager confirms or refuses someone, and after a signup, so
// the screen shows the row as it is now.
export async function refreshAccount(
  session: Session
): Promise<Account | null> {
  return accountById(session.usuarioId);
}
