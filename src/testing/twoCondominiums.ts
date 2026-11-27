import type { Database } from '../database/connection';

// Two buildings with a full life inside each: a manager, a seller, a buyer,
// someone still waiting for confirmation, products, an order, a conversation
// and a review. Written with raw SQL on purpose -- a fixture built through the
// repository would inherit whatever the repository gets wrong, and this is the
// fixture that has to catch exactly that.

export type Building = {
  condominioId: number;
  sindicoId: number;
  vendedorId: number;
  compradorId: number;
  pendenteId: number;
  produtoIds: number[];
  pedidoId: number;
};

type Seed = {
  nome: string;
  nomes: { sindico: string; vendedor: string; comprador: string; pendente: string };
  produtos: { titulo: string; preco: number }[];
  dataPedido: string;
};

async function insertUser(
  db: Database,
  condominioId: number,
  nome: string,
  email: string,
  tipo: string,
  status: string
): Promise<number> {
  const result = await db.runAsync(
    `INSERT INTO usuario
       (condominio_id, nome, bloco_unidade, email, senha, tipo_usuario, status)
     VALUES (?, ?, 'Bloco A - 101', ?, 'sha256$00$00', ?, ?)`,
    condominioId,
    nome,
    email,
    tipo,
    status
  );

  return result.lastInsertRowId;
}

async function buildOne(db: Database, seed: Seed): Promise<Building> {
  const condominio = await db.runAsync(
    'INSERT INTO condominio (nome, endereco) VALUES (?, ?)',
    seed.nome,
    'Brasília - DF'
  );

  const condominioId = condominio.lastInsertRowId;
  const slug = seed.nome.toLowerCase().replace(/[^a-z]/g, '');

  const sindicoId = await insertUser(
    db, condominioId, seed.nomes.sindico, `sindico@${slug}.com`, 'SINDICO', 'CONFIRMADO'
  );
  const vendedorId = await insertUser(
    db, condominioId, seed.nomes.vendedor, `vendedor@${slug}.com`, 'AMBOS', 'CONFIRMADO'
  );
  const compradorId = await insertUser(
    db, condominioId, seed.nomes.comprador, `comprador@${slug}.com`, 'AMBOS', 'CONFIRMADO'
  );
  const pendenteId = await insertUser(
    db, condominioId, seed.nomes.pendente, `pendente@${slug}.com`, 'AMBOS', 'PENDENTE'
  );

  const produtoIds: number[] = [];

  for (const produto of seed.produtos) {
    const row = await db.runAsync(
      `INSERT INTO produto
         (vendedor_id, condominio_id, titulo, descricao, preco, foto_url, status)
       VALUES (?, ?, ?, ?, ?, NULL, 'ATIVO')`,
      vendedorId,
      condominioId,
      produto.titulo,
      `Feito por ${seed.nomes.vendedor}`,
      produto.preco
    );

    produtoIds.push(row.lastInsertRowId);
  }

  const pedido = await db.runAsync(
    `INSERT INTO pedido
       (condominio_id, comprador_id, janela_horario, status_entrega, data_pedido)
     VALUES (?, ?, 'A combinar', 'FINALIZADO', ?)`,
    condominioId,
    compradorId,
    seed.dataPedido
  );

  const pedidoId = pedido.lastInsertRowId;

  await db.runAsync(
    `INSERT INTO item_pedido (pedido_id, produto_id, quantidade, preco_unitario)
     VALUES (?, ?, 1, ?)`,
    pedidoId,
    produtoIds[0],
    seed.produtos[0].preco
  );

  await db.runAsync(
    `INSERT INTO conversa (pedido_id, status) VALUES (?, 'ATIVA')`,
    pedidoId
  );

  await db.runAsync(
    `INSERT INTO mensagem_chat (pedido_id, remetente_id, texto_mensagem, data_envio)
     VALUES (?, ?, ?, ?)`,
    pedidoId,
    compradorId,
    `Mensagem do ${seed.nome}`,
    seed.dataPedido
  );

  await db.runAsync(
    `INSERT INTO avaliacao
       (pedido_id, comprador_id, vendedor_id, nota, comentario, data_avaliacao)
     VALUES (?, ?, ?, 5, ?, ?)`,
    pedidoId,
    compradorId,
    vendedorId,
    `Avaliação do ${seed.nome}`,
    seed.dataPedido
  );

  await db.runAsync(
    `INSERT INTO convite
       (condominio_id, codigo, criado_por, criado_em, expira_em, ativo)
     VALUES (?, ?, ?, ?, ?, 1)`,
    condominioId,
    slug.replace('condominio', '').slice(0, 6).toUpperCase(),
    sindicoId,
    seed.dataPedido,
    new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
  );

  return {
    condominioId,
    sindicoId,
    vendedorId,
    compradorId,
    pendenteId,
    produtoIds,
    pedidoId,
  };
}

export async function seedTwoCondominiums(
  db: Database
): Promise<{ a: Building; b: Building }> {
  const ano = new Date().getFullYear();

  const a = await buildOne(db, {
    nome: 'Condominio Alfa',
    nomes: {
      sindico: 'Alice Síndica',
      vendedor: 'Ana Vendedora',
      comprador: 'Artur Comprador',
      pendente: 'Alex Pendente',
    },
    produtos: [
      { titulo: 'Bolo da Ana', preco: 30 },
      { titulo: 'Pão da Ana', preco: 10 },
    ],
    dataPedido: `${ano}-03-10T15:00:00.000Z`,
  });

  const b = await buildOne(db, {
    nome: 'Condominio Beta',
    nomes: {
      sindico: 'Bruno Síndico',
      vendedor: 'Bia Vendedora',
      comprador: 'Breno Comprador',
      pendente: 'Bela Pendente',
    },
    produtos: [
      { titulo: 'Bolo da Bia', preco: 40 },
      { titulo: 'Pão da Bia', preco: 20 },
    ],
    dataPedido: `${ano}-03-11T15:00:00.000Z`,
  });

  return { a, b };
}
