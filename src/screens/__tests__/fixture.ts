import type { AppState } from '../../data/useAppState';

// A complete AppState, on purpose: when useAppState grows or loses a key, this
// file stops compiling, so the screen tests cannot drift from the real shape.
// Defaults are the "nothing loaded yet" state: functions are jest.fn(), lists
// are empty, text is '', and there is no account. Which screen is on top is
// not in here any more: it belongs to the navigator.
export function makeAppState(overrides: Partial<AppState> = {}): AppState {
  const base: AppState = {
    booting: false,
    account: null,
    isSindico: false,
    currentUserId: null,

    search: '',
    setSearch: jest.fn(),
    cart: [],
    orders: [],
    sellerOrders: [],
    message: '',
    setMessage: jest.fn(),
    products: [],
    activeSellerProducts: [],

    stores: [],
    filteredStores: [],
    selectedStore: null,
    storeMenu: [],
    storeLoading: false,
    openStore: jest.fn(),
    closeStore: jest.fn(),

    productTitle: '',
    setProductTitle: jest.fn(),
    productDescription: '',
    setProductDescription: jest.fn(),
    productPrice: '',
    setProductPrice: jest.fn(),
    productImage: '',
    setProductImage: jest.fn(),
    editingProductId: null,
    setEditingProductId: jest.fn(),

    recentSales: [],
    salesSummary: { totalPedidos: 0, faturamentoTotal: 0 },
    dailyRevenue: 0,
    monthlyRevenue: 0,
    monthlySales: [],

    selectedChat: null,
    chatMessages: [],
    chats: [],
    sellerRating: { media: 0, totalAvaliacoes: 0 },

    reviewOrder: null,
    reviewScore: 0,
    setReviewScore: jest.fn(),
    reviewComment: '',
    setReviewComment: jest.fn(),
    reviewSaving: false,

    loginEmail: '',
    setLoginEmail: jest.fn(),
    loginPassword: '',
    setLoginPassword: jest.fn(),
    loginError: null,
    authBusy: false,
    submitLogin: jest.fn(),
    openInvite: jest.fn(),

    inviteCode: '',
    setInviteCode: jest.fn(),
    inviteBlock: '',
    setInviteBlock: jest.fn(),
    inviteApartment: '',
    setInviteApartment: jest.fn(),
    inviteError: null,
    submitInvite: jest.fn(),
    invitedCondominium: '',

    signupName: '',
    setSignupName: jest.fn(),
    signupEmail: '',
    setSignupEmail: jest.fn(),
    signupPassword: '',
    setSignupPassword: jest.fn(),
    signupError: null,
    submitSignup: jest.fn(),

    checkConfirmation: jest.fn(),
    confirmSignOut: jest.fn(),

    pendingResidents: [],
    confirmedResidents: [],
    invite: null,
    openResidents: jest.fn(),
    decideResident: jest.fn(),
    renewInvite: jest.fn(),

    loadSellerOrders: jest.fn(),
    loadSellerProducts: jest.fn(),
    saveSellerProduct: jest.fn(),
    handleDeactivateSellerProduct: jest.fn(),
    openReview: jest.fn(),
    submitReview: jest.fn(),
    loadChats: jest.fn(),
    openSellerConversation: jest.fn(),
    loadConversation: jest.fn(),
    loadSellerSummary: jest.fn(),
    add: jest.fn(),
    checkout: jest.fn(),
    orderDetail: null,
    orderDetailLoading: false,
    openOrderDetail: jest.fn(),
    closeOrderDetail: jest.fn(),
    confirmCheckout: jest.fn(),
    advance: jest.fn(),
    handleSendMessage: jest.fn(),
  };

  return { ...base, ...overrides };
}
