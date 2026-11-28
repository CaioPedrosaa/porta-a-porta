import React from 'react';
import { TextInput } from 'react-native';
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

import { ChatScreen, CheckoutScreen, ConversationScreen, HomeScreen, OrderSheet, InviteScreen, LoginScreen, OrdersScreen, ProfileScreen, ResidentsScreen, ReviewScreen, SellerDashboardScreen, SellerProductFormScreen, SellerProfileScreen, SignupScreen, StoreScreen, WaitingScreen } from '..';
import { Button, ListRow } from '../../components';
import type { Account } from '../../database/session';
import { makeAppState } from './fixture';

function render(node: React.ReactElement) {
  let tree!: ReturnType<typeof create>;
  act(() => {
    tree = create(node);
  });

  return tree;
}

// Every string the tree renders, in order: what a screen says is what a
// refactor can silently change, so the tests below assert on it.
function texts(tree: ReturnType<typeof create>): string[] {
  const out: string[] = [];
  const walk = (node: unknown): void => {
    if (typeof node === 'string') out.push(node);
    else if (Array.isArray(node)) node.forEach(walk);
    else if (node && typeof node === 'object') walk((node as { children?: unknown }).children);
  };
  walk(tree.toJSON());

  return out;
}

const account = (status: Account['status']): Account => ({
  session: { usuarioId: 1, condominioId: 1 },
  nome: 'Morador Teste',
  email: 'morador@example.com',
  blocoUnidade: 'Bloco A, apto 101',
  tipo: 'COMPRADOR',
  status,
  nomeCondominio: 'Condominio Teste',
});

describe('pre-session screens render with an empty AppState', () => {
  it('LoginScreen', () => {
    const tree = render(<LoginScreen app={makeAppState()} />);

    expect(tree.toJSON()).not.toBeNull();
  });

  it('InviteScreen', () => {
    const tree = render(<InviteScreen app={makeAppState()} onBack={jest.fn()} />);

    expect(tree.toJSON()).not.toBeNull();
  });

  it('SignupScreen', () => {
    const tree = render(<SignupScreen app={makeAppState()} onBack={jest.fn()} />);

    expect(tree.toJSON()).not.toBeNull();
  });

  it('WaitingScreen, awaiting confirmation', () => {
    const tree = render(
      <WaitingScreen app={makeAppState({ account: account('PENDENTE') })} />,
    );

    expect(tree.toJSON()).not.toBeNull();
  });

  it('WaitingScreen, refused', () => {
    const tree = render(
      <WaitingScreen app={makeAppState({ account: account('RECUSADO') })} />,
    );

    expect(tree.toJSON()).not.toBeNull();
  });

  it('WaitingScreen renders nothing without an account', () => {
    const tree = render(<WaitingScreen app={makeAppState()} />);

    expect(tree.toJSON()).toBeNull();
  });
});

describe('seller screens render with an empty AppState', () => {
  it('SellerProductFormScreen', () => {
    const app = makeAppState();
    const tree = render(<SellerProductFormScreen app={app} />);

    expect(texts(tree)).toEqual(
      expect.arrayContaining(['Nome do produto', 'Descrição', 'Preço (R$)', 'URL da foto', 'Cadastrar produto']),
    );
    expect(texts(tree)).not.toContain('Salvar alterações');

    tree.root.findByType(Button).props.onPress();
    expect(app.saveSellerProduct).toHaveBeenCalledTimes(1);

    const editing = render(
      <SellerProductFormScreen app={makeAppState({ editingProductId: 7 })} />,
    );
    expect(texts(editing)).toContain('Salvar alterações');
    expect(texts(editing)).not.toContain('Cadastrar produto');
  });
});

describe('chat screens render with an empty AppState', () => {
  it('ChatScreen', () => {
    const conversa = { id: 3, pedidoId: 12, name: 'Marta Souza', preview: 'Já saiu do forno', time: '14:05' };
    const app = makeAppState({ chats: [conversa] });
    const tree = render(<ChatScreen app={app} />);

    expect(texts(tree)).toEqual(
      expect.arrayContaining([
        'Mensagens',
        'Converse diretamente com moradores e vendedores do condomínio.',
        'Marta Souza',
        'Já saiu do forno',
        '14:05',
      ]),
    );

    tree.root.findByType(ListRow).props.onPress();
    expect(app.loadConversation).toHaveBeenCalledWith(conversa);

    const empty = render(<ChatScreen app={makeAppState()} />);
    expect(texts(empty)).toEqual(
      expect.arrayContaining(['Nenhuma conversa ainda', 'Cada pedido abre uma conversa com quem cozinhou.']),
    );
  });
});

