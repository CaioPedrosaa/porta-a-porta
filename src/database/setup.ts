import { getDatabase } from './connection';
import { migrate } from './migrations';
import { hashPassword } from './password';

// Boot of the database. It no longer creates tables itself: the schema is the
// migration list, so a phone that already has the file and a fresh install end
// up in the same place (plano-p1.md item 4.1).
export async function initializeDatabase(): Promise<number> {
  const database = await getDatabase();

  return migrate(database);
}

// The demo data of the project. Every insert is guarded by WHERE NOT EXISTS,
// so running it on every launch never duplicates a row.
//
// The demo password is still '123456', but it is written as a hash: the point
// of P1 is that the column stops being readable, not that the demo changes
// its password. New accounts created in the app must use 8 characters or more
// (session.ts), which is the rule from the prototype's signup screen.
const DEMO_PASSWORD = '123456';
const DEMO_CONDOMINIO = 'Condomínio Porta a Porta';
const DEMO_INVITE_CODE = 'PORTA1';
const INVITE_DAYS = 30;

export async function seedDatabase(): Promise<void> {
  const database = await getDatabase();

  await database.runAsync(
    `INSERT INTO condominio (nome, endereco)
     SELECT ?, ?
     WHERE NOT EXISTS (
       SELECT 1 FROM condominio WHERE nome = ?
     )`,
    DEMO_CONDOMINIO,
    'Brasília - DF',
    DEMO_CONDOMINIO
  );

  const condominio = await database.getFirstAsync<{ id: number }>(
    `SELECT id FROM condominio
     WHERE nome = ?
     LIMIT 1`,
    DEMO_CONDOMINIO
  );

  if (!condominio) {
    throw new Error('Não foi possível criar o condomínio de demonstração.');
  }

  const moradores = [
    {
      nome: 'Roberta',
      unidade: 'Bloco A - 101',
      email: 'roberta@email.com',
      tipo: 'AMBOS',
    },
    {
      nome: 'Caio Matos',
      unidade: 'Bloco A - 101',
      email: 'caio@email.com',
      tipo: 'AMBOS',
    },
    // The manager exists from the seed because somebody has to hand out the
    // first invite code: a building with no manager has no way in.
    {
      nome: 'Davi Cardoso',
      unidade: 'Bloco A - 1',
      email: 'davi@email.com',
      tipo: 'SINDICO',
    },
  ];

  for (const morador of moradores) {
    await database.runAsync(
      `INSERT INTO usuario
        (condominio_id, nome, bloco_unidade, email, senha, tipo_usuario, status)
       SELECT ?, ?, ?, ?, ?, ?, 'CONFIRMADO'
       WHERE NOT EXISTS (
         SELECT 1 FROM usuario WHERE email = ?
       )`,
      condominio.id,
      morador.nome,
      morador.unidade,
      morador.email,
      await hashPassword(DEMO_PASSWORD),
      morador.tipo,
      morador.email
    );
  }


  const sindico = await database.getFirstAsync<{ id: number }>(
    `SELECT id FROM usuario WHERE email = ?`,
    'davi@email.com'
  );

  if (sindico) {
    const expira = new Date(Date.now() + INVITE_DAYS * 24 * 60 * 60 * 1000);

    await database.runAsync(
      `INSERT INTO convite
        (condominio_id, codigo, criado_por, criado_em, expira_em, ativo)
       SELECT ?, ?, ?, ?, ?, 1
       WHERE NOT EXISTS (
         SELECT 1 FROM convite WHERE codigo = ?
       )`,
      condominio.id,
      DEMO_INVITE_CODE,
      sindico.id,
      new Date().toISOString(),
      expira.toISOString(),
      DEMO_INVITE_CODE
    );
  }

  // Three stores, not one. The showcase lists stores now, and a list with a
  // single row demonstrates nothing -- it cannot even show that tapping opens
  // that store's menu. The two extra sellers are residents this seed already
  // creates, so nobody was invented, and one of them is the manager, which is
  // the app's own point that the same person buys and sells (DESIGN.md
  // section 5).
  const produtos = [
    {
      vendedor: 'roberta@email.com',
      titulo: 'Misto Quente',
      descricao: 'Misto quente artesanal',
      preco: 29.5,
      foto: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=600',
    },
    {
      vendedor: 'roberta@email.com',
      titulo: 'Hamburguer Duplo',
      descricao: 'Hambúrguer artesanal',
      preco: 39.9,
      foto: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600',
    },
    {
      vendedor: 'roberta@email.com',
      titulo: 'Bolo de Chocolate',
      descricao: 'Bolo de chocolate caseiro',
      preco: 25,
      foto: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600',
    },
    {
      vendedor: 'roberta@email.com',
      titulo: 'Suco Natural 1L',
      descricao: 'Suco natural de frutas',
      preco: 12,
      foto: 'https://images.unsplash.com/photo-1600271886742-f049cd451bba?w=600',
    },
    // Sem foto de propósito: na tela isso vira o placeholder tingido por
    // categoria do DESIGN.md seção 6, que é melhor do que uma URL inventada
    // que pode responder 404 no dia da apresentação.
    {
      vendedor: 'caio@email.com',
      titulo: 'Coxinha de frango (6un)',
      descricao: 'Massa caseira, recheio de frango desfiado com catupiry',
      preco: 24,
      foto: null,
    },
    {
      vendedor: 'caio@email.com',
      titulo: 'Marmita executiva',
      descricao: 'Arroz, feijão, salada e a proteína do dia',
      preco: 22,
      foto: null,
    },
    {
      vendedor: 'caio@email.com',
      titulo: 'Pão de fermentação natural',
      descricao: 'Fornada do dia, 700g',
      preco: 28,
      foto: null,
    },
    {
      vendedor: 'davi@email.com',
      titulo: 'Brigadeiro gourmet (12un)',
      descricao: 'Chocolate belga e granulado crocante',
      preco: 32,
      foto: null,
    },
    {
      vendedor: 'davi@email.com',
      titulo: 'Café coado 500ml',
      descricao: 'Grão moído na hora, sem açúcar',
      preco: 10,
      foto: null,
    },
  ];

  // Os ids saem uma vez por vendedor, não uma por produto: nove produtos de
  // três pessoas são três consultas, não nove.
  const vendedores = new Map<string, number>();

  for (const email of new Set(produtos.map((produto) => produto.vendedor))) {
    const vendedor = await database.getFirstAsync<{ id: number }>(
      `SELECT id FROM usuario WHERE email = ?`,
      email
    );

    if (!vendedor) {
      throw new Error(
        `Não foi possível localizar o vendedor de demonstração ${email}.`
      );
    }

    vendedores.set(email, vendedor.id);
  }

  for (const produto of produtos) {
    const vendedorId = vendedores.get(produto.vendedor) as number;

    await database.runAsync(
      `INSERT INTO produto
        (vendedor_id, condominio_id, titulo, descricao, preco, foto_url)
       SELECT ?, ?, ?, ?, ?, ?
       WHERE NOT EXISTS (
         SELECT 1 FROM produto
         WHERE vendedor_id = ? AND titulo = ?
       )`,
      vendedorId,
      condominio.id,
      produto.titulo,
      produto.descricao,
      produto.preco,
      produto.foto,
      vendedorId,
      produto.titulo
    );
  }
}
