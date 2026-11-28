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
      foto: 'loja-roberta',
    },
    {
      nome: 'Caio Matos',
      unidade: 'Bloco A - 101',
      email: 'caio@email.com',
      tipo: 'AMBOS',
      foto: 'loja-caio',
    },
    // The manager exists from the seed because somebody has to hand out the
    // first invite code: a building with no manager has no way in.
    {
      nome: 'Davi Cardoso',
      unidade: 'Bloco A - 1',
      email: 'davi@email.com',
      tipo: 'SINDICO',
      foto: 'loja-davi',
    },
    // Mais três vendedores, em blocos diferentes dos primeiros: com três lojas
    // só do Bloco A a vitrine não mostrava que o condomínio tem mais de um
    // prédio, e a busca por nome tinha pouco o que filtrar.
    {
      nome: 'Marina Alves',
      unidade: 'Bloco B - 204',
      email: 'marina@email.com',
      tipo: 'AMBOS',
      foto: 'loja-pizza',
    },
    {
      nome: 'Thiago Nunes',
      unidade: 'Bloco B - 302',
      email: 'thiago@email.com',
      tipo: 'AMBOS',
      foto: 'loja-acai',
    },
    {
      nome: 'Helena Prado',
      unidade: 'Bloco C - 108',
      email: 'helena@email.com',
      tipo: 'AMBOS',
      foto: 'loja-japonesa',
    },
  ];

  for (const morador of moradores) {
    await database.runAsync(
      `INSERT INTO usuario
        (condominio_id, nome, bloco_unidade, email, senha, tipo_usuario, status, foto_url)
       SELECT ?, ?, ?, ?, ?, ?, 'CONFIRMADO', ?
       WHERE NOT EXISTS (
         SELECT 1 FROM usuario WHERE email = ?
       )`,
      condominio.id,
      morador.nome,
      morador.unidade,
      morador.email,
      await hashPassword(DEMO_PASSWORD),
      morador.tipo,
      morador.foto ?? null,
      morador.email
    );

    // O INSERT acima não roda para quem já está no banco, então num aparelho
    // que abriu o app antes desta versão a coluna nova ficaria NULL para
    // sempre e a loja nunca ganharia foto. Só preenche o que está vazio: foto
    // que o morador tenha escolhido não se sobrescreve.
    if (morador.foto) {
      await database.runAsync(
        `UPDATE usuario SET foto_url = ?
          WHERE email = ? AND foto_url IS NULL`,
        morador.foto,
        morador.email
      );
    }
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
  // A foto viaja como chave, não como URL: o arquivo mora em assets/ e
  // src/images/catalog.ts resolve a chave na hora de desenhar. Antes quatro
  // destes apontavam para o Unsplash, o que punha a vitrine na mão da rede no
  // dia da apresentação -- exatamente o 404 que o comentário logo abaixo dizia
  // querer evitar.
  const produtos = [
    {
      vendedor: 'roberta@email.com',
      titulo: 'Misto Quente',
      descricao: 'Misto quente artesanal',
      preco: 29.5,
      foto: 'misto-quente',
    },
    {
      vendedor: 'roberta@email.com',
      titulo: 'Hamburguer Duplo',
      descricao: 'Hambúrguer artesanal',
      preco: 39.9,
      foto: 'hamburguer-duplo',
    },
    {
      vendedor: 'roberta@email.com',
      titulo: 'Bolo de Chocolate',
      descricao: 'Bolo de chocolate caseiro',
      preco: 25,
      foto: 'bolo-chocolate',
    },
    {
      vendedor: 'roberta@email.com',
      titulo: 'Suco Natural 1L',
      descricao: 'Suco natural de frutas',
      preco: 12,
      foto: 'suco-natural',
    },
    {
      vendedor: 'caio@email.com',
      titulo: 'Coxinha de frango (6un)',
      descricao: 'Massa caseira, recheio de frango desfiado com catupiry',
      preco: 24,
      foto: 'coxinha',
    },
    {
      vendedor: 'caio@email.com',
      titulo: 'Marmita executiva',
      descricao: 'Arroz, feijão, salada e a proteína do dia',
      preco: 22,
      foto: 'marmita',
    },
    {
      vendedor: 'caio@email.com',
      titulo: 'Pão de fermentação natural',
      descricao: 'Fornada do dia, 700g',
      preco: 28,
      foto: 'pao-fermentacao',
    },
    {
      vendedor: 'davi@email.com',
      titulo: 'Brigadeiro gourmet (12un)',
      descricao: 'Chocolate belga e granulado crocante',
      preco: 32,
      foto: 'brigadeiro',
    },
    {
      vendedor: 'davi@email.com',
      titulo: 'Café coado 500ml',
      descricao: 'Grão moído na hora, sem açúcar',
      preco: 10,
      foto: 'cafe-coado',
    },
    {
      vendedor: 'marina@email.com',
      titulo: 'Pizza calabresa',
      descricao: 'Massa de fermentação lenta, calabresa fatiada na hora',
      preco: 48,
      foto: 'pizza-calabresa',
    },
    {
      vendedor: 'marina@email.com',
      titulo: 'Calzone de presunto e queijo',
      descricao: 'Fechado à mão, sai do forno na hora da entrega',
      preco: 32,
      foto: 'calzone',
    },
    {
      vendedor: 'marina@email.com',
      titulo: 'Focaccia de tomate',
      descricao: 'Tomate confitado, alecrim e azeite',
      preco: 26,
      foto: 'focaccia',
    },
    {
      vendedor: 'thiago@email.com',
      titulo: 'Açaí 500ml com granola',
      descricao: 'Açaí batido na hora, granola e banana',
      preco: 22,
      foto: 'acai-500ml',
    },
    {
      vendedor: 'thiago@email.com',
      titulo: 'Suco de frutas vermelhas',
      descricao: 'Morango, amora e framboesa, sem açúcar',
      preco: 14,
      foto: 'suco-vermelho',
    },
    {
      vendedor: 'thiago@email.com',
      titulo: 'Bowl de iogurte com granola',
      descricao: 'Iogurte natural, frutas da estação e mel',
      preco: 19,
      foto: 'bowl-iogurte',
    },
    {
      vendedor: 'helena@email.com',
      titulo: 'Combinado 20 peças',
      descricao: 'Sashimi, niguiri e uramaki de salmão',
      preco: 68,
      foto: 'combinado',
    },
    {
      vendedor: 'helena@email.com',
      titulo: 'Gyoza (6un)',
      descricao: 'Massa caseira, recheio de porco e repolho',
      preco: 28,
      foto: 'gyoza',
    },
    {
      vendedor: 'helena@email.com',
      titulo: 'Yakisoba de frango',
      descricao: 'Macarrão, legumes salteados e molho shoyu',
      preco: 34,
      foto: 'yakisoba',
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

    // Mesmo motivo do morador, com um caso a mais: quatro destes produtos já
    // existiam apontando para images.unsplash.com, então além do NULL também
    // se troca o hotlink antigo pela chave local. O casamento é por vendedor
    // e título, que é o par que identifica uma linha do próprio seed -- um
    // produto criado por um morador não entra aqui.
    await database.runAsync(
      `UPDATE produto SET foto_url = ?
        WHERE vendedor_id = ? AND titulo = ?
          AND (foto_url IS NULL OR foto_url LIKE 'http%')`,
      produto.foto,
      vendedorId,
      produto.titulo
    );
  }

  // Um pedido já finalizado por morador. Sem isto um banco novo não tem pedido
  // nenhum, e a tela de avaliação fica sem porta: "Avaliar" só aparece em
  // pedido FINALIZADO (`OrdersScreen`), e o comprador não pode levar o próprio
  // pedido até lá -- quem avança o status é o vendedor, de outra conta. Era
  // por isso que a tela existia, passava nos testes e ninguém conseguia ver.
  //
  // Cada morador compra de um vizinho diferente, então qualquer conta de
  // demonstração abre o app com um pedido para avaliar e, do outro lado, com
  // uma venda no painel.
  const pedidosDemo = [
    { comprador: 'roberta@email.com', vendedor: 'caio@email.com', titulo: 'Coxinha de frango (6un)', quantidade: 2 },
    { comprador: 'caio@email.com', vendedor: 'marina@email.com', titulo: 'Pizza calabresa', quantidade: 1 },
    { comprador: 'marina@email.com', vendedor: 'thiago@email.com', titulo: 'Açaí 500ml com granola', quantidade: 1 },
    { comprador: 'thiago@email.com', vendedor: 'helena@email.com', titulo: 'Gyoza (6un)', quantidade: 2 },
    { comprador: 'helena@email.com', vendedor: 'roberta@email.com', titulo: 'Bolo de Chocolate', quantidade: 1 },
    { comprador: 'davi@email.com', vendedor: 'roberta@email.com', titulo: 'Suco Natural 1L', quantidade: 1 },
  ];

  for (const [posicao, demo] of pedidosDemo.entries()) {
    const comprador = await database.getFirstAsync<{ id: number }>(
      `SELECT id FROM usuario WHERE email = ?`,
      demo.comprador
    );

    const vendedorId = vendedores.get(demo.vendedor);

    if (!comprador || vendedorId === undefined) continue;

    const item = await database.getFirstAsync<{ id: number; preco: number }>(
      `SELECT id, preco FROM produto
        WHERE vendedor_id = ? AND titulo = ?`,
      vendedorId,
      demo.titulo
    );

    if (!item) continue;

    // A chave natural deste pedido é o par comprador + produto: é o que
    // permite o mesmo WHERE NOT EXISTS dos outros inserts, num par de tabelas
    // que não tem coluna única própria. Pedido que o morador tenha feito à mão
    // com esse mesmo item também conta, e aí o seed não entra -- o que se quer
    // é que exista um, não que exista o nosso.
    const pedido = await database.runAsync(
      `INSERT INTO pedido
        (condominio_id, comprador_id, janela_horario, status_entrega, data_pedido)
       SELECT ?, ?, 'A combinar', 'FINALIZADO', ?
       WHERE NOT EXISTS (
         SELECT 1 FROM pedido
         INNER JOIN item_pedido ON item_pedido.pedido_id = pedido.id
         WHERE pedido.comprador_id = ? AND item_pedido.produto_id = ?
       )`,
      condominio.id,
      comprador.id,
      new Date(Date.now() - (posicao + 1) * 24 * 60 * 60 * 1000).toISOString(),
      comprador.id,
      item.id
    );

    if (!pedido.changes) continue;

    await database.runAsync(
      `INSERT INTO item_pedido
        (pedido_id, produto_id, quantidade, preco_unitario)
       SELECT ?, ?, ?, ?
       WHERE NOT EXISTS (
         SELECT 1 FROM item_pedido
         WHERE pedido_id = ? AND produto_id = ?
       )`,
      pedido.lastInsertRowId,
      item.id,
      demo.quantidade,
      item.preco,
      pedido.lastInsertRowId,
      item.id
    );
  }
}