describe('conversation screen renders with an empty AppState', () => {
  const chat = { id: 3, pedidoId: 12, name: 'Marta Souza', preview: 'Já saiu do forno', time: '14:05' };
  const msg = (id: number, remetente_id: number, texto_mensagem: string) => ({
    id,
    pedido_id: 12,
    remetente_id,
    nome_remetente: 'Fulano',
    texto_mensagem,
    data_envio: '2026-11-27T14:05:00.000Z',
  });

  it('ConversationScreen', () => {
    const app = makeAppState({
      selectedChat: chat,
      currentUserId: 1,
      chatMessages: [msg(1, 1, 'Pode deixar na portaria?'), msg(2, 2, 'Pode sim')],
    });
    const tree = render(<ConversationScreen app={app} />);

    expect(texts(tree)).toEqual(expect.arrayContaining(['Pode deixar na portaria?', 'Pode sim']));
    expect(tree.root.findByType(TextInput).props.placeholder).toBe('Digite uma mensagem...');

    // An empty draft cannot be sent; a typed one can, and sending is the app's handler.
    const send = tree.root.findByType(Button);
    expect(send.props.accessibilityLabel).toBe('Enviar mensagem');
    expect(send.props.disabled).toBe(true);

    const drafted = makeAppState({ selectedChat: chat, message: 'Obrigado' });
    const withDraft = render(<ConversationScreen app={drafted} />);
    const sendDraft = withDraft.root.findByType(Button);
    expect(sendDraft.props.disabled).toBe(false);
    sendDraft.props.onPress();
    expect(drafted.handleSendMessage).toHaveBeenCalledTimes(1);
  });
});

describe('orders screen renders with an empty AppState', () => {
  const order = (id: number, status: string) => ({
    id,
    seller: 'Marta Souza',
    sellerId: 2,
    product: 'Bolo de cenoura + Café',
    price: 32,
    image: '',
    status,
    orderedAt: '2026-11-27T14:05:00.000Z',
  });
  const bolo = { id: 9, seller: 'Marta Souza', sellerId: 2, name: 'Bolo de cenoura', price: 24, image: '' };

  it('OrdersScreen', () => {
    const finished = order(12, 'Pedido Finalizado');
    const pending = order(13, 'PENDENTE');
    const app = makeAppState({ orders: [finished, pending], products: [bolo] });
    const tree = render(<OrdersScreen app={app} onShowcase={jest.fn()} />);

    expect(texts(tree)).toEqual(
      expect.arrayContaining(['Meus pedidos', 'Bolo de cenoura + Café', 'Marta Souza', 'Finalizado', 'Pendente']),
    );

    // Only the finished order can be reviewed; both can be ordered again.
    const buttons = tree.root.findAllByType(Button);
    expect(buttons.map((b) => b.props.title)).toEqual(['Avaliar', 'Peça de novo', 'Peça de novo']);

    buttons[0].props.onPress();
    expect(app.openReview).toHaveBeenCalledWith(finished);

    // A linha inteira abre o sheet de detalhe; os botões do rodapé continuam
    // sendo atalhos e não são afetados por isso.
    const linha = tree.root
      .findAllByType(ListRow)
      .find((row) => row.props.accessibilityLabel?.startsWith('Pedido 12'));

    expect(linha).toBeDefined();
    linha!.props.onPress();
    expect(app.openOrderDetail).toHaveBeenCalledWith(finished);

    // "Peça de novo" adds the first item of the order, matched by product name.
    buttons[1].props.onPress();
    expect(app.add).toHaveBeenCalledWith(bolo);

    const empty = makeAppState();
    const onShowcase = jest.fn();
    const emptyTree = render(<OrdersScreen app={empty} onShowcase={onShowcase} />);
    expect(texts(emptyTree)).toEqual(
      expect.arrayContaining(['Nenhum pedido ainda', 'O que você pedir dos vizinhos aparece aqui.']),
    );
    emptyTree.root.findByType(Button).props.onPress();
    expect(onShowcase).toHaveBeenCalledTimes(1);
  });
});

