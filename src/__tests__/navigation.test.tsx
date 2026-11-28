import React from 'react';
import { act, create } from 'react-test-renderer';

// expo-asset is not installed, and this test is not about the icon font: the
// Ionicons comes in as a tree node carrying the same props.
jest.mock('@expo/vector-icons', () => ({
  Ionicons: (props: Record<string, unknown>) =>
    require('react').createElement('Ionicons', props),
}));

jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({
  __esModule: true,
  default: jest.fn(() => 'light'),
}));

jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default
);

import useColorScheme from 'react-native/Libraries/Utilities/useColorScheme';
import { CommonActions, NavigationContainer } from '@react-navigation/native';

import { AppBar, ListRow, TabBar, Text } from '../components';
import type { Chat, Order, Store } from '../data/types';
import type { AppState } from '../data/useAppState';
import type { Account } from '../database/session';
import {
  RootNavigator,
  navigateToScreen,
  navigationRef,
  type RoutableScreen,
  type TabKey,
} from '../navigation';
import {
  ChatScreen,
  ConversationScreen,
  HomeScreen,
  LoginScreen,
  OrdersScreen,
  ProfileScreen,
  ResidentsScreen,
  ReviewScreen,
  SellerDashboardScreen,
  SellerProductFormScreen,
  SellerProfileScreen,
  StoreScreen,
  WaitingScreen,
} from '../screens';
import { makeAppState } from '../screens/__tests__/fixture';
import { colors } from '../theme/colors';

function account(status: Account['status']): Account {
  return {
    session: { usuarioId: 1, condominioId: 1 },
    nome: 'Morador Teste',
    email: 'morador@example.com',
    blocoUnidade: 'Bloco A, apto 101',
    tipo: 'COMPRADOR',
    status,
    nomeCondominio: 'Condominio Teste',
  };
}

const loja: Store = { id: 2, name: 'Loja de Marta', unit: 'B 302', photo: null, items: 3, rating: 4.5, reviews: 8 };

const pedido: Order = {
  id: 9,
  seller: 'Marta Souza',
  sellerId: 2,
  product: 'Bolo de cenoura',
  price: 29.5,
  image: '',
  status: 'FINALIZADO',
  orderedAt: '2026-11-01T18:00:00.000Z',
};

// The chat's own id is deliberately not the `pedido`'s: every producer of a
// `Chat` happens to copy `pedidoId` into `id`, so a revalidation written
// against the wrong field would pass unnoticed. `pedidoId` is the field the
// messages and the message form go to, so it is the field the route is asked
// for -- and with two different numbers here, reading `id` instead fails.
const conversa: Chat = { id: 41, pedidoId: 9, name: 'Marta Souza', preview: 'Já saiu', time: '14:05' };

// A complete state for a confirmed resident: the store, the pedido and the
// conversation all have to exist for the stacked screens that depend on them
// to render.
function resident(overrides: Partial<AppState> = {}): AppState {
  return makeAppState({
    account: account('CONFIRMADO'),
    selectedStore: loja,
    reviewOrder: pedido,
    selectedChat: conversa,
    ...overrides,
  });
}

let tree: ReturnType<typeof create> | null = null;

afterEach(() => {
  act(() => {
    tree?.unmount();
  });

  tree = null;
});

function mount(app: AppState): ReturnType<typeof create> {
  act(() => {
    tree = create(
      <RootNavigator app={app} onOpenCart={jest.fn()} onPickItem={jest.fn()} />
    );
  });

  return tree!;
}

// The three routes that take a param get the fixture's own ids, so a case
// list below can keep naming just the screen. A test that wants a param the
// state does not match calls `navigateToScreen` itself.
function go(screen: RoutableScreen): void {
  act(() => {
    switch (screen) {
      case 'store':
        navigateToScreen('store', { lojaId: loja.id });
        break;
      case 'review':
        navigateToScreen('review', { pedidoId: pedido.id });
        break;
      case 'conversation':
        navigateToScreen('conversation', { pedidoId: conversa.pedidoId });
        break;
      default:
        navigateToScreen(screen);
        break;
    }
  });
}

