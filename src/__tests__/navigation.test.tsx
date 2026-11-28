import React from 'react';
import { act, create } from 'react-test-renderer';

// expo-asset nao esta instalado, e o teste nao e sobre a fonte de icones:
// o Ionicons entra como no de arvore com as mesmas props.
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

import { AppBar, TabBar, Text } from '../components';
import type { Chat, Order, Store } from '../data/types';
import type { AppState } from '../data/useAppState';
import type { Account } from '../database/session';
import { RootNavigator, navigateToScreen, navigationRef } from '../navigation';
import { makeAppState } from '../screens/__tests__/fixture';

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

const loja: Store = { id: 2, name: 'Loja de Marta', unit: 'B 302', items: 3, rating: 4.5, reviews: 8 };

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

const conversa: Chat = { id: 9, pedidoId: 9, name: 'Marta Souza', preview: 'Já saiu', time: '14:05' };

// Um estado completo de morador confirmado: a loja, o pedido e a conversa
// precisam existir para que as telas empilhadas que dependem deles rendereizem.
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

function go(screen: Parameters<typeof navigateToScreen>[0]): void {
  act(() => {
    navigateToScreen(screen);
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

/** O título da seta, que a AppBar desenha com o papel `nav`. */
function backTitle(rendered: ReturnType<typeof create>): string | undefined {
  const label = rendered.root
    .findAllByType(Text)
    .find((node) => node.props.role === 'nav');

  return label?.props.children as string | undefined;
}

function hasTabBar(rendered: ReturnType<typeof create>): boolean {
  return rendered.root.findAllByType(TabBar).length > 0;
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

  // A vitrine é a única raiz de aba com barra de topo; nas outras o título da
  // própria tela já diz onde você está. A contagem é da árvore inteira porque
  // o bottom-tabs mantém montada (e escondida) a aba que já foi visitada: a
  // barra da vitrine continua na árvore depois de trocar de aba, então o que
  // se afirma aqui é que nenhuma outra raiz acrescenta uma.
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
});

describe('the back titles of the stacked screens', () => {
  const cases: [Parameters<typeof navigateToScreen>[0], string][] = [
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
  // Confirmado no simulador: a conversa é a única tela sem tab bar.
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
  // O defeito que a tarefa 6 destapou: a aba era a única porta para a tela e
  // não recarregava nada, então entrar por ela podia mostrar conversa velha.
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

  // O gesto do iOS e o botão do Android não passam pelo `onPress` da seta:
  // os dois chegam como um pop, que é o que `goBack` dispara aqui. Era isso
  // que deixava o formulário cheio para o próximo "Novo produto".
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