describe('order sheet', () => {
  const pedido = (status: string) => ({
    id: 12,
    seller: 'Caio Matos',
    sellerId: 3,
    product: 'Coxinha de frango (6un) + Marmita executiva',
    price: 52,
    image: '',
    status,
    orderedAt: '2026-11-26T17:30:00.000Z',
  });

  const itens = [
    {
      produto_id: 5,
      titulo: 'Coxinha de frango (6un)',
      quantidade: 2,
      preco_unitario: 12,
      subtotal: 24,
      vendedor_id: 3,
      nome_vendedor: 'Caio Matos',
    },
    {
      produto_id: 6,
      titulo: 'Marmita executiva',
      quantidade: 1,
      preco_unitario: 28,
      subtotal: 28,
      vendedor_id: 3,
      nome_vendedor: 'Caio Matos',
    },
  ];

  it('abre a conta do pedido: item, quantidade, preço unitário e total', () => {
    const tree = render(
      <OrderSheet
        detail={{ order: pedido('Pedido Finalizado'), items: itens }}
        onClose={jest.fn()}
        onReview={jest.fn()}
      />,
    );
    const linhas = texts(tree);

    expect(linhas).toEqual(
      expect.arrayContaining([
        'Pedido #12',
        'Caio Matos',
        'Finalizado',
        '2 itens',
        'Coxinha de frango (6un)',
        'Marmita executiva',
        'Total',
      ]),
    );

    // A conta aberta -- duas a doze -- e a soma, que bate com o preço da linha.
    expect(linhas.some((linha) => linha.includes('2 ×') && linha.includes('12,00'))).toBe(true);
    expect(linhas.some((linha) => linha.includes('52,00'))).toBe(true);
    expect(linhas.some((linha) => linha.includes('26/11/2026'))).toBe(true);
  });

  it('fecha sem mexer no pedido, e só o finalizado oferece avaliar', () => {
    const onClose = jest.fn();
    const onReview = jest.fn();

    const finalizado = render(
      <OrderSheet
        detail={{ order: pedido('Pedido Finalizado'), items: itens }}
        onClose={onClose}
        onReview={onReview}
      />,
    );

    const avaliar = finalizado.root
      .findAllByType(Button)
      .find((botao) => botao.props.title === 'Avaliar');

    expect(avaliar).toBeDefined();
    avaliar!.props.onPress();
    expect(onReview).toHaveBeenCalledTimes(1);

    finalizado.root
      .findAllByProps({ accessibilityLabel: 'Fechar o pedido' })[0]
      .props.onPress();
    expect(onClose).toHaveBeenCalledTimes(1);

    const pendente = render(
      <OrderSheet
        detail={{ order: pedido('PENDENTE'), items: itens }}
        onClose={jest.fn()}
        onReview={jest.fn()}
      />,
    );

    expect(
      pendente.root.findAllByType(Button).some((botao) => botao.props.title === 'Avaliar'),
    ).toBe(false);
    expect(texts(pendente)).toEqual(expect.arrayContaining(['Pendente']));
  });
});

describe('checkout screen', () => {
  const item = (id: number, name: string, seller: string, price: number) => ({
    id,
    seller,
    sellerId: id,
    name,
    price,
    image: '',
  });

  it('lista o que vai ser pedido, soma o total e confirma', () => {
    const app = makeAppState({
      cart: [
        item(1, 'Coxinha de frango (6un)', 'Caio Matos', 24),
        item(2, 'Pizza calabresa', 'Marina Alves', 46.5),
      ],
    });

    const tree = render(<CheckoutScreen app={app} onShowcase={jest.fn()} />);
    const linhas = texts(tree);

    expect(linhas).toEqual(
      expect.arrayContaining([
        '2 itens',
        'Coxinha de frango (6un)',
        'Caio Matos',
        'Pizza calabresa',
        'Marina Alves',
        'Total',
        'Confirmar pedido',
      ]),
    );

    // Dois vendedores no carrinho: a tela nomeia os dois.
    expect(
      linhas.some((linha) => linha.includes('Caio Matos') && linha.includes('Marina Alves')),
    ).toBe(true);
    // O total é a soma, formatada em real.
    expect(linhas.some((linha) => linha.includes('70,50'))).toBe(true);

    // Nada foi pedido só por abrir a tela.
    expect(app.confirmCheckout).not.toHaveBeenCalled();
    expect(app.checkout).not.toHaveBeenCalled();

    tree.root
      .findAllByType(Button)
      .find((botao) => botao.props.title === 'Confirmar pedido')!
      .props.onPress();

    // O botão pede a confirmação; quem salva é o `checkout`, depois do alerta.
    expect(app.confirmCheckout).toHaveBeenCalledTimes(1);
    expect(app.checkout).not.toHaveBeenCalled();
  });

  it('com um vendedor só, nomeia o vizinho', () => {
    const app = makeAppState({ cart: [item(1, 'Gyoza (6un)', 'Helena Prado', 28)] });
    const linhas = texts(render(<CheckoutScreen app={app} onShowcase={jest.fn()} />));

    expect(linhas).toEqual(expect.arrayContaining(['1 item']));
    expect(linhas.some((linha) => linha.includes('quem preparou: Helena Prado'))).toBe(true);
  });

  it('com o carrinho vazio nao oferece confirmar, oferece a vitrine', () => {
    const onShowcase = jest.fn();
    const app = makeAppState();
    const tree = render(<CheckoutScreen app={app} onShowcase={onShowcase} />);

    expect(texts(tree)).toEqual(expect.arrayContaining(['Não há nada para revisar']));
    expect(
      tree.root.findAllByType(Button).some((botao) => botao.props.title === 'Confirmar pedido'),
    ).toBe(false);

    tree.root.findByType(Button).props.onPress();
    expect(onShowcase).toHaveBeenCalledTimes(1);
    expect(app.confirmCheckout).not.toHaveBeenCalled();
  });
});