function texts(rendered: ReturnType<typeof create>): string[] {
  const out: string[] = [];
  const walk = (node: unknown): void => {
    if (typeof node === 'string') out.push(node);
    else if (Array.isArray(node)) node.forEach(walk);
    else if (node && typeof node === 'object') walk((node as { children?: unknown }).children);
  };

  walk(rendered.toJSON());

  return out;
}

/** The chevron's title, which the AppBar draws with the `nav` role. */
function backTitle(rendered: ReturnType<typeof create>): string | undefined {
  const label = rendered.root
    .findAllByType(Text)
    .find((node) => node.props.role === 'nav');

  return label?.props.children as string | undefined;
}

function hasTabBar(rendered: ReturnType<typeof create>): boolean {
  return rendered.root.findAllByType(TabBar).length > 0;
}

/** The route names in a tab's stack, bottom to top. */
function stackOf(tab: TabKey): string[] {
  const root = navigationRef.isReady() ? navigationRef.getRootState() : undefined;
  const nested = root?.routes.find((route) => route.name === tab)?.state;

  return nested ? nested.routes.map((route) => route.name) : [];
}

function pressBack(rendered: ReturnType<typeof create>): void {
  const arrow = rendered.root.findAll(
    (node) => node.props.accessibilityLabel === 'Voltar' && typeof node.props.onPress === 'function'
  )[0];

  act(() => {
    arrow.props.onPress();
  });
}

describe('the tree the session decides', () => {
  it('without an account it is the authentication stack', () => {
    const rendered = mount(makeAppState());

    expect(navigationRef.isReady()).toBe(true);
    expect(navigationRef.getCurrentRoute()?.name).toBe('Login');
    expect(texts(rendered)).toContain('Compre de quem mora perto');
  });

  it('with an unconfirmed account it is the waiting screen, with no navigator', () => {
    const rendered = mount(makeAppState({ account: account('PENDENTE') }));

    expect(navigationRef.isReady()).toBe(false);
    expect(hasTabBar(rendered)).toBe(false);
    expect(texts(rendered)).toContain('Falta o síndico confirmar sua unidade');
  });

  it('with a confirmed account it is the tabs, open on the showcase', () => {
    const rendered = mount(resident());

    expect(navigationRef.getCurrentRoute()?.name).toBe('Home');
    expect(hasTabBar(rendered)).toBe(true);
    expect(texts(rendered)).toEqual(
      expect.arrayContaining(['Porta a Porta', 'Vitrine', 'Pedidos', 'Mensagens', 'Perfil'])
    );
  });

  // The showcase is the only tab root with a top bar; on the others the
  // screen's own title already says where you are. The count is over the whole
  // tree because bottom-tabs keeps a tab that has been visited mounted (and
  // hidden): the showcase's bar is still in the tree after switching tabs, so
  // what is asserted here is that no other root adds one.
  it('only the showcase root wears the identity bar', () => {
    const rendered = mount(resident());

    const identityBars = () =>
      rendered.root.findAllByType(AppBar).filter((node) => node.props.back === null).length;

    expect(identityBars()).toBe(1);

    for (const tab of ['orders', 'chat', 'profile'] as const) {
      go(tab);
      expect(identityBars()).toBe(1);
    }
  });

  // O carrinho saiu de toda tela que nao e da aba Vitrine (DESIGN.md 12.1,
  // rodada de 28/11). A asserção e sobre a prop e sobre o que fica desenhado:
  // bottom-tabs mantem montada a aba ja visitada, entao a barra da vitrine
  // continua na arvore depois de trocar de aba -- o que nao pode e outra
  // barra acrescentar um carrinho.
  describe('o carrinho so existe dentro da aba Vitrine', () => {
    const bars = (rendered: ReturnType<typeof create>) => rendered.root.findAllByType(AppBar);

    const barOf = (rendered: ReturnType<typeof create>, title: string) =>
      bars(rendered).find((node) => node.props.back?.title === title);

    const drawnCarts = (rendered: ReturnType<typeof create>) =>
      rendered.root.findAll(
        (node) =>
          // So o no de host: o Pressable composto e a View que ele devolve
          // carregam o mesmo rotulo, e contar os dois tripliva o botao.
          typeof node.type === 'string' &&
          typeof node.props.accessibilityLabel === 'string' &&
          node.props.accessibilityLabel.startsWith('Abrir o carrinho')
      ).length;

    it('a vitrine e a loja ficam com ele', () => {
      const rendered = mount(resident());

      const identity = bars(rendered).find((node) => node.props.back === null);
      expect(identity?.props.cart).not.toBeNull();
      expect(drawnCarts(rendered)).toBe(1);

      go('store');
      expect(barOf(rendered, 'Lojas da vizinhança')?.props.cart).not.toBeNull();
      expect(drawnCarts(rendered)).toBe(2);
    });

    it('nenhuma tela das outras tres abas tem', () => {
      const rendered = mount(resident());

      const telas = [
        ['review', 'Avaliar pedido'],
        ['residents', 'Moradores'],
        ['sellerProfile', 'Perfil do vendedor'],
        ['sellerDashboard', 'Dashboard de vendas'],
        ['sellerProductForm', 'Novo produto'],
        ['conversation', conversa.name],
      ] as const;

      for (const [screen, title] of telas) {
        go(screen);

        const bar = barOf(rendered, title);

        expect(bar).toBeDefined();
        expect(bar!.props.cart).toBeNull();
      }

      // So a barra da vitrine, que continua montada atras das outras abas.
      expect(drawnCarts(rendered)).toBe(1);
    });
  });
});

