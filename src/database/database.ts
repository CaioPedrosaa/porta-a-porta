import { forTenant, requireMember, requireSindico } from './tenant';

import type { Session, UserStatus } from './session';

// The repository. Every function here takes the session and reaches the
// database only through forTenant(session), which refuses any query that does
// not name $condominioId. That is the whole point of P1: the condominium is
// not a column somebody remembers to filter by, it is the only way in.
//
// Portuguese is the domain language (tables, columns, screen text); English is
// the code. Both on purpose -- CLAUDE.md rule 11.

export async function getProducts(session: Session) {
  const tenant = forTenant(session);

  return tenant.all<{
    id: number;
    titulo: string;
    descricao: string | null;
    preco: number;
    foto_url: string | null;
    vendedor_id: number;
    nome_vendedor: string;
  }>(
    `SELECT
       produto.id,
       produto.titulo,
       produto.descricao,
       produto.preco,
       produto.foto_url,
       produto.vendedor_id,
       usuario.nome AS nome_vendedor
     FROM produto
     INNER JOIN usuario ON usuario.id = produto.vendedor_id
     WHERE produto.status = 'ATIVO'
       AND produto.condominio_id = $condominioId
     ORDER BY produto.id`
  );
}

// The showcase lists stores, not loose products (plano-p2.md section 2). A
// store is a resident with at least one active product, so the list has no
// empty storefronts in it; the item count and the rating travel with the row
// because the showcase shows both and a query per store would be N+1.
//
// Counting and averaging happen in scalar subqueries, not in joins: products
// and reviews fan out against each other, and an AVG over that product is the
// kind of number that looks right until a seller has two of one and three of
// the other.
export async function getStores(session: Session) {
  const tenant = forTenant(session);

  return tenant.all<{
    vendedor_id: number;
    nome_vendedor: string;
    bloco_unidade: string;
    foto_url: string | null;
    total_itens: number;
    media: number | null;
    total_avaliacoes: number;
  }>(
    `SELECT
       usuario.id AS vendedor_id,
       usuario.nome AS nome_vendedor,
       usuario.bloco_unidade,
       usuario.foto_url,
       (SELECT COUNT(*)
          FROM produto
         WHERE produto.vendedor_id = usuario.id
           AND produto.status = 'ATIVO'
           AND produto.condominio_id = $condominioId) AS total_itens,
       (SELECT ROUND(AVG(avaliacao.nota), 1)
          FROM avaliacao
          INNER JOIN pedido ON pedido.id = avaliacao.pedido_id
         WHERE avaliacao.vendedor_id = usuario.id
           AND pedido.condominio_id = $condominioId) AS media,
       (SELECT COUNT(*)
          FROM avaliacao
          INNER JOIN pedido ON pedido.id = avaliacao.pedido_id
         WHERE avaliacao.vendedor_id = usuario.id
           AND pedido.condominio_id = $condominioId) AS total_avaliacoes
     FROM usuario
     WHERE usuario.condominio_id = $condominioId
       AND usuario.status = 'CONFIRMADO'
       AND EXISTS (SELECT 1
                     FROM produto
                    WHERE produto.vendedor_id = usuario.id
                      AND produto.status = 'ATIVO'
                      AND produto.condominio_id = $condominioId)
     ORDER BY usuario.nome`
  );
}

export async function createOrder(
  session: Session,
  params: {
    janelaHorario: string;
    itens: { produtoId: number; quantidade: number; precoUnitario: number }[];
  }
): Promise<number> {
  const tenant = forTenant(session);

  if (params.itens.length === 0) {
    throw new Error('O pedido precisa ter pelo menos um produto.');
  }

  let pedidoId = 0;

  await tenant.transaction(async () => {
    const result = await tenant.run(
      `INSERT INTO pedido
        (condominio_id, comprador_id, janela_horario, status_entrega, data_pedido)
       VALUES ($condominioId, $compradorId, $janelaHorario, 'PENDENTE', $dataPedido)`,
      {
        $compradorId: tenant.usuarioId,
        $janelaHorario: params.janelaHorario,
        $dataPedido: new Date().toISOString(),
      }
    );

    pedidoId = result.lastInsertRowId;

    for (const item of params.itens) {
      // INSERT ... SELECT instead of VALUES: the row only exists if the
      // product is from this condominium, so an id from another building
      // cannot be slipped into a basket.
      const inserido = await tenant.run(
        `INSERT INTO item_pedido (pedido_id, produto_id, quantidade, preco_unitario)
         SELECT $pedidoId, produto.id, $quantidade, $precoUnitario
         FROM produto
         WHERE produto.id = $produtoId
           AND produto.condominio_id = $condominioId`,
        {
          $pedidoId: pedidoId,
          $produtoId: item.produtoId,
          $quantidade: item.quantidade,
          $precoUnitario: item.precoUnitario,
        }
      );

      if (inserido.changes === 0) {
        throw new Error('Esse produto não é do seu condomínio.');
      }
    }
  });

  return pedidoId;
}