describe('profile screen renders with an empty AppState', () => {
  const rowTitled = (tree: ReturnType<typeof create>, title: string) =>
    tree.root.findAllByType(ListRow).find((row) => row.props.title === title);

  const buttonTitled = (tree: ReturnType<typeof create>, title: string) =>
    tree.root.findAllByType(Button).find((button) => button.props.title === title);

  it('ProfileScreen', () => {
    const conta = account('CONFIRMADO');
    const app = makeAppState({ account: conta });
    const onSellerProfile = jest.fn();
    const onSellerDashboard = jest.fn();
    const tree = render(
      <ProfileScreen
        app={app}
        account={conta}
        onSellerProfile={onSellerProfile}
        onSellerDashboard={onSellerDashboard}
      />,
    );

    expect(texts(tree)).toEqual(
      expect.arrayContaining([
        'Meu perfil',
        'Morador Teste',
        'Bloco A, apto 101 • Condominio Teste',
        'morador@example.com',
        'Perfil de vendedor',
        'Dashboard de vendas',
        'Sair da conta',
      ]),
    );
    // Mensagens is reached by the tab bar alone: no row here leads to it.
    expect(texts(tree).some((line) => line.includes('Mensagens'))).toBe(false);
    expect(rowTitled(tree, 'Mensagens')).toBeUndefined();
    expect(rowTitled(tree, 'Dashboard de vendas')).toBeDefined();
    // The síndico row is for the síndico alone.
    expect(rowTitled(tree, 'Moradores e convites')).toBeUndefined();

    rowTitled(tree, 'Perfil de vendedor')!.props.onPress();
    expect(onSellerProfile).toHaveBeenCalledTimes(1);
    expect(app.loadSellerProducts).toHaveBeenCalledTimes(1);
    expect(app.loadSellerOrders).toHaveBeenCalledTimes(1);

    rowTitled(tree, 'Dashboard de vendas')!.props.onPress();
    expect(onSellerDashboard).toHaveBeenCalledTimes(1);
    expect(app.loadSellerSummary).toHaveBeenCalledTimes(1);

    // Sair saiu da lista e virou o botão destrutivo do pé da tela: vermelho
    // (`danger`) e centralizado. Como linha ele ficava igual a "Perfil de
    // vendedor", que só navega.
    expect(rowTitled(tree, 'Sair da conta')).toBeUndefined();

    const sair = buttonTitled(tree, 'Sair da conta');

    expect(sair).toBeDefined();
    expect(sair!.props.variant).toBe('danger');
    expect(sair!.props.wide).toBeFalsy();
    // Centralizado pelo proprio botao: o `Button` declara alignSelf
    // 'flex-start' quando nao e `wide`, e alignSelf vence o alignItems do pai
    // -- com o pai centralizando, ele saia colado na esquerda.
    expect(sair!.props.style).toMatchObject({ alignSelf: 'center' });

    sair!.props.onPress();
    expect(app.confirmSignOut).toHaveBeenCalledTimes(1);

    const sindico = makeAppState({ account: conta, isSindico: true });
    const sindicoTree = render(
      <ProfileScreen
        app={sindico}
        account={conta}
        onSellerProfile={jest.fn()}
        onSellerDashboard={jest.fn()}
      />,
    );
    expect(texts(sindicoTree)).toEqual(
      expect.arrayContaining(['Moradores e convites', 'Confirme quem mora no prédio e distribua o código', 'síndico']),
    );
    rowTitled(sindicoTree, 'Moradores e convites')!.props.onPress();
    expect(sindico.openResidents).toHaveBeenCalledTimes(1);
  });
});