// The two entrance screens draw their own `Back`, and what it does is the
// stack's `goBack`: the invite was opened from the login and the signup from
// the invite, so unwinding is the same way out the Android button takes.
// A revisão do pedido é rota, não um segundo passo do sheet: ela empilha na
// aba Vitrine, tem seta de voltar e fica embaixo até o pedido ser confirmado.
describe('a revisão do pedido', () => {
  const carrinho = [
    { id: 1, seller: 'Caio Matos', sellerId: 3, name: 'Coxinha de frango (6un)', price: 24, image: '' },
  ];

  it('empilha na aba Vitrine, com a volta e sem carrinho na barra', () => {
    const rendered = mount(resident({ cart: carrinho }));

    go('checkout');

    expect(navigationRef.getCurrentRoute()?.name).toBe('Checkout');
    expect(stackOf('home')).toEqual(['Home', 'Checkout']);
    expect(backTitle(rendered)).toBe('Revisar pedido');

    // A tela já é o carrinho: um botão de carrinho aqui abriria o sheet por
    // cima dela.
    const bar = rendered.root
      .findAllByType(AppBar)
      .find((node) => node.props.back?.title === 'Revisar pedido');

    expect(bar?.props.cart).toBeNull();
  });

  it('sai da pilha quando o pedido é confirmado', () => {
    const app = resident({ cart: carrinho });

    mount(app);
    go('checkout');
    expect(stackOf('home')).toEqual(['Home', 'Checkout']);

    // O que `checkout` faz no fim: volta a pilha da Vitrine para a raiz e
    // muda de aba. Sem o primeiro passo, voltar para a Vitrine cairia na
    // revisão de um carrinho que já não existe.
    act(() => {
      navigateToScreen('home');
      navigateToScreen('orders');
    });

    expect(stackOf('home')).toEqual(['Home']);
    expect(navigationRef.getCurrentRoute()?.name).toBe('Orders');
  });
});