export async function getOrders(session: Session): Promise<
  {
    id: number;
    seller: string;
    sellerId: number;
    product: string;
    price: number;
    image: string;
    status: string;
    orderedAt: string;
  }[]
> {
  const tenant = forTenant(session);

  const orders = await tenant.all<{
    id: number;
    seller: string;
    sellerId: number;
    product: string;
    price: number;
    image: string | null;
    status: string;
    orderedAt: string;
  }>(
    `SELECT
       pedido.id AS id,
       COALESCE(MIN(usuario.nome), 'Vendedor') AS seller,
       MIN(produto.vendedor_id) AS sellerId,
       GROUP_CONCAT(produto.titulo, ' + ') AS product,
       SUM(item_pedido.quantidade * item_pedido.preco_unitario) AS price,
       MIN(produto.foto_url) AS image,
       pedido.status_entrega AS status,
       pedido.data_pedido AS orderedAt
     FROM pedido
     INNER JOIN item_pedido
       ON item_pedido.pedido_id = pedido.id
     INNER JOIN produto
       ON produto.id = item_pedido.produto_id
     INNER JOIN usuario
       ON usuario.id = produto.vendedor_id
     WHERE pedido.comprador_id = $compradorId
       AND pedido.condominio_id = $condominioId
     GROUP BY pedido.id
     ORDER BY pedido.id DESC`,
    { $compradorId: tenant.usuarioId }
  );

  return orders.map((order) => ({
    ...order,
    image: order.image ?? '',
    status:
      order.status === 'PENDENTE'
        ? 'Pedido Pendente'
        : order.status === 'ACEITO'
        ? 'Pedido Aceito'
        : order.status === 'EM_PREPARO'
        ? 'Em preparo'
        : order.status === 'A_CAMINHO'
        ? 'A caminho'
        : order.status === 'FINALIZADO'
        ? 'Pedido Finalizado'
        : order.status,
  }));
}

export async function updateOrderStatus(
  session: Session,
  pedidoId: number,
  status: string
): Promise<void> {
  const tenant = forTenant(session);

  const statusPermitidos = ['ACEITO', 'EM_PREPARO', 'A_CAMINHO', 'FINALIZADO'];

  if (!statusPermitidos.includes(status)) {
    throw new Error('Status do pedido inválido.');
  }

  const result = await tenant.run(
    `UPDATE pedido
     SET status_entrega = $status
     WHERE id = $pedidoId
       AND condominio_id = $condominioId
       AND EXISTS (
         SELECT 1
         FROM item_pedido
         INNER JOIN produto
           ON produto.id = item_pedido.produto_id
         WHERE item_pedido.pedido_id = pedido.id
           AND produto.vendedor_id = $vendedorId
       )`,
    { $status: status, $pedidoId: pedidoId, $vendedorId: tenant.usuarioId }
  );

  if (result.changes === 0) {
    throw new Error(
      'Pedido não encontrado ou você não tem permissão para atualizá-lo.'
    );
  }
}

export async function createProduct(
  session: Session,
  params: {
    titulo: string;
    descricao: string;
    preco: number;
    fotoUrl?: string;
  }
): Promise<number> {
  const tenant = forTenant(session);

  if (!params.titulo.trim()) {
    throw new Error('O nome do produto é obrigatório.');
  }

  if (!Number.isFinite(params.preco) || params.preco < 0) {
    throw new Error('Informe um preço válido.');
  }

  const quantidade = await tenant.first<{ total: number }>(
    `SELECT COUNT(*) AS total
     FROM produto
     WHERE vendedor_id = $vendedorId
       AND condominio_id = $condominioId
       AND status = 'ATIVO'`,
    { $vendedorId: tenant.usuarioId }
  );

  if ((quantidade?.total ?? 0) >= 15) {
    throw new Error('Você atingiu o limite de 15 produtos ativos.');
  }

  const result = await tenant.run(
    `INSERT INTO produto
       (vendedor_id, condominio_id, titulo, descricao, preco, foto_url, status)
     VALUES ($vendedorId, $condominioId, $titulo, $descricao, $preco, $fotoUrl, 'ATIVO')`,
    {
      $vendedorId: tenant.usuarioId,
      $titulo: params.titulo.trim(),
      $descricao: params.descricao.trim(),
      $preco: params.preco,
      $fotoUrl: params.fotoUrl ?? null,
    }
  );

  return result.lastInsertRowId;
}