describe('seller dashboard screen renders with an empty AppState', () => {
  const conta = account('CONFIRMADO');

  it('SellerDashboardScreen', () => {
    const app = makeAppState({
      account: conta,
      salesSummary: { totalPedidos: 4, faturamentoTotal: 100 },
      dailyRevenue: 30,
      monthlyRevenue: 100,
      monthlySales: [{ mes: 11, faturamento: 100 }],
      recentSales: [
        {
          pedidoId: 12,
          produtos: 'Bolo de cenoura',
          comprador: 'Joana',
          dataPedido: '2026-11-27T14:05:00.000Z',
          total: 25,
          status: 'FINALIZADO',
          imagem: null,
        },
      ],
    });
    const tree = render(<SellerDashboardScreen app={app} account={conta} />);

    expect(texts(tree)).toEqual(
      expect.arrayContaining([
        'Loja de Morador Teste',
        'Receita do dia',
        'Pedidos finalizados',
        '4',
        'Ticket médio',
        'Receita mensal',
        'Vendas recentes',
        'Pedido #12',
        'Bolo de cenoura',
        'Finalizado',
        'Ver relatório completo',
        'Filtrar por data',
      ]),
    );

    // The two report buttons are placeholders: present, disabled, doing nothing.
    const buttons = tree.root.findAllByType(Button);
    expect(buttons.map((b) => [b.props.title, b.props.disabled])).toEqual([
      ['Ver relatório completo', true],
      ['Filtrar por data', true],
    ]);

    const empty = render(<SellerDashboardScreen app={makeAppState({ account: conta })} account={conta} />);
    expect(texts(empty)).toEqual(
      expect.arrayContaining(['Nenhuma venda encontrada', 'As vendas finalizadas da loja aparecem aqui.']),
    );
  });
});

describe('review screen renders with an empty AppState', () => {
  const order = {
    id: 12,
    seller: 'Marta Souza',
    sellerId: 2,
    product: 'Bolo de cenoura',
    price: 25,
    image: '',
    status: 'FINALIZADO',
    orderedAt: '2026-11-27T14:05:00.000Z',
  };

  it('ReviewScreen', () => {
    const app = makeAppState({ reviewOrder: order });
    const tree = render(<ReviewScreen app={app} order={order} />);

    expect(texts(tree)).toEqual(
      expect.arrayContaining([
        'Marta Souza',
        'Bolo de cenoura',
        'Que nota você dá?',
        'Quer contar o que achou?',
        'Enviar avaliação',
        'Escolha de 1 a 5 estrelas para poder enviar.',
      ]),
    );
    expect(texts(tree).some((line) => line.startsWith('Pedido #12 • R$'))).toBe(true);

    // Five stars, the label of the first one singular; no score yet, so no sending.
    const stars = tree.root.findAll(
      (node) => typeof node.props.accessibilityLabel === 'string' && /estrelas?$/.test(node.props.accessibilityLabel) && node.props.onPress,
    );
    expect(stars.map((s) => s.props.accessibilityLabel)).toEqual(['1 estrela', '2 estrelas', '3 estrelas', '4 estrelas', '5 estrelas']);
    stars[3].props.onPress();
    expect(app.setReviewScore).toHaveBeenCalledWith(4);

    expect(tree.root.findByType(Button).props.disabled).toBe(true);
    expect(tree.root.findByType(TextInput).props.placeholder).toBe('Opcional, até 500 caracteres');

    // With a score the hint goes away and sending is the app's handler.
    const scored = makeAppState({ reviewOrder: order, reviewScore: 4 });
    const scoredTree = render(<ReviewScreen app={scored} order={order} />);
    expect(texts(scoredTree)).not.toContain('Escolha de 1 a 5 estrelas para poder enviar.');
    const send = scoredTree.root.findByType(Button);
    expect(send.props.disabled).toBe(false);
    send.props.onPress();
    expect(scored.submitReview).toHaveBeenCalledTimes(1);
  });
});