describe('the authentication stack unwinds through its own back arrow', () => {
  /** The arrow of the screen on top, which is the last one in the tree. */
  function pressTopBack(rendered: ReturnType<typeof create>): void {
    const arrows = rendered.root.findAll(
      (node) =>
        node.props.accessibilityLabel === 'Voltar' && typeof node.props.onPress === 'function'
    );

    act(() => {
      arrows[arrows.length - 1].props.onPress();
    });
  }

  it('from the invite back to the login', () => {
    const rendered = mount(makeAppState());

    go('invite');
    expect(navigationRef.getCurrentRoute()?.name).toBe('Invite');

    pressTopBack(rendered);

    expect(navigationRef.getCurrentRoute()?.name).toBe('Login');
  });

  it('from the signup back to the invite', () => {
    const rendered = mount(makeAppState());

    go('invite');
    go('signup');
    expect(navigationRef.getCurrentRoute()?.name).toBe('Signup');

    pressTopBack(rendered);

    expect(navigationRef.getCurrentRoute()?.name).toBe('Invite');
  });
});

// The rows of the profile reach the seller screens through the stack they are
// in, so the route each one opens is asserted here and not only in the screen's
// own test, which can see the callback but not where it lands.
describe('the profile rows open the seller screens', () => {
  function pressRow(rendered: ReturnType<typeof create>, title: string): void {
    const row = rendered.root
      .findAllByType(ListRow)
      .find((node) => node.props.title === title)!;

    act(() => {
      row.props.onPress();
    });
  }

  it('the seller profile row pushes the seller profile', () => {
    const rendered = mount(resident());

    go('profile');
    pressRow(rendered, 'Perfil de vendedor');

    expect(stackOf('profile')).toEqual(['Profile', 'SellerProfile']);
  });

  it('the dashboard row pushes the dashboard', () => {
    const rendered = mount(resident());

    go('profile');
    pressRow(rendered, 'Dashboard de vendas');

    expect(stackOf('profile')).toEqual(['Profile', 'SellerDashboard']);
  });
});

// Moved here from `appBack.test.tsx`, which existed to assert the `back` map
// the navigator replaced. The profile is the only door to the dashboard, so
// leaving it lands on the profile -- and leaving reloads nothing, because the
// loads belong to the row that opens it.
describe('leaving the dashboard', () => {
  it('lands on the profile and reloads nothing', () => {
    const app = resident();
    const rendered = mount(app);

    go('sellerDashboard');
    pressBack(rendered);

    expect(navigationRef.getCurrentRoute()?.name).toBe('Profile');
    expect(app.loadSellerOrders).not.toHaveBeenCalled();
    expect(app.loadSellerProducts).not.toHaveBeenCalled();
  });
});

describe('the back titles of the stacked screens', () => {
  const cases: [RoutableScreen, string][] = [
    ['store', 'Lojas da vizinhança'],
    ['residents', 'Moradores'],
    ['sellerProfile', 'Perfil do vendedor'],
    ['review', 'Avaliar pedido'],
    ['sellerDashboard', 'Dashboard de vendas'],
    ['conversation', 'Marta Souza'],
    ['sellerProductForm', 'Novo produto'],
  ];

  it.each(cases)('%s says %s', (screen, title) => {
    const rendered = mount(resident());

    go(screen);

    expect(backTitle(rendered)).toBe(title);
  });

  it('the product form says Editar produto while editing one', () => {
    const rendered = mount(resident({ editingProductId: 7 }));

    go('sellerProductForm');

    expect(backTitle(rendered)).toBe('Editar produto');
  });
});