// Two readers, one query. The seller's own screen needs the inactive rows --
// they are what reactivating a product acts on -- and a buyer looking at a
// store menu must never see them, so the cut is the caller's to ask for and
// the default stays what it was (plano-p2.md section 4, step 2).
export async function getProductsBySeller(
  session: Session,
  vendedorId: number,
  options: { activeOnly?: boolean } = {}
) {
  const tenant = forTenant(session);

  await requireMember(tenant, vendedorId, 'vendedor');

  return tenant.all<{
    id: number;
    titulo: string;
    descricao: string | null;
    preco: number;
    foto_url: string | null;
    status: string;
    condominio_id: number;
  }>(
    `SELECT id, titulo, descricao, preco, foto_url, status, condominio_id
     FROM produto
     WHERE vendedor_id = $vendedorId
       AND condominio_id = $condominioId
       AND ($apenasAtivos = 0 OR status = 'ATIVO')
     ORDER BY id DESC`,
    { $vendedorId: vendedorId, $apenasAtivos: options.activeOnly ? 1 : 0 }
  );
}

export async function updateProduct(
  session: Session,
  params: {
    produtoId: number;
    titulo: string;
    descricao: string;
    preco: number;
    fotoUrl?: string;
  }
): Promise<void> {
  const tenant = forTenant(session);

  if (!params.titulo.trim()) {
    throw new Error('O nome do produto é obrigatório.');
  }

  if (!Number.isFinite(params.preco) || params.preco < 0) {
    throw new Error('Informe um preço válido.');
  }

  const result = await tenant.run(
    `UPDATE produto
     SET titulo = $titulo,
         descricao = $descricao,
         preco = $preco,
         foto_url = $fotoUrl
     WHERE id = $produtoId
       AND vendedor_id = $vendedorId
       AND condominio_id = $condominioId`,
    {
      $titulo: params.titulo.trim(),
      $descricao: params.descricao.trim(),
      $preco: params.preco,
      $fotoUrl: params.fotoUrl ?? null,
      $produtoId: params.produtoId,
      $vendedorId: tenant.usuarioId,
    }
  );

  if (result.changes === 0) {
    throw new Error(
      'Produto não encontrado ou você não tem permissão para editá-lo.'
    );
  }
}

export async function deactivateProduct(
  session: Session,
  produtoId: number
): Promise<void> {
  const tenant = forTenant(session);

  const result = await tenant.run(
    `UPDATE produto
     SET status = 'INATIVO'
     WHERE id = $produtoId
       AND vendedor_id = $vendedorId
       AND condominio_id = $condominioId
       AND status = 'ATIVO'`,
    { $produtoId: produtoId, $vendedorId: tenant.usuarioId }
  );

  if (result.changes === 0) {
    throw new Error(
      'Produto não encontrado, já desativado ou você não tem permissão para desativá-lo.'
    );
  }
}

export async function reactivateProduct(
  session: Session,
  produtoId: number
): Promise<void> {
  const tenant = forTenant(session);

  const produto = await tenant.first<{ id: number }>(
    `SELECT id
     FROM produto
     WHERE id = $produtoId
       AND vendedor_id = $vendedorId
       AND condominio_id = $condominioId
       AND status = 'INATIVO'`,
    { $produtoId: produtoId, $vendedorId: tenant.usuarioId }
  );

  if (!produto) {
    throw new Error(
      'Produto não encontrado, já ativo ou você não tem permissão para reativá-lo.'
    );
  }

  const quantidade = await tenant.first<{ total: number }>(
    `SELECT COUNT(*) AS total
     FROM produto
     WHERE vendedor_id = $vendedorId
       AND condominio_id = $condominioId
       AND status = 'ATIVO'`,
    { $vendedorId: tenant.usuarioId }
  );

  if ((quantidade?.total ?? 0) >= 15) {
    throw new Error('Você atingiu o limite de 15 produtos ativos.');
  }

  await tenant.run(
    `UPDATE produto
     SET status = 'ATIVO'
     WHERE id = $produtoId
       AND vendedor_id = $vendedorId
       AND condominio_id = $condominioId
       AND status = 'INATIVO'`,
    { $produtoId: produtoId, $vendedorId: tenant.usuarioId }
  );
}

export async function getOrdersBySeller(session: Session) {
  const tenant = forTenant(session);

  return tenant.all<{
    id: number;
    comprador_id: number;
    nome_comprador: string;
    bloco_unidade: string;
    data_pedido: string;
    status_entrega: string;
    total: number;
    produtos: string;
  }>(
    `SELECT
       pedido.id AS id,
       pedido.comprador_id AS comprador_id,
       usuario.nome AS nome_comprador,
       usuario.bloco_unidade AS bloco_unidade,
       pedido.data_pedido AS data_pedido,
       pedido.status_entrega AS status_entrega,
       SUM(item_pedido.quantidade * item_pedido.preco_unitario) AS total,
       GROUP_CONCAT(produto.titulo, ' + ') AS produtos
     FROM pedido
     INNER JOIN item_pedido
       ON item_pedido.pedido_id = pedido.id
     INNER JOIN produto
       ON produto.id = item_pedido.produto_id
     INNER JOIN usuario
       ON usuario.id = pedido.comprador_id
     WHERE produto.vendedor_id = $vendedorId
       AND pedido.condominio_id = $condominioId
     GROUP BY pedido.id
     ORDER BY pedido.id DESC`,
    { $vendedorId: tenant.usuarioId }
  );
}