describe('residents screen renders with an empty AppState', () => {
  const sindico: Account = { ...account('CONFIRMADO'), tipo: 'SINDICO' };

  it('ResidentsScreen', () => {
    const app = makeAppState({ account: sindico, isSindico: true });
    const empty = render(<ResidentsScreen app={app} account={sindico} />);

    // No invite, nobody waiting, nobody confirmed: every empty state speaks.
    expect(texts(empty)).toEqual(
      expect.arrayContaining([
        'Quem entra no prédio',
        '—',
        'Nenhum código ativo. Gere um para que os moradores possam se cadastrar.',
        'Aguardando sua confirmação',
        'Ninguém esperando',
        'Quando um vizinho se cadastrar com o código, ele aparece aqui.',
        '0 moradores confirmados',
        'O condomínio em si é cadastrado pelo operador do app, a pedido do síndico. Não é autoatendimento: prédio falso derruba a premissa inteira.',
      ]),
    );
    expect(empty.root.findAllByType(Button).map((b) => b.props.title)).toEqual(['Gerar código']);

    // With an invite and residents: the code, the building, and the handlers.
    const joao = { id: 5, nome: 'Joao Lima', bloco_unidade: 'Bloco B, apto 202', email: 'joao@example.com', tipo_usuario: 'COMPRADOR', status: 'PENDENTE' as const };
    const ana = { id: 6, nome: 'Ana Reis', bloco_unidade: 'Bloco C, apto 303', email: 'ana@example.com', tipo_usuario: 'SINDICO', status: 'CONFIRMADO' as const };
    const full = makeAppState({
      account: sindico,
      isSindico: true,
      invite: { id: 1, codigo: 'ABC123', expira_em: '2026-12-01T12:00:00.000Z' },
      pendingResidents: [joao],
      confirmedResidents: [ana],
    });
    const tree = render(<ResidentsScreen app={full} account={sindico} />);
    const lines = texts(tree);

    expect(lines).toEqual(
      expect.arrayContaining([
        'ABC123',
        'Gerar um código novo faz o anterior parar de valer.',
        'Joao Lima',
        'Bloco B, apto 202',
        'joao@example.com',
        'Ana Reis',
        'síndico',
        '1 morador confirmado',
      ]),
    );
    expect(lines.some((line) => line.startsWith('Código ativo do Condominio Teste. Compartilhe no grupo do prédio; ele vale até '))).toBe(true);
    expect(lines).not.toContain('Ninguém esperando');

    const buttons = tree.root.findAllByType(Button);
    expect(buttons.map((b) => b.props.title)).toEqual(['Gerar código novo', 'Confirmar', 'Recusar']);
    buttons[0].props.onPress();
    expect(full.renewInvite).toHaveBeenCalledTimes(1);
    buttons[1].props.onPress();
    expect(full.decideResident).toHaveBeenCalledWith(joao, 'CONFIRMADO');
    buttons[2].props.onPress();
    expect(full.decideResident).toHaveBeenCalledWith(joao, 'RECUSADO');
  });
});