describe('the tab bar', () => {
  // Confirmed in the simulator: the conversation is the only screen with no
  // tab bar.
  it('is gone on the conversation and nowhere else', () => {
    const rendered = mount(resident());

    go('conversation');
    expect(hasTabBar(rendered)).toBe(false);

    go('chat');
    expect(hasTabBar(rendered)).toBe(true);

    for (const screen of ['store', 'review', 'residents', 'sellerProfile', 'sellerDashboard', 'sellerProductForm'] as const) {
      go(screen);
      expect(hasTabBar(rendered)).toBe(true);
    }
  });

  it('lights up the tab that owns the screen on top', () => {
    const rendered = mount(resident());

    const active = () => rendered.root.findByType(TabBar).props.active;

    expect(active()).toBe('home');

    go('store');
    expect(active()).toBe('home');

    go('sellerDashboard');
    expect(active()).toBe('profile');

    go('review');
    expect(active()).toBe('orders');
  });

  it('a touch on the tab already focused takes its stack back to the root', () => {
    const rendered = mount(resident());

    go('sellerDashboard');
    expect(navigationRef.getCurrentRoute()?.name).toBe('SellerDashboard');

    act(() => {
      rendered.root.findByType(TabBar).props.onSelect('profile');
    });

    expect(navigationRef.getCurrentRoute()?.name).toBe('Profile');
  });
});

describe('the Mensagens list', () => {
  // The defect task 6 uncovered: the tab was the only door to the screen and
  // reloaded nothing, so coming in through it could show a stale conversation.
  it('reloads when the tab is focused', () => {
    const app = resident();
    const rendered = mount(app);

    expect(app.loadChats).not.toHaveBeenCalled();

    act(() => {
      rendered.root.findByType(TabBar).props.onSelect('chat');
    });

    expect(app.loadChats).toHaveBeenCalledTimes(1);
  });

  it('reloads when a conversation is left', () => {
    const app = resident();
    const rendered = mount(app);

    go('conversation');
    expect(app.loadChats).not.toHaveBeenCalled();

    pressBack(rendered);

    expect(navigationRef.getCurrentRoute()?.name).toBe('Chat');
    expect(app.loadChats).toHaveBeenCalledTimes(1);
  });

  // Touching the lit tab while the list is already on screen emits no `focus`,
  // so before this the list could only be refreshed by leaving the tab and
  // coming back. The conversation hides the tab bar, so a touch on the
  // Mensagens tab always lands with the list already at its root.
  it('reloads when the tab already focused is touched again', () => {
    const app = resident();
    const rendered = mount(app);

    act(() => {
      rendered.root.findByType(TabBar).props.onSelect('chat');
    });

    expect(app.loadChats).toHaveBeenCalledTimes(1);

    act(() => {
      rendered.root.findByType(TabBar).props.onSelect('chat');
    });

    expect(navigationRef.getCurrentRoute()?.name).toBe('Chat');
    expect(app.loadChats).toHaveBeenCalledTimes(2);
  });

  it('is left alone when another tab is the one touched again', () => {
    const app = resident();
    const rendered = mount(app);

    act(() => {
      rendered.root.findByType(TabBar).props.onSelect('home');
    });

    expect(navigationRef.getCurrentRoute()?.name).toBe('Home');
    expect(app.loadChats).not.toHaveBeenCalled();
  });
});

describe('the product form cleans itself up on the way out', () => {
  function assertCleared(app: AppState): void {
    expect(app.setProductTitle).toHaveBeenCalledWith('');
    expect(app.setProductDescription).toHaveBeenCalledWith('');
    expect(app.setProductPrice).toHaveBeenCalledWith('');
    expect(app.setProductImage).toHaveBeenCalledWith('');
    expect(app.setEditingProductId).toHaveBeenCalledWith(null);
  }

  it('does not clear anything while the form is open', () => {
    const app = resident({ editingProductId: 7 });

    mount(app);
    go('sellerProductForm');

    expect(app.setProductTitle).not.toHaveBeenCalled();
    expect(app.setEditingProductId).not.toHaveBeenCalled();
  });

  it('clears on the back arrow', () => {
    const app = resident();
    const rendered = mount(app);

    go('sellerProductForm');
    pressBack(rendered);

    expect(navigationRef.getCurrentRoute()?.name).toBe('Profile');
    assertCleared(app);
  });

  // The iOS gesture and the Android button do not go through the chevron's
  // `onPress`: both arrive as a pop, which is what `goBack` dispatches here.
  // That is what left the form filled for the next "Novo produto".
  it('clears on a pop that never touched the arrow', () => {
    const app = resident();

    mount(app);
    go('sellerProductForm');

    act(() => {
      navigationRef.goBack();
    });

    expect(navigationRef.getCurrentRoute()?.name).toBe('Profile');
    assertCleared(app);
  });

  it('clears when the whole tree goes away with the session', () => {
    const app = resident();

    mount(app);
    go('sellerProductForm');

    act(() => {
      tree?.unmount();
    });

    tree = null;

    assertCleared(app);
  });
});