export async function createReview(
  session: Session,
  params: {
    pedidoId: number;
    vendedorId: number;
    nota: number;
    comentario?: string;
  }
): Promise<void> {
  const tenant = forTenant(session);

  if (!Number.isInteger(params.nota) || params.nota < 1 || params.nota > 5) {
    throw new Error('A nota deve ser um número inteiro entre 1 e 5.');
  }

  if (params.comentario && params.comentario.length > 500) {
    throw new Error('O comentário deve ter no máximo 500 caracteres.');
  }

  const pedido = await tenant.first<{
    id: number;
    comprador_id: number;
    status_entrega: string;
  }>(
    `SELECT id, comprador_id, status_entrega
     FROM pedido
     WHERE id = $pedidoId
       AND condominio_id = $condominioId`,
    { $pedidoId: params.pedidoId }
  );

  if (!pedido || pedido.comprador_id !== tenant.usuarioId) {
    throw new Error(
      'Pedido não encontrado ou você não tem permissão para avaliá-lo.'
    );
  }

  if (pedido.status_entrega !== 'FINALIZADO') {
    throw new Error('Só é possível avaliar um pedido finalizado.');
  }

  const vendedorDoPedido = await tenant.first<{ id: number }>(
    `SELECT produto.vendedor_id AS id
     FROM item_pedido
     INNER JOIN produto
       ON produto.id = item_pedido.produto_id
     WHERE item_pedido.pedido_id = $pedidoId
       AND produto.vendedor_id = $vendedorId
       AND produto.condominio_id = $condominioId
     LIMIT 1`,
    { $pedidoId: params.pedidoId, $vendedorId: params.vendedorId }
  );

  if (!vendedorDoPedido) {
    throw new Error('Esse vendedor não possui produtos nesse pedido.');
  }

  const avaliacaoExistente = await tenant.first<{ id: number }>(
    `SELECT avaliacao.id
     FROM avaliacao
     INNER JOIN pedido ON pedido.id = avaliacao.pedido_id
     WHERE avaliacao.pedido_id = $pedidoId
       AND avaliacao.comprador_id = $compradorId
       AND avaliacao.vendedor_id = $vendedorId
       AND pedido.condominio_id = $condominioId`,
    {
      $pedidoId: params.pedidoId,
      $compradorId: tenant.usuarioId,
      $vendedorId: params.vendedorId,
    }
  );

  if (avaliacaoExistente) {
    throw new Error('Você já avaliou esse vendedor neste pedido.');
  }

  await tenant.run(
    `INSERT INTO avaliacao
       (pedido_id, comprador_id, vendedor_id, nota, comentario, data_avaliacao)
     SELECT $pedidoId, $compradorId, $vendedorId, $nota, $comentario, $dataAvaliacao
     FROM pedido
     WHERE pedido.id = $pedidoId
       AND pedido.condominio_id = $condominioId`,
    {
      $pedidoId: params.pedidoId,
      $compradorId: tenant.usuarioId,
      $vendedorId: params.vendedorId,
      $nota: params.nota,
      $comentario: params.comentario?.trim() || null,
      $dataAvaliacao: new Date().toISOString(),
    }
  );
}

export async function getReviewsBySeller(session: Session, vendedorId: number) {
  const tenant = forTenant(session);

  await requireMember(tenant, vendedorId, 'vendedor');

  return tenant.all<{
    id: number;
    pedido_id: number;
    comprador_id: number;
    nome_comprador: string;
    nota: number;
    comentario: string | null;
    data_avaliacao: string;
  }>(
    `SELECT
       avaliacao.id,
       avaliacao.pedido_id,
       avaliacao.comprador_id,
       usuario.nome AS nome_comprador,
       avaliacao.nota,
       avaliacao.comentario,
       avaliacao.data_avaliacao
     FROM avaliacao
     INNER JOIN usuario
       ON usuario.id = avaliacao.comprador_id
     INNER JOIN pedido
       ON pedido.id = avaliacao.pedido_id
     WHERE avaliacao.vendedor_id = $vendedorId
       AND pedido.condominio_id = $condominioId
     ORDER BY avaliacao.id DESC`,
    { $vendedorId: vendedorId }
  );
}

