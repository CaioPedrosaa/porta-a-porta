// Shapes the screens read. They are the view's vocabulary, not the database's:
// the database speaks Portuguese columns, these speak what a screen needs.

export type Product = {
  id: number;
  seller: string;
  /** Which store it belongs to: the showcase searches a store by its menu. */
  sellerId: number;
  name: string;
  price: number;
  image: string;
  /** The store menu shows it; the showcase and the cart do not. */
  description?: string | null;
};

// A store is a neighbour with something for sale right now. The count and the
// rating come with it because the showcase row shows both -- the view never
// asks the database a second question per store.
export type Store = {
  id: number;
  name: string;
  unit: string;
  /** A key for src/images/catalog.ts, or null when the store has no photo. */
  photo: string | null;
  items: number;
  rating: number | null;
  reviews: number;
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

// Who is reading and writing used to travel inside the conversation, because
// there was no session to ask. Now there is one, and it answers for the whole
// app -- so the field is gone (P1 item 4.2).
export type Chat = {
  id: number;
  pedidoId: number;
  name: string;
  preview: string;
  time: string;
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
  // Before the session exists.
  | 'login'
  | 'invite'
  | 'signup'
  | 'pending'
  // After it does.
  | 'home'
  | 'store'
  | 'checkout'
  | 'orders'
  | 'cart'
  | 'profile'
  | 'residents'
  | 'sellerProfile'
  | 'sellerDashboard'
  | 'sellerProductForm'
  | 'chat'
  | 'conversation'
  | 'review';
