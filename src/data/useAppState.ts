import { useEffect, useState } from 'react';
import { Alert } from 'react-native';

import {
  createInvite,
  createOrder,
  createProduct,
  createReview,
  deactivateProduct,
  getActiveInvite,
  getMessagesByOrderForParticipant,
  getOrderDetailsForBuyer,
  getOrders,
  getOrdersBySeller,
  getProducts,
  getProductsBySeller,
  getResidents,
  getSellerMonthlySales,
  getSellerRating,
  getSellerRecentSales,
  getSellerSalesByPeriod,
  getSellerSalesSummary,
  getStores,
  sendMessage as sendMessageToDatabase,
  setResidentStatus,
  updateOrderStatus,
  updateProduct,
  type ActiveInvite,
  type Resident,
} from '../database/database';
import { generateInviteCode } from '../database/password';
import {
  checkInvite,
  clearSession,
  loadSession,
  refreshAccount,
  signIn,
  signUp,
  type Account,
  type Session,
} from '../database/session';
import { initializeDatabase, seedDatabase } from '../database/setup';
// `./routes` and not the `../navigation` barrel: the barrel also exports the
// navigator, which would pull the whole tree and every screen into the data
// layer's own graph for one function. Nothing breaks today only because every
// screen's `AppState` import is type-only and is erased; the day one of them
// needs a value from here, that would be a real cycle. The leaf module is the
// data layer's door (see `src/navigation/index.ts`).
import { navigateToScreen } from '../navigation/routes';
// Mesmo motivo do import acima: o módulo-folha, não a barrica. `formatBRL` é
// função pura e mora com o `Price` porque a moeda e o algarismo tabular
// viajam juntos (comentário em `lib/format.ts`); aqui ela escreve o total
// dentro do alerta de confirmação.
import { formatBRL } from '../components/Price';

import type {
  Chat,
  ChatMessage,
  Order,
  Product,
  SellerProduct,
  Store,
} from './types';