export async function getSellerRating(
  session: Session,
  vendedorId: number
): Promise<{ media: number; totalAvaliacoes: number }> {
  const tenant = forTenant(session);

  await requireMember(tenant, vendedorId, 'vendedor');

  const result = await tenant.first<{
    media: number | null;
    totalAvaliacoes: number;
  }>(
    `SELECT
       ROUND(AVG(avaliacao.nota), 1) AS media,
       COUNT(*) AS totalAvaliacoes
     FROM avaliacao
     INNER JOIN pedido ON pedido.id = avaliacao.pedido_id
     WHERE avaliacao.vendedor_id = $vendedorId
       AND pedido.condominio_id = $condominioId`,
    { $vendedorId: vendedorId }
  );

  return {
    media: result?.media ?? 0,
    totalAvaliacoes: result?.totalAvaliacoes ?? 0,
  };
}

export async function getOrderDetails(session: Session, pedidoId: number) {
  const tenant = forTenant(session);

  return tenant.all<{
    produto_id: number;
    titulo: string;
    quantidade: number;
    preco_unitario: number;
    subtotal: number;
    vendedor_id: number;
    nome_vendedor: string;
  }>(
    `SELECT
       produto.id AS produto_id,
       produto.titulo AS titulo,
       item_pedido.quantidade AS quantidade,
       item_pedido.preco_unitario AS preco_unitario,
       item_pedido.quantidade * item_pedido.preco_unitario AS subtotal,
       produto.vendedor_id AS vendedor_id,
       usuario.nome AS nome_vendedor
     FROM item_pedido
     INNER JOIN produto
       ON produto.id = item_pedido.produto_id
     INNER JOIN usuario
       ON usuario.id = produto.vendedor_id
     INNER JOIN pedido
       ON pedido.id = item_pedido.pedido_id
     WHERE item_pedido.pedido_id = $pedidoId
       AND pedido.condominio_id = $condominioId
     ORDER BY item_pedido.id ASC`,
    { $pedidoId: pedidoId }
  );
}

export async function getOrderDetailsForBuyer(
  session: Session,
  pedidoId: number
) {
  const tenant = forTenant(session);

  const pedido = await tenant.first<{ id: number }>(
    `SELECT id
     FROM pedido
     WHERE id = $pedidoId
       AND comprador_id = $compradorId
       AND condominio_id = $condominioId`,
    { $pedidoId: pedidoId, $compradorId: tenant.usuarioId }
  );

  if (!pedido) {
    throw new Error(
      'Pedido não encontrado ou você não tem permissão para visualizá-lo.'
    );
  }

  return getOrderDetails(session, pedidoId);
}

export async function getSellerSalesSummary(session: Session): Promise<{
  totalPedidos: number;
  faturamentoTotal: number;
}> {
  const tenant = forTenant(session);

  const result = await tenant.first<{
    totalPedidos: number;
    faturamentoTotal: number;
  }>(
    `SELECT
       COUNT(DISTINCT pedido.id) AS totalPedidos,
       COALESCE(
         SUM(item_pedido.quantidade * item_pedido.preco_unitario),
         0
       ) AS faturamentoTotal
     FROM pedido
     INNER JOIN item_pedido
       ON item_pedido.pedido_id = pedido.id
     INNER JOIN produto
       ON produto.id = item_pedido.produto_id
     WHERE produto.vendedor_id = $vendedorId
       AND pedido.condominio_id = $condominioId
       AND pedido.status_entrega = 'FINALIZADO'`,
    { $vendedorId: tenant.usuarioId }
  );

  return {
    totalPedidos: result?.totalPedidos ?? 0,
    faturamentoTotal: result?.faturamentoTotal ?? 0,
  };
}

export async function getSellerSalesByPeriod(
  session: Session,
  inicio: string,
  fim: string
): Promise<{ totalPedidos: number; faturamentoTotal: number }> {
  const tenant = forTenant(session);

  const result = await tenant.first<{
    totalPedidos: number;
    faturamentoTotal: number;
  }>(
    `SELECT
       COUNT(DISTINCT pedido.id) AS totalPedidos,
       COALESCE(
         SUM(item_pedido.quantidade * item_pedido.preco_unitario),
         0
       ) AS faturamentoTotal
     FROM pedido
     INNER JOIN item_pedido
       ON item_pedido.pedido_id = pedido.id
     INNER JOIN produto
       ON produto.id = item_pedido.produto_id
     WHERE produto.vendedor_id = $vendedorId
       AND pedido.condominio_id = $condominioId
       AND pedido.status_entrega = 'FINALIZADO'
       AND pedido.data_pedido >= $inicio
       AND pedido.data_pedido < $fim`,
    { $vendedorId: tenant.usuarioId, $inicio: inicio, $fim: fim }
  );

  return {
    totalPedidos: result?.totalPedidos ?? 0,
    faturamentoTotal: result?.faturamentoTotal ?? 0,
  };
}