describe('seller profile screen renders with an empty AppState', () => {
  const vendedor: Account = { ...account('CONFIRMADO'), tipo: 'VENDEDOR' };

  it('SellerProfileScreen', () => {
    const app = makeAppState({ account: vendedor });
    const empty = render(
      <SellerProfileScreen app={app} account={vendedor} onProductForm={jest.fn()} />,
    );

    // No rating, no orders, no products: the absent states speak, never a zero.
    expect(texts(empty)).toEqual(
      expect.arrayContaining([
        'Loja de Morador Teste',
        'Sem avaliações ainda',
        'Bloco A, apto 101 • combine a retirada pelo chat',
        'Sobre a loja',
        'Produtos artesanais preparados pelos moradores do condomínio. Faça seu pedido e combine a retirada ou entrega pelo chat.',
        'Pedidos recebidos',
        'Nenhum pedido recebido',
        'Quando um vizinho pedir, ele aparece aqui.',
        'Produtos ativos',
        '/15 produtos ativos',
        'Nenhum produto ativo',
        'Cadastre o que você faz para os vizinhos verem.',
      ]),
    );
    // The count is JSX text next to an expression: two string children, number first.
    const emptyLines = texts(empty);
    expect(emptyLines[emptyLines.indexOf('/15 produtos ativos') - 1]).toBe('0');
    expect(empty.root.findAllByType(Button).map((b) => b.props.title)).toEqual(['Adicionar produto']);
    // The dashboard has one door, the profile row: nothing here opens it.
    expect(texts(empty).some((line) => line.includes('Abrir dashboard de vendas'))).toBe(false);

    // With data: the rating line, an order and a product, each with its handlers.
    const pedido = {
      id: 31,
      comprador_id: 9,
      nome_comprador: 'Joao Lima',
      bloco_unidade: 'Bloco B, apto 202',
      data_pedido: '2026-11-27T14:05:00.000Z',
      status_entrega: 'ACEITO',
      total: 25,
      produtos: 'Bolo de cenoura',
    };
    const bolo = { id: 7, titulo: 'Bolo de cenoura', descricao: 'Com cobertura', preco: 25, foto_url: null, status: 'ATIVO', condominio_id: 1 };
    const full = makeAppState({
      account: vendedor,
      sellerRating: { media: 4.5, totalAvaliacoes: 2 },
      sellerOrders: [pedido],
      activeSellerProducts: [bolo],
    });
    const onProductForm = jest.fn();
    const tree = render(
      <SellerProfileScreen app={full} account={vendedor} onProductForm={onProductForm} />,
    );
    const lines = texts(tree);

    expect(lines).toEqual(
      expect.arrayContaining([
        '4,5 • 2 avaliações',
        'Pedido #31',
        'Bolo de cenoura',
        'Joao Lima • Bloco B, apto 202',
        'Com cobertura',
        '/15 produtos ativos',
      ]),
    );
    expect(lines[lines.indexOf('/15 produtos ativos') - 1]).toBe('1');
    expect(lines).not.toContain('Sem avaliações ainda');
    expect(lines).not.toContain('Nenhum pedido recebido');
    expect(lines).not.toContain('Nenhum produto ativo');

    const byTitle = (title: string) => tree.root.findAllByType(Button).find((b) => b.props.title === title)!;
    byTitle('Avançar status').props.onPress();
    expect(full.advance).toHaveBeenCalledWith(31);
    byTitle('Conversar').props.onPress();
    expect(full.openSellerConversation).toHaveBeenCalledWith(pedido);
    byTitle('Desativar').props.onPress();
    expect(full.handleDeactivateSellerProduct).toHaveBeenCalledWith(7);
    byTitle('Editar').props.onPress();
    expect(full.setProductTitle).toHaveBeenCalledWith('Bolo de cenoura');
    expect(full.setProductPrice).toHaveBeenCalledWith('25');
    expect(full.setEditingProductId).toHaveBeenCalledWith(7);
    expect(onProductForm).toHaveBeenCalledTimes(1);
    // The dashboard is reached from the profile alone. This screen is not
    // given a way there, so there is no callback left to assert against.
    expect(texts(tree).some((line) => line.includes('Abrir dashboard de vendas'))).toBe(false);
  });
});

describe('home screen renders with an empty AppState', () => {
  const marta = { id: 2, name: 'Loja da Marta', unit: 'Bloco A, apto 101', photo: null, items: 3, rating: 4.5, reviews: 2 };
  const joao = { id: 3, name: 'Loja do Joao', unit: 'Bloco B, apto 202', photo: null, items: 1, rating: null, reviews: 0 };

  it('HomeScreen', () => {
    const app = makeAppState({ filteredStores: [marta, joao] });
    const tree = render(<HomeScreen app={app} />);

    expect(tree.root.findByType(TextInput).props.placeholder).toBe('Buscar loja ou prato');
    expect(texts(tree)).toEqual(
      expect.arrayContaining(['2 lojas no seu condomínio', 'Loja da Marta', '3 itens • Bloco A, apto 101', 'Loja do Joao', '1 item • Bloco B, apto 202']),
    );

    const rows = tree.root.findAllByType(ListRow);
    expect(rows.map((r) => r.props.accessibilityLabel)).toEqual(['Abrir a Loja da Marta, 3 itens', 'Abrir a Loja do Joao, 1 item']);
    rows[1].props.onPress();
    expect(app.openStore).toHaveBeenCalledWith(joao);

    tree.root.findByType(TextInput).props.onChangeText('bolo');
    expect(app.setSearch).toHaveBeenCalledWith('bolo');

    const one = render(<HomeScreen app={makeAppState({ filteredStores: [marta] })} />);
    expect(texts(one)).toContain('1 loja no seu condomínio');

    // No store, no search: the empty state invites; nothing is counted.
    const empty = render(<HomeScreen app={makeAppState()} />);
    expect(texts(empty)).toEqual(
      expect.arrayContaining(['Nenhuma loja por aqui ainda', 'Quando um vizinho publicar o primeiro produto, a loja dele aparece aqui.']),
    );
    expect(texts(empty).some((line) => line.includes('no seu condomínio'))).toBe(false);

    // A search with no match offers the way out.
    const miss = makeAppState({ search: 'xyz' });
    const missTree = render(<HomeScreen app={miss} />);
    expect(texts(missTree)).toEqual(
      expect.arrayContaining(['Nenhuma loja com esse nome', 'Procure pelo nome do vizinho ou de um prato do cardápio dele.']),
    );
    const clear = missTree.root.findAllByType(Button).find((b) => b.props.title === 'Limpar busca')!;
    clear.props.onPress();
    expect(miss.setSearch).toHaveBeenCalledWith('');

    const found = render(<HomeScreen app={makeAppState({ search: 'marta', filteredStores: [marta] })} />);
    expect(texts(found)).toContain('1 loja encontrada');
  });
});

