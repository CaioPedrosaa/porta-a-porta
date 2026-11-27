import { useEffect, useState } from 'react';
import { Alert } from 'react-native';

import {
  initializeDatabase,
  seedDatabase,
  getProducts,
  createOrder,
  getDemoOrderIds,
  getDemoSellerId,
  getOrders,
  getOrdersBySeller,
  getSellerSalesSummary,
  getSellerSalesByPeriod,
  getSellerRecentSales,
  updateOrderStatus,
  getSellerMonthlySales,
  sendMessage as sendMessageToDatabase,
  getMessagesByOrderForParticipant,
  createProduct,
  getProductsBySeller,
  updateProduct,
  deactivateProduct,
  getSellerRating,
  createReview,
} from '../database/database';
import type { Chat, ChatMessage, Order, Product, Screen, SellerProduct } from './types';

// Everything the screens read and every call that touches the database. It used
// to sit inside App.tsx, which made the file half data layer and half markup;
// here App.tsx is only the view and this hook is the only place a screen name or
// a query changes.
export function useAppState() {

    
  useEffect(() => {
    async function loadProducts() {
      try {
        await initializeDatabase();
        await seedDatabase();

        const data = await getProducts();


  setProducts(
    data.map((p) => ({
      id: p.id,
      seller: p.nome_vendedor,
      name: p.titulo,
      price: p.preco,
      image: p.foto_url ?? '',
    }))
  );

  await loadOrders();
  await loadChats();

  } catch (error) {
    console.error('Erro ao carregar produtos do SQLite:', error);
  }
  }

  loadProducts();
  }, []);


  const [screen, setScreen] = useState<Screen>('orders');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [sellerOrders, setSellerOrders] = useState<any[]>([]);
  const [message, setMessage] = useState('');
  const [products, setProducts] = useState<Product[]>([]);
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

  const [selectedChat, setSelectedChat] = useState<any>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [chats, setChats] = useState<Chat[]>([]);
  const [sellerRating, setSellerRating] = useState({ media: 0, totalAvaliacoes: 0 });
  const [reviewOrder, setReviewOrder] = useState<Order | null>(null);
  const [reviewScore, setReviewScore] = useState(0);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSaving, setReviewSaving] = useState(false);

  const filtered = products.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase())
  );

  const activeSellerProducts = sellerProducts.filter(p => p.status === 'ATIVO');


  async function loadOrders() {
    try {
      const ids = await getDemoOrderIds();
      const pedidos = await getOrders(ids.compradorId);

      setOrders(pedidos);
    } catch (error) {
      console.error('Erro ao carregar pedidos:', error);
      Alert.alert('Erro', 'Não foi possível carregar os pedidos.');
    }
  }

  async function loadSellerOrders() {
    try {
      const vendedorId = await getDemoSellerId();
      const pedidos = await getOrdersBySeller(vendedorId);

      setSellerOrders(pedidos);
    } catch (error) {
      console.error('Erro ao carregar pedidos do vendedor:', error);
      Alert.alert('Erro', 'Não foi possível carregar os pedidos recebidos.');
    }
  }

  async function loadSellerProducts() {
    try {
      const vendedorId = await getDemoSellerId();
      const data = await getProductsBySeller(vendedorId);

      setSellerProducts(data);
      setSellerRating(await getSellerRating(vendedorId));
    } catch (error) {
      console.error('Erro ao carregar produtos do vendedor:', error);
      Alert.alert('Erro', 'Não foi possível carregar seus produtos.');
    }
  }

  async function saveSellerProduct() {
    try {
      const vendedorId = await getDemoSellerId();
      const ids = await getDemoOrderIds();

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
        await updateProduct({
          produtoId: editingProductId,
          vendedorId,
          titulo: productTitle,
          descricao: productDescription,
          preco,
          fotoUrl: productImage,
        });
      } else {
        await createProduct({
          vendedorId,
          condominioId: ids.condominioId,
          titulo: productTitle,
          descricao: productDescription,
          preco,
          fotoUrl: productImage,
        });
      }

      await loadSellerProducts();

  setProductTitle('');
  setProductDescription('');
  setProductPrice('');
  setProductImage('');
  setEditingProductId(null);

  setScreen('sellerProfile');

  Alert.alert('Sucesso', 'Produto salvo com sucesso.');
    } catch (error) {
      Alert.alert(
        'Erro',
        error instanceof Error ? error.message : 'Não foi possível salvar o produto.'
      );
    }
  }

  async function handleDeactivateSellerProduct(produtoId: number) {
    Alert.alert(
      'Desativar produto',
      'Tem certeza de que deseja desativar este produto?',
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Desativar',
          style: 'destructive',
          onPress: async () => {
            try {
              const vendedorId = await getDemoSellerId();

              await deactivateProduct(produtoId, vendedorId);
              await loadSellerProducts();

              Alert.alert('Sucesso', 'Produto desativado.');
            } catch (error) {
              Alert.alert(
                'Erro',
                error instanceof Error
                  ? error.message
                  : 'Não foi possível desativar o produto.'
              );
            }
          },
        },
      ]
    );
  }

  async function loadChats() {
    try {
      const ids = await getDemoOrderIds();
      const pedidos = await getOrders(ids.compradorId);

      const conversas = await Promise.all(
        pedidos.map(async (pedido) => {
          const mensagens = await getMessagesByOrderForParticipant(
            pedido.id,
            ids.compradorId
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
              ? new Date(ultimaMensagem.data_envio).toLocaleTimeString(
                  'pt-BR',
                  { hour: '2-digit', minute: '2-digit' }
                )
              : '',
            viewerId: ids.compradorId,
          };
        })
      );

      setChats(conversas);
    } catch (error) {
      console.error('Erro ao carregar conversas:', error);
      Alert.alert('Erro', 'Não foi possível carregar as conversas.');
    }
  }

  function openReview(order: Order) {
    setReviewOrder(order);
    setReviewScore(0);
    setReviewComment('');
    setScreen('review');
  }

  async function submitReview() {
    if (!reviewOrder || reviewScore === 0 || reviewSaving) return;

    setReviewSaving(true);

    try {
      const ids = await getDemoOrderIds();

      await createReview({
        pedidoId: reviewOrder.id,
        compradorId: ids.compradorId,
        vendedorId: reviewOrder.sellerId,
        nota: reviewScore,
        comentario: reviewComment,
      });

      await loadOrders();

      setReviewOrder(null);
      setScreen('orders');

      Alert.alert('Avaliação enviada', 'Obrigado por avaliar este pedido.');
    } catch (error) {
      // createReview já valida nota, dono do pedido, status e avaliação repetida;
      // a mensagem dele é a que o usuário precisa ler.
      Alert.alert(
        'Não foi possível avaliar',
        error instanceof Error
          ? error.message
          : 'Tente de novo em instantes.'
      );
    } finally {
      setReviewSaving(false);
    }
  }

  function openChats() {
    setScreen('chat');
    loadChats();
  }

  async function openSellerConversation(pedido: {
    id: number;
    nome_comprador: string;
  }) {
    try {
      const vendedorId = await getDemoSellerId();

      await loadConversation({
        id: pedido.id,
        pedidoId: pedido.id,
        name: pedido.nome_comprador,
        preview: '',
        time: '',
        viewerId: vendedorId,
      });
    } catch (error) {
      console.error('Erro ao abrir a conversa do pedido:', error);
      Alert.alert('Erro', 'Não foi possível abrir a conversa deste pedido.');
    }
  }

  async function loadConversation(chat: Chat) {
    try {
      const mensagens = await getMessagesByOrderForParticipant(
        chat.pedidoId,
        chat.viewerId
      );

      setCurrentUserId(chat.viewerId);
      setChatMessages(mensagens);
      setSelectedChat(chat);
      setScreen('conversation');
    } catch (error) {
      console.error('Erro ao carregar mensagens:', error);
      Alert.alert('Erro', 'Não foi possível carregar as mensagens.');
    }
  }

  async function loadSellerSummary() {
    
  try {
    const vendedorId = await getDemoSellerId();

  const anoAtual = new Date().getFullYear();
  const monthlyData = await getSellerMonthlySales(vendedorId, anoAtual);
  setMonthlySales(monthlyData);
    const now = new Date();

    const startOfDay = new Date(now);
    startOfDay.setUTCHours(3, 0, 0, 0);

    if (startOfDay.getTime() > now.getTime()) {
      startOfDay.setUTCDate(startOfDay.getUTCDate() - 1);
    }

    const endOfDay = new Date(
      startOfDay.getTime() + 24 * 60 * 60 * 1000
    );


      const year = now.getUTCFullYear();
      const month = now.getUTCMonth();

      const startOfMonth = new Date(
        Date.UTC(year, month, 1, 3, 0, 0, 0)
      );

      const endOfMonth = new Date(
        Date.UTC(year, month + 1, 1, 3, 0, 0, 0)
      );

      const summary = await getSellerSalesSummary(vendedorId);

      const daily = await getSellerSalesByPeriod(
        vendedorId,
        startOfDay.toISOString(),
        endOfDay.toISOString()
      );

      const monthly = await getSellerSalesByPeriod(
        vendedorId,
        startOfMonth.toISOString(),
        endOfMonth.toISOString()
      );

      setSalesSummary(summary);
  setDailyRevenue(daily.faturamentoTotal);
  setMonthlyRevenue(monthly.faturamentoTotal);

  const sales = await getSellerRecentSales(vendedorId, 5);
  setRecentSales(sales);
    } catch (error) {
      console.error('ERRO NO DASHBOARD:', error);
      Alert.alert(
        'Erro no dashboard',
        error instanceof Error ? error.message : String(error)
      );
    }
  }

  function add(p:Product){
    setCart(c=>[...c,p]);
    Alert.alert('Produto adicionado',`${p.name} foi adicionado ao carrinho.`);
   }

   
  async function checkout() {
    if (!cart.length) {
      Alert.alert('Carrinho vazio', 'Adicione um produto antes de finalizar.');
      return;
    }

    try {
      const ids = await getDemoOrderIds();

      const pedidoId = await createOrder({
        compradorId: ids.compradorId,
        condominioId: ids.condominioId,
        janelaHorario: 'A combinar',
        itens: cart.map((p) => ({
          produtoId: p.id,
          quantidade: 1,
          precoUnitario: p.price,
        })),
      });

      // Relê do banco em vez de montar o pedido na mão: assim a data e o vendedor
      // vêm da linha real, e a conversa nova entra na lista de mensagens.
      await loadOrders();
      await loadChats();

      setCart([]);
      setScreen('orders');

      Alert.alert(
        'Pedido realizado',
        `Pedido #${pedidoId} salvo com sucesso no banco de dados.`
      );
    } catch (error) {
      console.error('Erro ao salvar pedido:', error);
      Alert.alert(
        'Erro',
        'Não foi possível salvar o pedido. Confira o terminal.'
      );
    }
  }


    async function advance(id: number) {
    try {
      const order = sellerOrders.find((item) => item.id === id);

      if (!order) {
        throw new Error('Pedido não encontrado.');
      }

      let nextStatus: string;

      if (order.status_entrega === 'PENDENTE') {
        nextStatus = 'ACEITO';
      } else if (order.status_entrega === 'ACEITO') {
        nextStatus = 'EM_PREPARO';
      } else if (order.status_entrega === 'EM_PREPARO') {
        nextStatus = 'A_CAMINHO';
      } else if (order.status_entrega === 'A_CAMINHO') {
        nextStatus = 'FINALIZADO';
      } else {
        throw new Error('Este pedido não pode avançar de status.');
      }

      const vendedorId = await getDemoSellerId();

      await updateOrderStatus(id, vendedorId, nextStatus);
      await loadSellerOrders();
      await loadSellerSummary();
      await loadOrders();

      Alert.alert('Sucesso', 'Status atualizado com sucesso!');
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : 'Não foi possível atualizar o pedido.';

      Alert.alert('Erro', errorMessage);
    }
  }

  async function handleSendMessage() {
    if (!message.trim() || !selectedChat) return;

    try {
      const textoEnviado = message.trim();

      await sendMessageToDatabase({
        pedidoId: selectedChat.pedidoId,
        remetenteId: selectedChat.viewerId,
        texto: textoEnviado,
      });

      const mensagensAtualizadas = await getMessagesByOrderForParticipant(
        selectedChat.pedidoId,
        selectedChat.viewerId
      );

      setChatMessages(mensagensAtualizadas);
      setMessage('');
      await loadChats();
    } catch (error) {
      console.error('Erro ao enviar mensagem:', error);
      Alert.alert('Erro', 'Não foi possível enviar a mensagem.');
    }
  }



  return {
    screen, setScreen, search, setSearch, cart, orders, sellerOrders,
    message, setMessage, products, activeSellerProducts, filtered,
    productTitle, setProductTitle, productDescription, setProductDescription,
    productPrice, setProductPrice, productImage, setProductImage,
    editingProductId, setEditingProductId,
    recentSales, salesSummary, dailyRevenue, monthlyRevenue, monthlySales,
    selectedChat, chatMessages, currentUserId, chats, sellerRating,
    reviewOrder, reviewScore, setReviewScore, reviewComment, setReviewComment,
    reviewSaving,
    loadSellerOrders, loadSellerProducts, saveSellerProduct,
    handleDeactivateSellerProduct, openReview, submitReview, openChats,
    openSellerConversation, loadConversation, loadSellerSummary,
    add, checkout, advance, handleSendMessage,
  };
}