export async function getSellerOrdersByStatus(
  session: Session,
  status: string
) {
  const tenant = forTenant(session);

  const statusPermitidos = [
    'PENDENTE',
    'ACEITO',
    'EM_PREPARO',
    'A_CAMINHO',
    'FINALIZADO',
  ];

  if (!statusPermitidos.includes(status)) {
    throw new Error('Status do pedido inválido.');
  }

  return tenant.all<{
    id: number;
    comprador_id: number;
    nome_comprador: string;
    bloco_unidade: string;
    data_pedido: string;
    status_entrega: string;
    total: number;
    produtos: string;
  }>(
    `SELECT
       pedido.id AS id,
       pedido.comprador_id AS comprador_id,
       usuario.nome AS nome_comprador,
       usuario.bloco_unidade AS bloco_unidade,
       pedido.data_pedido AS data_pedido,
       pedido.status_entrega AS status_entrega,
       SUM(item_pedido.quantidade * item_pedido.preco_unitario) AS total,
       GROUP_CONCAT(produto.titulo, ' + ') AS produtos
     FROM pedido
     INNER JOIN item_pedido
       ON item_pedido.pedido_id = pedido.id
     INNER JOIN produto
       ON produto.id = item_pedido.produto_id
     INNER JOIN usuario
       ON usuario.id = pedido.comprador_id
     WHERE produto.vendedor_id = $vendedorId
       AND pedido.condominio_id = $condominioId
       AND pedido.status_entrega = $status
     GROUP BY pedido.id
     ORDER BY pedido.id DESC`,
    { $vendedorId: tenant.usuarioId, $status: status }
  );
}

export async function createConversation(
  session: Session,
  pedidoId: number
): Promise<number> {
  const tenant = forTenant(session);

  const pedido = await tenant.first<{ id: number }>(
    `SELECT id
     FROM pedido
     WHERE id = $pedidoId
       AND condominio_id = $condominioId`,
    { $pedidoId: pedidoId }
  );

  if (!pedido) {
    throw new Error('Pedido não encontrado.');
  }

  const conversaExistente = await tenant.first<{ id: number }>(
    `SELECT conversa.id
     FROM conversa
     INNER JOIN pedido ON pedido.id = conversa.pedido_id
     WHERE conversa.pedido_id = $pedidoId
       AND pedido.condominio_id = $condominioId`,
    { $pedidoId: pedidoId }
  );

  if (conversaExistente) {
    return conversaExistente.id;
  }

  const result = await tenant.run(
    `INSERT INTO conversa (pedido_id, status)
     SELECT pedido.id, 'ATIVA'
     FROM pedido
     WHERE pedido.id = $pedidoId
       AND pedido.condominio_id = $condominioId`,
    { $pedidoId: pedidoId }
  );

  return result.lastInsertRowId;
}

export async function sendMessage(
  session: Session,
  params: { pedidoId: number; texto: string }
): Promise<number> {
  const tenant = forTenant(session);

  const texto = params.texto.trim();

  if (!texto) {
    throw new Error('A mensagem não pode estar vazia.');
  }

  if (texto.length > 2000) {
    throw new Error('A mensagem deve ter no máximo 2000 caracteres.');
  }

  const pedido = await tenant.first<{ id: number }>(
    `SELECT id
     FROM pedido
     WHERE id = $pedidoId
       AND condominio_id = $condominioId
       AND (
         comprador_id = $remetenteId
         OR EXISTS (
           SELECT 1
           FROM item_pedido
           INNER JOIN produto
             ON produto.id = item_pedido.produto_id
           WHERE item_pedido.pedido_id = pedido.id
             AND produto.vendedor_id = $remetenteId
         )
       )`,
    { $pedidoId: params.pedidoId, $remetenteId: tenant.usuarioId }
  );

  if (!pedido) {
    throw new Error(
      'Pedido não encontrado ou você não tem permissão para enviar mensagens.'
    );
  }

  const conversaId = await createConversation(session, params.pedidoId);

  const conversa = await tenant.first<{ status: string }>(
    `SELECT conversa.status
     FROM conversa
     INNER JOIN pedido ON pedido.id = conversa.pedido_id
     WHERE conversa.id = $conversaId
       AND pedido.condominio_id = $condominioId`,
    { $conversaId: conversaId }
  );

  if (!conversa || conversa.status !== 'ATIVA') {
    throw new Error('Esta conversa está encerrada.');
  }

  const result = await tenant.run(
    `INSERT INTO mensagem_chat (pedido_id, remetente_id, texto_mensagem, data_envio)
     SELECT pedido.id, $remetenteId, $texto, $dataEnvio
     FROM pedido
     WHERE pedido.id = $pedidoId
       AND pedido.condominio_id = $condominioId`,
    {
      $pedidoId: params.pedidoId,
      $remetenteId: tenant.usuarioId,
      $texto: texto,
      $dataEnvio: new Date().toISOString(),
    }
  );

  return result.lastInsertRowId;
}

