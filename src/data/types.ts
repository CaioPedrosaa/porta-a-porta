// Shapes the screens read. They are the view's vocabulary, not the database's:
// the database speaks Portuguese columns, these speak what a screen needs.

export type Product = {
  id: number;
  seller: string;
  name: string;
  price: number;
  image: string;
};

export type SellerProduct = {
  id: number;
  titulo: string;
  descricao: string | null;
  preco: number;
  foto_url: string | null;
  status: string;
  condominio_id: number;
};

export type Order = {
  id: number;
  seller: string;
  sellerId: number;
  product: string;
  price: number;
  image: string;
  status: string;
  orderedAt: string;
};

export type Chat = {
  id: number;
  pedidoId: number;
  name: string;
  preview: string;
  time: string;
  // Quem está lendo e escrevendo nesta conversa: comprador num caso, vendedor no
  // outro. Vem por conversa, nunca de um modo global.
  viewerId: number;
};

export type ChatMessage = {
  id: number;
  pedido_id: number;
  remetente_id: number;
  nome_remetente: string;
  texto_mensagem: string;
  data_envio: string;
};

export type Screen =
  | 'home'
  | 'orders'
  | 'cart'
  | 'profile'
  | 'sellerProfile'
  | 'sellerDashboard'
  | 'sellerProductForm'
  | 'chat'
  | 'conversation'
  | 'review';