// Going inwards pushes; going to a destination that is already in the stack
// comes back to it. React Navigation 7 changed `navigate`: it no longer walks
// back on its own, it pushes a copy -- and that is what left the saved form in
// the stack, with its cleanup never running.
describe('navigating to a destination already in the stack', () => {
  it('pushes when the destination is not in the stack yet', () => {
    mount(resident());

    go('sellerProfile');
    expect(stackOf('profile')).toEqual(['Profile', 'SellerProfile']);

    go('sellerProductForm');
    expect(stackOf('profile')).toEqual(['Profile', 'SellerProfile', 'SellerProductForm']);
  });

  // The `saveSellerProduct` path: it saves and goes to the seller profile,
  // which is underneath. The form has to leave the stack, or its cleanup never
  // runs and the back gesture lands on it again.
  it('comes back to the seller profile and takes the form out of the stack', () => {
    const app = resident();

    mount(app);
    go('sellerProfile');
    go('sellerProductForm');
    go('sellerProfile');

    expect(stackOf('profile')).toEqual(['Profile', 'SellerProfile']);
    expect(app.setEditingProductId).toHaveBeenCalledWith(null);
    expect(app.setProductTitle).toHaveBeenCalledWith('');
  });

  // The `submitReview` path. With the copy stacked, the back gesture on the
  // order list re-entered `Review` with no `reviewOrder` left.
  it('comes back to the orders list without leaving the review behind', () => {
    mount(resident());

    go('review');
    expect(stackOf('orders')).toEqual(['Orders', 'Review']);

    go('orders');
    expect(stackOf('orders')).toEqual(['Orders']);
  });

  // The `closeStore` path, which the empty store still calls ("Ver as lojas").
  it('comes back to the showcase root without a second copy of it', () => {
    mount(resident());

    go('store');
    expect(stackOf('home')).toEqual(['Home', 'Store']);

    go('home');
    expect(stackOf('home')).toEqual(['Home']);
  });

  it('comes back to the profile root from a screen stacked on it', () => {
    mount(resident());

    go('residents');
    go('profile');

    expect(stackOf('profile')).toEqual(['Profile']);
  });

  // Opening another store while on one does not stack two stores: the store is
  // a single screen, which reads `selectedStore`.
  it('stays on a single store screen when another store is opened', () => {
    mount(resident());

    go('store');
    go('store');

    expect(stackOf('home')).toEqual(['Home', 'Store']);
  });
});