export async function getMessagesByOrder(session: Session, pedidoId: number) {
  const tenant = forTenant(session);

  return tenant.all<{
    id: number;
    pedido_id: number;
    remetente_id: number;
    nome_remetente: string;
    texto_mensagem: string;
    data_envio: string;
  }>(
    `SELECT
       mensagem_chat.id,
       mensagem_chat.pedido_id,
       mensagem_chat.remetente_id,
       usuario.nome AS nome_remetente,
       mensagem_chat.texto_mensagem,
       mensagem_chat.data_envio
     FROM mensagem_chat
     INNER JOIN usuario
       ON usuario.id = mensagem_chat.remetente_id
     INNER JOIN pedido
       ON pedido.id = mensagem_chat.pedido_id
     WHERE mensagem_chat.pedido_id = $pedidoId
       AND pedido.condominio_id = $condominioId
     ORDER BY mensagem_chat.id ASC`,
    { $pedidoId: pedidoId }
  );
}

export async function updateConversationStatus(
  session: Session,
  pedidoId: number,
  status: 'ATIVA' | 'ENCERRADA'
): Promise<void> {
  const tenant = forTenant(session);

  const result = await tenant.run(
    `UPDATE conversa
     SET status = $status
     WHERE pedido_id IN (
       SELECT id FROM pedido
       WHERE id = $pedidoId
         AND condominio_id = $condominioId
     )`,
    { $status: status, $pedidoId: pedidoId }
  );

  if (result.changes === 0) {
    throw new Error('Conversa não encontrada.');
  }
}

// The participant is always whoever is logged in: the chat used to be told who
// was reading, which is how every message went out as the buyer (defect D5).
export async function getMessagesByOrderForParticipant(
  session: Session,
  pedidoId: number
) {
  const tenant = forTenant(session);

  const participante = await tenant.first<{ id: number }>(
    `SELECT pedido.id
     FROM pedido
     WHERE pedido.id = $pedidoId
       AND pedido.condominio_id = $condominioId
       AND (
         pedido.comprador_id = $usuarioId
         OR EXISTS (
           SELECT 1
           FROM item_pedido
           INNER JOIN produto
             ON produto.id = item_pedido.produto_id
           WHERE item_pedido.pedido_id = pedido.id
             AND produto.vendedor_id = $usuarioId
         )
       )`,
    { $pedidoId: pedidoId, $usuarioId: tenant.usuarioId }
  );

  if (!participante) {
    throw new Error(
      'Você não tem permissão para visualizar as mensagens deste pedido.'
    );
  }

  return getMessagesByOrder(session, pedidoId);
}

export async function getUserProfile(session: Session) {
  const tenant = forTenant(session);

  const usuario = await tenant.first<{
    id: number;
    nome: string;
    email: string;
    bloco_unidade: string;
    tipo_usuario: string;
    status: string;
    condominio_id: number;
    nome_condominio: string;
  }>(
    `SELECT
       usuario.id,
       usuario.nome,
       usuario.email,
       usuario.bloco_unidade,
       usuario.tipo_usuario,
       usuario.status,
       usuario.condominio_id,
       condominio.nome AS nome_condominio
     FROM usuario
     INNER JOIN condominio
       ON condominio.id = usuario.condominio_id
     WHERE usuario.id = $usuarioId
       AND usuario.condominio_id = $condominioId`,
    { $usuarioId: tenant.usuarioId }
  );

  if (!usuario) {
    throw new Error('Usuário não encontrado.');
  }

  return usuario;
}

export async function getCondominium(session: Session) {
  const tenant = forTenant(session);

  const condominio = await tenant.first<{
    id: number;
    nome: string;
    endereco: string;
  }>(
    `SELECT id, nome, endereco
     FROM condominio
     WHERE id = $condominioId`
  );

  if (!condominio) {
    throw new Error('Condomínio não encontrado.');
  }

  return condominio;
}

export async function getSellerRecentSales(
  session: Session,
  limite: number = 5
): Promise<
  {
    pedidoId: number;
    comprador: string;
    produtos: string;
    total: number;
    dataPedido: string;
    status: string;
    imagem: string | null;
  }[]
> {
  const tenant = forTenant(session);

  return tenant.all<{
    pedidoId: number;
    comprador: string;
    produtos: string;
    total: number;
    dataPedido: string;
    status: string;
    imagem: string | null;
  }>(
    `SELECT
       pedido.id AS pedidoId,
       usuario.nome AS comprador,
       GROUP_CONCAT(produto.titulo, ', ') AS produtos,
       SUM(item_pedido.quantidade * item_pedido.preco_unitario) AS total,
       pedido.data_pedido AS dataPedido,
       pedido.status_entrega AS status,
       MIN(produto.foto_url) AS imagem
     FROM pedido
     INNER JOIN usuario
       ON usuario.id = pedido.comprador_id
     INNER JOIN item_pedido
       ON item_pedido.pedido_id = pedido.id
     INNER JOIN produto
       ON produto.id = item_pedido.produto_id
     WHERE produto.vendedor_id = $vendedorId
       AND pedido.condominio_id = $condominioId
       AND pedido.status_entrega != 'CANCELADO'
     GROUP BY
       pedido.id,
       usuario.nome,
       pedido.data_pedido,
       pedido.status_entrega
     ORDER BY pedido.data_pedido DESC
     LIMIT $limite`,
    { $vendedorId: tenant.usuarioId, $limite: Math.max(1, Math.floor(limite)) }
  );
}