// Search text, with the accents taken off: the combining marks live in the
// 0300-036F block once the string is decomposed. Written with the range and
// not \p{Diacritic} because the property escape is not safe on every Hermes
// build the app can land on.
function fold(text: string): string {
  return text
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

// One shape for a row the cart can take, from either query: the showcase's
// products and a store's menu have the same columns under different names.
function asProduct(
  row: {
    id: number;
    titulo: string;
    descricao: string | null;
    preco: number;
    foto_url: string | null;
  },
  seller: string,
  sellerId: number
): Product {
  return {
    id: row.id,
    seller,
    sellerId,
    name: row.titulo,
    price: row.preco,
    image: row.foto_url ?? '',
    description: row.descricao,
  };
}

// Everything the screens read and every call that touches the database. The
// session is the spine: it decides who is logged in, which building the data
// comes from, and which screens exist at all. Before P1 this file asked the
// database for a user by literal e-mail, fourteen times.
export function useAppState() {
  const [booting, setBooting] = useState(true);
  const [account, setAccount] = useState<Account | null>(null);

  // Which screen is on top is not state here any more: the navigator owns it,
  // and a copy kept beside it would go stale the moment somebody swiped back.
  // The handlers below call `navigateToScreen` by its own name, so nothing
  // here looks like a state setter that it is not.

  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [sellerOrders, setSellerOrders] = useState<
    Awaited<ReturnType<typeof getOrdersBySeller>>
  >([]);
  const [message, setMessage] = useState('');
  const [products, setProducts] = useState<Product[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [selectedStore, setSelectedStore] = useState<Store | null>(null);
  const [storeMenu, setStoreMenu] = useState<Product[]>([]);
  const [storeLoading, setStoreLoading] = useState(false);
  const [sellerProducts, setSellerProducts] = useState<SellerProduct[]>([]);
  const [productTitle, setProductTitle] = useState('');
  const [productDescription, setProductDescription] = useState('');
  const [productPrice, setProductPrice] = useState('');
  const [productImage, setProductImage] = useState('');
  const [editingProductId, setEditingProductId] = useState<number | null>(null);

  const [recentSales, setRecentSales] = useState<
    Awaited<ReturnType<typeof getSellerRecentSales>>
  >([]);

  const [salesSummary, setSalesSummary] = useState({
    totalPedidos: 0,
    faturamentoTotal: 0,
  });

  const [dailyRevenue, setDailyRevenue] = useState(0);
  const [monthlyRevenue, setMonthlyRevenue] = useState(0);

  const [monthlySales, setMonthlySales] = useState<
    { mes: number; faturamento: number }[]
  >([]);

  const [selectedChat, setSelectedChat] = useState<Chat | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chats, setChats] = useState<Chat[]>([]);
  const [sellerRating, setSellerRating] = useState({ media: 0, totalAvaliacoes: 0 });
  // O pedido aberto no sheet, com os itens já lidos. Um só de cada vez: é um
  // sheet, não uma pilha.
  const [orderDetail, setOrderDetail] = useState<{
    order: Order;
    items: Awaited<ReturnType<typeof getOrderDetailsForBuyer>>;
  } | null>(null);

  const [orderDetailLoading, setOrderDetailLoading] = useState(false);

  const [reviewOrder, setReviewOrder] = useState<Order | null>(null);
  const [reviewScore, setReviewScore] = useState(0);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSaving, setReviewSaving] = useState(false);

  // Entrada: login, convite e cadastro.
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const [inviteCode, setInviteCode] = useState('');
  const [inviteBlock, setInviteBlock] = useState('');
  const [inviteApartment, setInviteApartment] = useState('');
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [invitedCondominium, setInvitedCondominium] = useState('');

  const [signupName, setSignupName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupError, setSignupError] = useState<string | null>(null);

  // Painel do síndico.
  const [pendingResidents, setPendingResidents] = useState<Resident[]>([]);
  const [confirmedResidents, setConfirmedResidents] = useState<Resident[]>([]);
  const [invite, setInvite] = useState<ActiveInvite | null>(null);

  // The showcase searches stores, but a neighbour types the name of a dish,
  // not of a store: a store matches by its own name or by any item on its
  // menu, which `products` already carries. Accents are folded on both sides
  // -- somebody typing "cafe" on a phone keyboard means "Café coado", and a
  // plain includes() answers that nothing was found.
  const term = fold(search);

  const filteredStores = term
    ? stores.filter(
        (store) =>
          fold(store.name).includes(term) ||
          products.some(
            (product) =>
              product.sellerId === store.id &&
              fold(product.name).includes(term)
          )
      )
    : stores;

  const activeSellerProducts = sellerProducts.filter((p) => p.status === 'ATIVO');

  const isSindico = account?.tipo === 'SINDICO';
  const currentUserId = account?.session.usuarioId ?? null;

  // Guard for the handlers: a screen that needs the session cannot be reached
  // without one, and if it ever is, it says so instead of querying with a
  // made-up id.
  function current(): Session {
    if (!account) throw new Error('Sua sessão terminou. Entre de novo.');

    return account.session;
  }

  const report = (titulo: string, error: unknown, fallback: string) =>
    Alert.alert(
      titulo,
      error instanceof Error ? error.message : fallback
    );

  // The showcase is the store list; the products come along because the search
  // matches a store by what is on its menu and "peça de novo" looks an old
  // order's item up by name.
  async function loadShowcase(session: Session) {
    const [data, lojas] = await Promise.all([
      getProducts(session),
      getStores(session),
    ]);

    setProducts(data.map((p) => asProduct(p, p.nome_vendedor, p.vendedor_id)));

    setStores(
      lojas.map((loja) => ({
        id: loja.vendedor_id,
        name: `Loja de ${loja.nome_vendedor}`,
        unit: loja.bloco_unidade,
        photo: loja.foto_url,
        items: loja.total_itens,
        rating: loja.media,
        reviews: loja.total_avaliacoes,
      }))
    );
  }

  // Opening a store asks for the buyer's cut of its products: a menu with an
  // inactive item on it would let a neighbour order something that is off.
  async function openStore(store: Store) {
    setSelectedStore(store);
    setStoreMenu([]);
    setStoreLoading(true);
    navigateToScreen('store', { lojaId: store.id });

    try {
      const itens = await getProductsBySeller(current(), store.id, {
        activeOnly: true,
      });

      setStoreMenu(itens.map((item) => asProduct(item, store.name, store.id)));
    } catch (error) {
      report('Erro', error, 'Não foi possível abrir a loja.');
      navigateToScreen('home');
    } finally {
      setStoreLoading(false);
    }
  }

  function closeStore() {
    navigateToScreen('home');
  }

  async function loadOrders(session: Session = current()) {
    try {
      setOrders(await getOrders(session));
    } catch (error) {
      report('Erro', error, 'Não foi possível carregar os pedidos.');
    }
  }

  async function loadChats(session: Session = current()) {
    try {
      const pedidos = await getOrders(session);

      const conversas = await Promise.all(
        pedidos.map(async (pedido) => {
          const mensagens = await getMessagesByOrderForParticipant(
            session,
            pedido.id
          );

          const ultimaMensagem = mensagens[mensagens.length - 1];

          return {
            id: pedido.id,
            pedidoId: pedido.id,
            name: pedido.seller,
            preview: ultimaMensagem
              ? ultimaMensagem.texto_mensagem
              : pedido.product,
            time: ultimaMensagem
              ? new Date(ultimaMensagem.data_envio).toLocaleTimeString('pt-BR', {
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : '',
          };
        })
      );

      setChats(conversas);
    } catch (error) {
      report('Erro', error, 'Não foi possível carregar as conversas.');
    }
  }

  // Everything a confirmed resident sees on arrival. Someone still waiting for
  // the manager loads nothing: they have no building to read yet.
  //
  // Nothing here navigates. Which tree exists -- the authentication stack, the
  // waiting screen or the tabs -- is read off the account, so setting it is
  // what moves the person; a `navigate` on top of that would race the mount.
  async function enter(conta: Account) {
    setAccount(conta);

    if (conta.status !== 'CONFIRMADO') return;

    try {
      await loadShowcase(conta.session);
      await loadOrders(conta.session);
      await loadChats(conta.session);
    } catch (error) {
      report('Erro', error, 'Não foi possível carregar o condomínio.');
    }
  }

  useEffect(() => {
    async function boot() {
      try {
        await initializeDatabase();
        await seedDatabase();

        const conta = await loadSession();

        // No account means the authentication stack, which is what the tree
        // renders while `account` is null: there is nothing to navigate to.
        if (conta) {
          await enter(conta);
        }
      } catch (error) {
        console.error('Erro ao iniciar o banco:', error);
        Alert.alert('Erro', 'Não foi possível abrir o aplicativo.');
      } finally {
        setBooting(false);
      }
    }

    boot();
  }, []);

  // ── Entrada ───────────────────────────────────────────────────────────────

  async function submitLogin() {
    if (authBusy) return;

    setAuthBusy(true);
    setLoginError(null);

    try {
      const conta = await signIn(loginEmail, loginPassword);

      setLoginPassword('');
      await enter(conta);
    } catch (error) {
      setLoginError(
        error instanceof Error ? error.message : 'Não foi possível entrar.'
      );
    } finally {
      setAuthBusy(false);
    }
  }

  function openInvite() {
    setInviteCode('');
    setInviteBlock('');
    setInviteApartment('');
    setInviteError(null);
    navigateToScreen('invite');
  }

  // The code is checked before the form opens, so a wrong code is answered on
  // the screen that asked for it instead of after the resident types
  // everything else.
  async function submitInvite() {
    if (authBusy) return;

    setAuthBusy(true);
    setInviteError(null);

    try {
      if (!inviteBlock.trim() || !inviteApartment.trim()) {
        throw new Error('Informe o bloco e o apartamento onde você mora.');
      }

      const convite = await checkInvite(inviteCode);

      setInvitedCondominium(convite.nomeCondominio);
      setSignupName('');
      setSignupEmail('');
      setSignupPassword('');
      setSignupError(null);
      navigateToScreen('signup');
    } catch (error) {
      setInviteError(
        error instanceof Error ? error.message : 'Não foi possível validar o código.'
      );
    } finally {
      setAuthBusy(false);
    }
  }

  async function submitSignup() {
    if (authBusy) return;

    setAuthBusy(true);
    setSignupError(null);

    try {
      const conta = await signUp({
        codigo: inviteCode,
        nome: signupName,
        email: signupEmail,
        senha: signupPassword,
        bloco: inviteBlock,
        apartamento: inviteApartment,
      });

      setSignupPassword('');
      await enter(conta);
    } catch (error) {
      setSignupError(
        error instanceof Error ? error.message : 'Não foi possível criar a conta.'
      );
    } finally {
      setAuthBusy(false);
    }
  }

  // The waiting screen's only action: ask the row again. The manager may have
  // confirmed it a minute ago.
  async function checkConfirmation() {
    if (!account || authBusy) return;

    setAuthBusy(true);

    try {
      const atualizada = await refreshAccount(account.session);

      if (!atualizada) {
        await signOut();
        return;
      }

      if (atualizada.status === 'CONFIRMADO') {
        await enter(atualizada);
        return;
      }

      setAccount(atualizada);

      Alert.alert(
        'Ainda aguardando',
        atualizada.status === 'RECUSADO'
          ? 'O síndico não confirmou este cadastro. Procure a administração do prédio.'
          : 'O síndico ainda não confirmou sua unidade.'
      );
    } catch (error) {
      report('Erro', error, 'Não foi possível verificar seu cadastro.');
    } finally {
      setAuthBusy(false);
    }
  }

  async function signOut() {
    try {
      await clearSession();
    } catch (error) {
      console.error('Erro ao sair da conta:', error);
    }

    setAccount(null);
    setProducts([]);
    setOrders([]);
    setSellerOrders([]);
    setSellerProducts([]);
    setChats([]);
    setChatMessages([]);
    setSelectedChat(null);
    setCart([]);
    setPendingResidents([]);
    setConfirmedResidents([]);
    setInvite(null);
    setLoginEmail('');
    setLoginPassword('');
    setLoginError(null);
    // Clearing the account is what brings the login screen back, and it also
    // unmounts the tabs, so no stack keeps the last resident's screens.
  }

  function confirmSignOut() {
    Alert.alert('Sair da conta', 'Você vai precisar entrar de novo.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Sair', style: 'destructive', onPress: () => void signOut() },
    ]);
  }

  // ── Síndico ───────────────────────────────────────────────────────────────

  async function loadResidents() {
    try {
      const session = current();

      setPendingResidents(await getResidents(session, 'PENDENTE'));
      setConfirmedResidents(await getResidents(session, 'CONFIRMADO'));
      setInvite(await getActiveInvite(session));
    } catch (error) {
      report('Erro', error, 'Não foi possível carregar os moradores.');
    }
  }

  function openResidents() {
    navigateToScreen('residents');
    void loadResidents();
  }

  async function decideResident(
    morador: Resident,
    status: 'CONFIRMADO' | 'RECUSADO'
  ) {
    try {
      await setResidentStatus(current(), morador.id, status);
      await loadResidents();

      Alert.alert(
        status === 'CONFIRMADO' ? 'Morador confirmado' : 'Cadastro recusado',
        status === 'CONFIRMADO'
          ? `${morador.nome} já pode usar o app.`
          : `${morador.nome} não terá acesso ao condomínio.`
      );
    } catch (error) {
      report('Erro', error, 'Não foi possível atualizar o morador.');
    }
  }

  async function renewInvite() {
    try {
      const novo = await createInvite(current(), await generateInviteCode());

      setInvite(novo);

      Alert.alert(
        'Código novo',
        `O código agora é ${novo.codigo}. O anterior parou de valer.`
      );
    } catch (error) {
      report('Erro', error, 'Não foi possível gerar um código.');
    }
  }

  // ── Vendedor ──────────────────────────────────────────────────────────────

  async function loadSellerOrders() {
    try {
      setSellerOrders(await getOrdersBySeller(current()));
    } catch (error) {
      report('Erro', error, 'Não foi possível carregar os pedidos recebidos.');
    }
  }

  async function loadSellerProducts() {
    try {
      const session = current();

      setSellerProducts(await getProductsBySeller(session, session.usuarioId));
      setSellerRating(await getSellerRating(session, session.usuarioId));
    } catch (error) {
      report('Erro', error, 'Não foi possível carregar seus produtos.');
    }
  }

  async function saveSellerProduct() {
    try {
      const session = current();

      if (!productTitle.trim()) {
        Alert.alert('Atenção', 'Informe o nome do produto.');
        return;
      }

      const preco = Number(productPrice.replace(',', '.'));

      if (!productPrice.trim() || !Number.isFinite(preco) || preco < 0) {
        Alert.alert('Atenção', 'Informe um preço válido.');
        return;
      }

      if (editingProductId !== null) {
        await updateProduct(session, {
          produtoId: editingProductId,
          titulo: productTitle,
          descricao: productDescription,
          preco,
          fotoUrl: productImage,
        });
      } else {
        await createProduct(session, {
          titulo: productTitle,
          descricao: productDescription,
          preco,
          fotoUrl: productImage,
        });
      }

      await loadSellerProducts();
      await loadShowcase(session);

      setProductTitle('');
      setProductDescription('');
      setProductPrice('');
      setProductImage('');
      setEditingProductId(null);

      navigateToScreen('sellerProfile');

      Alert.alert('Sucesso', 'Produto salvo com sucesso.');
    } catch (error) {
      report('Erro', error, 'Não foi possível salvar o produto.');
    }
  }

  async function handleDeactivateSellerProduct(produtoId: number) {
    Alert.alert(
      'Desativar produto',
      'Tem certeza de que deseja desativar este produto?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Desativar',
          style: 'destructive',
          onPress: async () => {
            try {
              const session = current();

              await deactivateProduct(session, produtoId);
              await loadSellerProducts();
              await loadShowcase(session);

              Alert.alert('Sucesso', 'Produto desativado.');
            } catch (error) {
              report('Erro', error, 'Não foi possível desativar o produto.');
            }
          },
        },
      ]
    );
  }

  async function loadSellerSummary() {
    try {
      const session = current();
      const now = new Date();

      setMonthlySales(await getSellerMonthlySales(session, now.getFullYear()));

      const startOfDay = new Date(now);
      startOfDay.setUTCHours(3, 0, 0, 0);

      if (startOfDay.getTime() > now.getTime()) {
        startOfDay.setUTCDate(startOfDay.getUTCDate() - 1);
      }

      const endOfDay = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000);

      const startOfMonth = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 3, 0, 0, 0)
      );

      const endOfMonth = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1, 3, 0, 0, 0)
      );

      const summary = await getSellerSalesSummary(session);

      const daily = await getSellerSalesByPeriod(
        session,
        startOfDay.toISOString(),
        endOfDay.toISOString()
      );

      const monthly = await getSellerSalesByPeriod(
        session,
        startOfMonth.toISOString(),
        endOfMonth.toISOString()
      );

      setSalesSummary(summary);
      setDailyRevenue(daily.faturamentoTotal);
      setMonthlyRevenue(monthly.faturamentoTotal);
      setRecentSales(await getSellerRecentSales(session, 5));
    } catch (error) {
      report('Erro no dashboard', error, 'Não foi possível carregar o dashboard.');
    }
  }

  async function advance(id: number) {
    try {
      const order = sellerOrders.find((item) => item.id === id);

      if (!order) {
        throw new Error('Pedido não encontrado.');
      }

      const proximo: Record<string, string> = {
        PENDENTE: 'ACEITO',
        ACEITO: 'EM_PREPARO',
        EM_PREPARO: 'A_CAMINHO',
        A_CAMINHO: 'FINALIZADO',
      };

      const nextStatus = proximo[order.status_entrega];

      if (!nextStatus) {
        throw new Error('Este pedido não pode avançar de status.');
      }

      const session = current();

      await updateOrderStatus(session, id, nextStatus);
      await loadSellerOrders();
      await loadSellerSummary();
      await loadOrders(session);

      Alert.alert('Sucesso', 'Status atualizado com sucesso!');
    } catch (error) {
      report('Erro', error, 'Não foi possível atualizar o pedido.');
    }
  }

  // ── Comprador ─────────────────────────────────────────────────────────────

  function add(p: Product) {
    setCart((c) => [...c, p]);
    Alert.alert('Produto adicionado', `${p.name} foi adicionado ao carrinho.`);
  }

  async function checkout() {
    if (!cart.length) {
      Alert.alert('Carrinho vazio', 'Adicione um produto antes de finalizar.');
      return;
    }

    try {
      const session = current();

      const pedidoId = await createOrder(session, {
        janelaHorario: 'A combinar',
        itens: cart.map((p) => ({
          produtoId: p.id,
          quantidade: 1,
          precoUnitario: p.price,
        })),
      });

      // Relê do banco em vez de montar o pedido na mão: assim a data e o
      // vendedor vêm da linha real, e a conversa nova entra na lista.
      await loadOrders(session);
      await loadChats(session);

      setCart([]);

      // A pilha da Vitrine volta para a raiz antes de a pessoa sair dela: a
      // tela de revisão fica embaixo, e sem este passo tocar a aba Vitrine
      // depois do pedido cairia de volta nela, agora com o carrinho vazio.
      navigateToScreen('home');
      navigateToScreen('orders');

      Alert.alert('Pedido realizado', `Pedido #${pedidoId} salvo no banco.`);
    } catch (error) {
      report('Erro', error, 'Não foi possível salvar o pedido.');
    }
  }

  // O pedido chega para um vizinho e o app não tem como desfazê-lo: o alerta é
  // a última parada, com o que vai ser pedido escrito nele. Carrinho vazio cai
  // direto no `checkout`, que é quem já sabe dizer isso.
  function confirmCheckout() {
    if (!cart.length) {
      void checkout();
      return;
    }

    const total = cart.reduce((soma, produto) => soma + produto.price, 0);

    Alert.alert(
      'Confirmar pedido?',
      `${cart.length} ${cart.length === 1 ? 'item' : 'itens'}, ${formatBRL(total)}. ` +
        'O vizinho recebe o pedido e a entrega é combinada pelo chat.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Confirmar', onPress: () => void checkout() },
      ]
    );
  }

  // Os itens chegam antes de o sheet abrir, e não depois: um sheet que abre
  // vazio e se fecha sozinho quando a consulta recusa é pior do que um que não
  // abriu. `getOrderDetailsForBuyer` é quem confere que o pedido é de quem
  // está pedindo -- pedido de outro morador não passa daqui.
  async function openOrderDetail(order: Order) {
    if (orderDetailLoading) return;

    setOrderDetailLoading(true);

    try {
      const items = await getOrderDetailsForBuyer(current(), order.id);

      setOrderDetail({ order, items });
    } catch (error) {
      setOrderDetail(null);
      report('Não foi possível abrir o pedido', error, 'Tente de novo em instantes.');
    } finally {
      setOrderDetailLoading(false);
    }
  }

  function closeOrderDetail() {
    setOrderDetail(null);
  }

  function openReview(order: Order) {
    setReviewOrder(order);
    setReviewScore(0);
    setReviewComment('');
    navigateToScreen('review', { pedidoId: order.id });
  }

  async function submitReview() {
    if (!reviewOrder || reviewScore === 0 || reviewSaving) return;

    setReviewSaving(true);

    try {
      const session = current();

      await createReview(session, {
        pedidoId: reviewOrder.id,
        vendedorId: reviewOrder.sellerId,
        nota: reviewScore,
        comentario: reviewComment,
      });

      await loadOrders(session);
      // The store's rating lives on the showcase row: without reading it
      // again, the review that just landed would only show up on next boot.
      await loadShowcase(session);

      setReviewOrder(null);
      navigateToScreen('orders');

      Alert.alert('Avaliação enviada', 'Obrigado por avaliar este pedido.');
    } catch (error) {
      // createReview já valida nota, dono do pedido, status e avaliação
      // repetida; a mensagem dele é a que o usuário precisa ler.
      report('Não foi possível avaliar', error, 'Tente de novo em instantes.');
    } finally {
      setReviewSaving(false);
    }
  }

  // ── Conversas ─────────────────────────────────────────────────────────────

  async function openSellerConversation(pedido: {
    id: number;
    nome_comprador: string;
  }) {
    await loadConversation({
      id: pedido.id,
      pedidoId: pedido.id,
      name: pedido.nome_comprador,
      preview: '',
      time: '',
    });
  }

  async function loadConversation(chat: Chat) {
    try {
      const mensagens = await getMessagesByOrderForParticipant(
        current(),
        chat.pedidoId
      );

      setChatMessages(mensagens);
      setSelectedChat(chat);
      navigateToScreen('conversation', { pedidoId: chat.pedidoId });
    } catch (error) {
      report('Erro', error, 'Não foi possível carregar as mensagens.');
    }
  }

  async function handleSendMessage() {
    if (!message.trim() || !selectedChat) return;

    try {
      const session = current();

      await sendMessageToDatabase(session, {
        pedidoId: selectedChat.pedidoId,
        texto: message.trim(),
      });

      setChatMessages(
        await getMessagesByOrderForParticipant(session, selectedChat.pedidoId)
      );
      setMessage('');
      await loadChats(session);
    } catch (error) {
      report('Erro', error, 'Não foi possível enviar a mensagem.');
    }
  }

  return {
    booting, account, isSindico, currentUserId,
    search, setSearch, cart, orders, sellerOrders,
    message, setMessage, products, activeSellerProducts,
    stores, filteredStores, selectedStore, storeMenu, storeLoading,
    openStore, closeStore,
    productTitle, setProductTitle, productDescription, setProductDescription,
    productPrice, setProductPrice, productImage, setProductImage,
    editingProductId, setEditingProductId,
    recentSales, salesSummary, dailyRevenue, monthlyRevenue, monthlySales,
    selectedChat, chatMessages, chats, sellerRating,
    orderDetail, orderDetailLoading, openOrderDetail, closeOrderDetail,
    reviewOrder, reviewScore, setReviewScore, reviewComment, setReviewComment,
    reviewSaving,
    loginEmail, setLoginEmail, loginPassword, setLoginPassword, loginError,
    authBusy, submitLogin, openInvite,
    inviteCode, setInviteCode, inviteBlock, setInviteBlock,
    inviteApartment, setInviteApartment, inviteError, submitInvite,
    invitedCondominium,
    signupName, setSignupName, signupEmail, setSignupEmail,
    signupPassword, setSignupPassword, signupError, submitSignup,
    checkConfirmation, confirmSignOut,
    pendingResidents, confirmedResidents, invite, openResidents,
    decideResident, renewInvite,
    loadSellerOrders, loadSellerProducts, saveSellerProduct,
    handleDeactivateSellerProduct, openReview, submitReview, loadChats,
    openSellerConversation, loadConversation, loadSellerSummary,
    add, checkout, confirmCheckout, advance, handleSendMessage,
  };
}

export type AppState = ReturnType<typeof useAppState>;