// Without this, swapping a route's component breaks no test: the back title
// and the tab bar come from the navigator, not from the screen.
describe('each route renders its own screen', () => {
  const SCREEN_OF: Record<string, React.ElementType> = {
    Home: HomeScreen,
    Store: StoreScreen,
    Orders: OrdersScreen,
    Review: ReviewScreen,
    Chat: ChatScreen,
    Conversation: ConversationScreen,
    Profile: ProfileScreen,
    Residents: ResidentsScreen,
    SellerProfile: SellerProfileScreen,
    SellerDashboard: SellerDashboardScreen,
    SellerProductForm: SellerProductFormScreen,
  };

  const STACKS: Record<TabKey, string[]> = {
    home: ['Home', 'Store'],
    orders: ['Orders', 'Review'],
    chat: ['Chat', 'Conversation'],
    profile: ['Profile', 'Residents', 'SellerProfile', 'SellerDashboard', 'SellerProductForm'],
  };

  const cases: [RoutableScreen, TabKey][] = [
    ['store', 'home'],
    ['orders', 'orders'],
    ['review', 'orders'],
    ['chat', 'chat'],
    ['conversation', 'chat'],
    ['profile', 'profile'],
    ['residents', 'profile'],
    ['sellerProfile', 'profile'],
    ['sellerDashboard', 'profile'],
    ['sellerProductForm', 'profile'],
  ];

  // What is in the stack is mounted -- the native-stack keeps the screen
  // underneath mounted, and that is what the showcase depends on to come back
  // in position. What is not in the stack must not show up.
  it.each(cases)('%p renders the screen its route declares', (screen, tab) => {
    const rendered = mount(resident());

    go(screen);

    const onStack = stackOf(tab);

    expect(onStack.length).toBeGreaterThan(0);

    for (const route of STACKS[tab]) {
      expect({
        route,
        mounted: rendered.root.findAllByType(SCREEN_OF[route]).length,
      }).toEqual({ route, mounted: onStack.includes(route) ? 1 : 0 });
    }
  });

  it('the showcase root is the home screen and the login is the auth root', () => {
    const vitrine = mount(resident());

    expect(vitrine.root.findAllByType(HomeScreen)).toHaveLength(1);
    expect(vitrine.root.findAllByType(LoginScreen)).toHaveLength(0);

    act(() => {
      tree?.unmount();
    });

    const entrada = mount(makeAppState());

    expect(entrada.root.findAllByType(LoginScreen)).toHaveLength(1);
    expect(entrada.root.findAllByType(HomeScreen)).toHaveLength(0);

    act(() => {
      tree?.unmount();
    });

    const espera = mount(makeAppState({ account: account('PENDENTE') }));

    expect(espera.root.findAllByType(WaitingScreen)).toHaveLength(1);
    expect(espera.root.findAllByType(LoginScreen)).toHaveLength(0);
  });
});

// The regression caught in the simulator: with no `theme`, the container
// paints every screen's background with DefaultTheme's fixed grey, which does
// not follow the system scheme -- white text on light grey in dark.
describe('the navigation theme follows the app theme', () => {
  function navigationTheme(rendered: ReturnType<typeof create>) {
    return rendered.root.findByType(NavigationContainer).props.theme;
  }

  afterEach(() => {
    (useColorScheme as jest.Mock).mockReturnValue('light');
  });

  it('takes its background from the app tokens, not from the library default', () => {
    const rendered = mount(resident());

    expect(navigationTheme(rendered).colors.background).toBe(colors.surface2);
    expect(navigationTheme(rendered).colors.card).toBe(colors.surface);
    expect(navigationTheme(rendered).colors.text).toBe(colors.ink);
    expect(navigationTheme(rendered).colors.border).toBe(colors.line);
  });

  it('says it is dark when the system is dark', () => {
    (useColorScheme as jest.Mock).mockReturnValue('light');

    const claro = mount(resident());
    expect(navigationTheme(claro).dark).toBe(false);

    act(() => {
      tree?.unmount();
    });

    (useColorScheme as jest.Mock).mockReturnValue('dark');

    const escuro = mount(resident());
    expect(navigationTheme(escuro).dark).toBe(true);
  });

  it('keeps the authentication stack and the tabs on the same theme', () => {
    const entrada = mount(makeAppState());

    expect(navigationTheme(entrada).colors.background).toBe(colors.surface2);
  });
});

// A stacked route without the data it shows must not become a dead end: the
// bar and the chevron stay there even when the body is empty.
describe('a stacked route without its data is still escapable', () => {
  it('the store keeps its bar and its chevron without a selected store', () => {
    const rendered = mount(resident({ selectedStore: null }));

    go('store');

    expect(backTitle(rendered)).toBe('Lojas da vizinhança');
    expect(rendered.root.findAllByType(StoreScreen)).toHaveLength(0);

    pressBack(rendered);

    expect(navigationRef.getCurrentRoute()?.name).toBe('Home');
  });

  it('the review keeps its bar and its chevron without an order', () => {
    const rendered = mount(resident({ reviewOrder: null }));

    go('review');

    expect(backTitle(rendered)).toBe('Avaliar pedido');
    expect(rendered.root.findAllByType(ReviewScreen)).toHaveLength(0);

    pressBack(rendered);

    expect(navigationRef.getCurrentRoute()?.name).toBe('Orders');
  });
});