describe('store screen renders with an empty AppState', () => {
  const marta = { id: 2, name: 'Loja da Marta', unit: 'Bloco A, apto 101', photo: null, items: 2, rating: 4.5, reviews: 2 };
  const bolo = { id: 9, seller: 'Loja da Marta', sellerId: 2, name: 'Bolo de cenoura', price: 24, image: '', description: 'Com cobertura de chocolate' };
  const cafe = { id: 10, seller: 'Loja da Marta', sellerId: 2, name: 'Café coado', price: 8, image: '' };
  const noop = () => undefined;

  it('StoreScreen', () => {
    const app = makeAppState({ selectedStore: marta, storeMenu: [bolo, cafe] });
    const onPickItem = jest.fn();
    const onOpenCart = jest.fn();
    const tree = render(<StoreScreen app={app} store={marta} onPickItem={onPickItem} onOpenCart={onOpenCart} />);

    expect(texts(tree)).toEqual(
      expect.arrayContaining([
        'Loja da Marta',
        '4,5 • 2 avaliações',
        'Unidade',
        'Bloco A, apto 101',
        'Entrega',
        'Combinada no chat',
        'Cardápio',
        'Bolo de cenoura',
        'Com cobertura de chocolate',
        'Café coado',
      ]),
    );

    // A touch on a dish is the App's sheet, not this screen's business.
    const rows = tree.root.findAllByType(ListRow);
    expect(rows.map((r) => r.props.accessibilityLabel)).toEqual([expect.stringContaining('Bolo de cenoura, '), expect.stringContaining('Café coado, ')]);
    rows[1].props.onPress();
    expect(onPickItem).toHaveBeenCalledWith(cafe);

    // An empty cart has no floating bar.
    expect(tree.root.findAllByType(Button)).toHaveLength(0);
    expect(texts(tree).some((line) => line.startsWith('Ver carrinho'))).toBe(false);

    // With items in the cart the bar appears, counts them, and opens the cart.
    const filled = makeAppState({ selectedStore: marta, storeMenu: [bolo], cart: [bolo, cafe] });
    const filledTree = render(<StoreScreen app={filled} store={marta} onPickItem={noop} onOpenCart={onOpenCart} />);
    const bar = filledTree.root.findByType(Button);
    expect(bar.props.title).toBe('Ver carrinho · 2 itens');
    bar.props.onPress();
    expect(onOpenCart).toHaveBeenCalledTimes(1);

    const single = makeAppState({ selectedStore: marta, cart: [bolo] });
    const singleTree = render(<StoreScreen app={single} store={marta} onPickItem={noop} onOpenCart={noop} />);
    expect(singleTree.root.findAllByType(Button).map((b) => b.props.title)).toContain('Ver carrinho · 1 item');

    // A store with nothing on the menu sends the person back to the showcase.
    const empty = makeAppState({ selectedStore: marta });
    const emptyTree = render(<StoreScreen app={empty} store={marta} onPickItem={noop} onOpenCart={noop} />);
    expect(texts(emptyTree)).toEqual(
      expect.arrayContaining(['Essa loja não tem itens no ar', 'Volte à vitrine e escolha outro vizinho.']),
    );
    emptyTree.root.findByType(Button).props.onPress();
    expect(empty.closeStore).toHaveBeenCalledTimes(1);
  });
});