export async function getSellerMonthlySales(
  session: Session,
  ano: number
): Promise<{ mes: number; faturamento: number }[]> {
  const tenant = forTenant(session);

  return tenant.all<{ mes: number; faturamento: number }>(
    `SELECT
       CAST(strftime('%m', pedido.data_pedido) AS INTEGER) AS mes,
       SUM(item_pedido.quantidade * item_pedido.preco_unitario) AS faturamento
     FROM pedido
     INNER JOIN item_pedido
       ON item_pedido.pedido_id = pedido.id
     INNER JOIN produto
       ON produto.id = item_pedido.produto_id
     WHERE produto.vendedor_id = $vendedorId
       AND pedido.condominio_id = $condominioId
       AND pedido.status_entrega = 'FINALIZADO'
       AND pedido.data_pedido >= $inicio
       AND pedido.data_pedido < $fim
     GROUP BY strftime('%m', pedido.data_pedido)
     ORDER BY mes`,
    {
      $vendedorId: tenant.usuarioId,
      $inicio: `${ano}-01-01T03:00:00.000Z`,
      $fim: `${ano + 1}-01-01T03:00:00.000Z`,
    }
  );
}

// ─── Síndico: moradores e convites (P1 item 4.5) ────────────────────────────

export type Resident = {
  id: number;
  nome: string;
  bloco_unidade: string;
  email: string;
  tipo_usuario: string;
  status: UserStatus;
};

export async function getResidents(
  session: Session,
  status: UserStatus
): Promise<Resident[]> {
  const tenant = forTenant(session);

  await requireSindico(tenant);

  return tenant.all<Resident>(
    `SELECT id, nome, bloco_unidade, email, tipo_usuario, status
     FROM usuario
     WHERE condominio_id = $condominioId
       AND status = $status
     ORDER BY nome`,
    { $status: status }
  );
}

export async function setResidentStatus(
  session: Session,
  usuarioId: number,
  status: Extract<UserStatus, 'CONFIRMADO' | 'RECUSADO'>
): Promise<void> {
  const tenant = forTenant(session);

  await requireSindico(tenant);

  if (usuarioId === tenant.usuarioId) {
    throw new Error('O síndico não pode mudar o próprio acesso.');
  }

  const result = await tenant.run(
    `UPDATE usuario
     SET status = $status
     WHERE id = $usuarioId
       AND condominio_id = $condominioId
       AND status = 'PENDENTE'`,
    { $status: status, $usuarioId: usuarioId }
  );

  if (result.changes === 0) {
    throw new Error('Esse morador não está aguardando confirmação.');
  }
}

export type ActiveInvite = {
  id: number;
  codigo: string;
  expira_em: string;
};

export async function getActiveInvite(
  session: Session
): Promise<ActiveInvite | null> {
  const tenant = forTenant(session);

  await requireSindico(tenant);

  return tenant.first<ActiveInvite>(
    `SELECT id, codigo, expira_em
     FROM convite
     WHERE condominio_id = $condominioId
       AND ativo = 1
       AND expira_em > $agora
     ORDER BY id DESC
     LIMIT 1`,
    { $agora: new Date().toISOString() }
  );
}

const INVITE_DAYS = 30;

export async function createInvite(
  session: Session,
  codigo: string
): Promise<ActiveInvite> {
  const tenant = forTenant(session);

  await requireSindico(tenant);

  const agora = new Date();
  const expira = new Date(agora.getTime() + INVITE_DAYS * 24 * 60 * 60 * 1000);

  // One active code per building: a new one retires the previous, so a code
  // that leaked outside the group stops working the moment the manager
  // generates another.
  await tenant.run(
    `UPDATE convite
     SET ativo = 0
     WHERE condominio_id = $condominioId
       AND ativo = 1`
  );

  const result = await tenant.run(
    `INSERT INTO convite
       (condominio_id, codigo, criado_por, criado_em, expira_em, ativo)
     VALUES ($condominioId, $codigo, $criadoPor, $criadoEm, $expiraEm, 1)`,
    {
      $codigo: codigo,
      $criadoPor: tenant.usuarioId,
      $criadoEm: agora.toISOString(),
      $expiraEm: expira.toISOString(),
    }
  );

  return {
    id: result.lastInsertRowId,
    codigo,
    expira_em: expira.toISOString(),
  };
}