// The branch that fails quietly: the route is asked for one id while the state
// still holds the payload of another, which is what happens while the next one
// is loading and whenever a stale one is left behind. Drawing it would show
// another neighbour's menu, another order's review form, or one conversation
// under another's name -- so the route draws nothing, and recovers the moment
// the id it was asked for arrives.
describe('a stacked route revalidates its payload against its param', () => {
  it('the store ignores a selected store the route did not ask for', () => {
    const rendered = mount(resident());

    act(() => {
      navigateToScreen('store', { lojaId: loja.id + 1 });
    });

    expect(navigationRef.getCurrentRoute()?.name).toBe('Store');
    expect(rendered.root.findAllByType(StoreScreen)).toHaveLength(0);
    expect(backTitle(rendered)).toBe('Lojas da vizinhança');

    go('store');

    expect(rendered.root.findAllByType(StoreScreen)).toHaveLength(1);
  });

  it('the review ignores an order the route did not ask for', () => {
    const rendered = mount(resident());

    act(() => {
      navigateToScreen('review', { pedidoId: pedido.id + 1 });
    });

    expect(navigationRef.getCurrentRoute()?.name).toBe('Review');
    expect(rendered.root.findAllByType(ReviewScreen)).toHaveLength(0);
    expect(backTitle(rendered)).toBe('Avaliar pedido');

    go('review');

    expect(rendered.root.findAllByType(ReviewScreen)).toHaveLength(1);
  });

  // Neither `navigateToScreen` nor the typed ref lets a param be omitted any
  // more, but the nested form of the action is not checked, so a param-less
  // route is still reachable -- and reading `route.params.lojaId` off nothing
  // throws during render, which unmounts the whole container and not just the
  // screen. The action is dispatched here the way a caller that skipped the
  // helper would reach it.
  function goWithoutParams(tab: TabKey, route: string): void {
    act(() => {
      navigationRef.dispatch(
        CommonActions.navigate(tab, { screen: route, initial: false, pop: true })
      );
    });
  }

  const paramless: [TabKey, string, string, React.ElementType][] = [
    ['home', 'Store', 'Home', StoreScreen],
    ['orders', 'Review', 'Orders', ReviewScreen],
    ['chat', 'Conversation', 'Chat', ConversationScreen],
  ];

  it.each(paramless)(
    '%s/%s survives a navigation with no param at all',
    (tab, route, root, Screen) => {
      const rendered = mount(resident());

      goWithoutParams(tab, route);

      // The container is still alive -- a throw in render would have left the
      // tree empty and the ref not ready.
      expect(navigationRef.isReady()).toBe(true);
      expect(navigationRef.getCurrentRoute()?.name).toBe(route);
      expect(backTitle(rendered)).toBeDefined();
      expect(rendered.root.findAllByType(Screen)).toHaveLength(0);

      pressBack(rendered);

      expect(navigationRef.getCurrentRoute()?.name).toBe(root);
    }
  );

  it('the conversation ignores a chat the route did not ask for, title included', () => {
    const rendered = mount(resident());

    act(() => {
      navigateToScreen('conversation', { pedidoId: conversa.pedidoId + 1 });
    });

    expect(navigationRef.getCurrentRoute()?.name).toBe('Conversation');
    expect(rendered.root.findAllByType(ConversationScreen)).toHaveLength(0);
    expect(backTitle(rendered)).toBe('Mensagens');

    go('conversation');

    expect(rendered.root.findAllByType(ConversationScreen)).toHaveLength(1);
    expect(backTitle(rendered)).toBe('Marta Souza');
  });
});
