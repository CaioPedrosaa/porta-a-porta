import React from 'react';
import { act, create, type ReactTestInstance } from 'react-test-renderer';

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

import useColorScheme from 'react-native/Libraries/Utilities/useColorScheme';

import {
  AppBar,
  Avatar,
  Button,
  EmptyState,
  Field,
  List,
  ListRow,
  Price,
  SectionHeader,
  StatusPill,
  TabBar,
  Text,
  formatBRL,
  statusLabel,
  statusOf,
} from '..';
import { brand } from '../../theme/brand';
import { appBarHeight, indent, titleTop, typeScale } from '../../theme';

const asDark = () => (useColorScheme as jest.Mock).mockReturnValue('dark');
const asLight = () => (useColorScheme as jest.Mock).mockReturnValue('light');

function render(node: React.ReactElement) {
  let tree!: ReturnType<typeof create>;
  act(() => {
    tree = create(node);
  });

  return tree;
}

/** Every style, flattened, so a token can be looked for wherever it landed. */
function styles(root: ReactTestInstance): Record<string, unknown>[] {
  const out: Record<string, unknown>[] = [];
  const walk = (node: ReactTestInstance) => {
    const style = node.props?.style;
    const flat = Array.isArray(style) ? style.flat(Infinity) : [style];
    for (const entry of flat) if (entry && typeof entry === 'object') out.push(entry);
    node.children.forEach((child) => typeof child !== 'string' && walk(child));
  };
  walk(root);

  return out;
}

const texts = (tree: ReturnType<typeof create>) =>
  JSON.stringify(tree.toJSON() ?? {});

beforeEach(asLight);

describe('Componentes compartilhados', () => {
  it('1. Todos renderizam nos dois temas', () => {
    const sample = (
      <List>
        <ListRow title="Bolo de cenoura" subtitle="Padaria" meta="hoje" left={<Avatar />} />
        <ListRow title="Ultima linha" last right={<Price value={12.5} />} />
      </List>
    );

    for (const scheme of ['light', 'dark'] as const) {
      (useColorScheme as jest.Mock).mockReturnValue(scheme);

      expect(() =>
        render(
          <>
            <Text role="screen">Titulo</Text>
            <SectionHeader title="Secao" action={{ label: 'Ver tudo', onPress: () => {} }} />
            {sample}
            <Button title="Primario" onPress={() => {}} />
            <Button title="Fantasma" variant="ghost" onPress={() => {}} />
            <Button title="Perigo" variant="danger" onPress={() => {}} />
            <Field label="Nome" value="" onChangeText={() => {}} />
            <StatusPill status="A_CAMINHO" />
            <EmptyState title="Vazio" message="Nada aqui" action={{ label: 'Ir', onPress: () => {} }} />
            <TabBar
              tabs={[{ key: 'a', icon: 'cart-outline', label: 'Carrinho', badge: 2 }]}
              active="a"
              onSelect={() => {}}
            />
          </>
        )
      ).not.toThrow();
    }
  });

  it('2. Button cobre default, pressionado, desabilitado e carregando', () => {
    const states = [
      render(<Button title="A" onPress={() => {}} />),
      render(<Button title="B" onPress={() => {}} disabled />),
      render(<Button title="C" onPress={() => {}} loading />),
    ];

    const [plain, disabled, loading] = states.map((tree) =>
      styles(tree.root).find((s) => 'minHeight' in s)
    );

    expect(plain?.opacity).toBe(1);
    expect(disabled?.opacity).toBe(0.4);
    expect(loading?.opacity).toBe(0.4);

    // Pressionado: a funcao de estilo do Pressable troca o fundo.
    const pressable = states[0].root.findByProps({ accessibilityRole: 'button' });
    const style = pressable.props.style as (s: { pressed: boolean }) => unknown[];
    const pressed = (style({ pressed: true }).flat(Infinity) as Record<string, unknown>[]).find(
      (s) => s && 'backgroundColor' in s
    );
    expect(pressed?.backgroundColor).toBe(brand.light.brandSoft);
    const busy = states[2].root.findAllByProps({ accessibilityLabel: 'C' })[0];
    expect(busy.props.accessibilityState).toMatchObject({ disabled: true, busy: true });
  });

  it('3. ListRow recua o separador e nao desenha na ultima linha', () => {
    const withAvatar = render(<ListRow title="X" left={<Avatar />} />);
    const asThumb = render(<ListRow title="X" left={<Avatar size="thumb" />} lead="thumb" />);
    const textOnly = render(<ListRow title="X" />);
    const last = render(<ListRow title="X" last />);

    const separatorOf = (tree: ReturnType<typeof create>) =>
      styles(tree.root).find((s) => 'marginLeft' in s && 'height' in s);

    expect(separatorOf(withAvatar)?.marginLeft).toBe(indent.avatar);
    expect(separatorOf(asThumb)?.marginLeft).toBe(indent.thumb);
    expect(separatorOf(textOnly)?.marginLeft).toBe(indent.text);
    expect(separatorOf(last)).toBeUndefined();
  });

  it('4. StatusPill cobre os seis status e sempre com rotulo', () => {
    const raw = ['PENDENTE', 'ACEITO', 'EM_PREPARO', 'A_CAMINHO', 'FINALIZADO', 'CANCELADO'];

    for (const status of raw) {
      expect(statusOf(status)).toBe(status);
      expect(texts(render(<StatusPill status={status} />))).toContain(statusLabel(status));
    }

    // O rotulo que a consulta do comprador monta tambem chega aqui.
    expect(statusOf('Pedido Finalizado')).toBe('FINALIZADO');
    expect(statusOf('A caminho')).toBe('A_CAMINHO');
    expect(statusLabel('Em preparo')).toBe('Em preparo');
    expect(statusOf('QUALQUER_OUTRO')).toBeNull();
  });

  it('5. Price usa numeral tabular e virgula decimal', () => {
    expect(formatBRL(12.5)).toMatch(/12,50$/);
    expect(formatBRL(0)).toMatch(/0,00$/);
    expect(formatBRL(Number.NaN)).toBe('R$ 0,00');

    const flat = styles(render(<Price value={9.9} />).root);
    expect(flat.some((s) => Array.isArray(s.fontVariant) && s.fontVariant.includes('tabular-nums'))).toBe(
      true
    );
  });

  it('6. EmptyState tem icone, titulo, mensagem e acao', () => {
    const tree = render(
      <EmptyState icon="chatbubbles-outline" title="Sem conversas" message="Nada ainda" action={{ label: 'Abrir', onPress: () => {} }} />
    );
    const json = texts(tree);

    expect(json).toContain('Sem conversas');
    expect(json).toContain('Nada ainda');
    expect(tree.root.findAllByProps({ accessibilityLabel: 'Abrir' }).length).toBeGreaterThan(0);
  });

  it('7. List mostra carregando, erro e vazio', () => {
    expect(texts(render(<List loading />))).toContain('ActivityIndicator');
    expect(texts(render(<List error="Nao foi possivel carregar" />))).toContain(
      'Nao foi possivel carregar'
    );
    expect(texts(render(<List empty={<EmptyState title="Vazio" />} />))).toContain('Vazio');
    expect(render(<List />).toJSON()).toBeNull();
  });

  it('8. Field marca foco, erro e desabilitado', () => {
    const plain = styles(render(<Field value="" onChangeText={() => {}} />).root).find(
      (s) => 'borderWidth' in s
    );
    const broken = styles(
      render(<Field value="" onChangeText={() => {}} error="Informe um preco valido" />).root
    ).find((s) => 'borderWidth' in s);
    const off = styles(
      render(<Field value="" onChangeText={() => {}} editable={false} />).root
    ).find((s) => 'borderWidth' in s);

    expect(broken?.borderColor).toBe(brand.light.stop);
    expect(broken?.borderWidth).toBe(2);
    expect(plain?.borderColor).not.toBe(brand.light.stop);
    expect(off?.opacity).toBe(0.4);
    expect(texts(render(<Field value="" onChangeText={() => {}} error="X" />))).toContain('X');
  });

  it('9. TabBar marca a aba ativa e o badge no rotulo acessivel', () => {
    asDark();
    const tree = render(
      <TabBar
        tabs={[
          { key: 'home', icon: 'storefront-outline', label: 'Vitrine' },
          { key: 'cart', icon: 'cart-outline', label: 'Carrinho', badge: 3 },
        ]}
        active="home"
        onSelect={() => {}}
      />
    );

    const showcase = tree.root.findAllByProps({ accessibilityLabel: 'Vitrine' })[0];
    expect(showcase.props.accessibilityState).toMatchObject({ selected: true });

    const cart = tree.root.findAllByProps({ accessibilityLabel: 'Carrinho, 3 itens' })[0];
    expect(cart.props.accessibilityState).toMatchObject({ selected: false });
    // No escuro a marca e a clara do par, nao a mesma.
    expect(texts(tree)).toContain(brand.dark.brand);
  });
  it('10. AppBar so desenha o carrinho quando recebe um, e conta o plural', () => {
    const empty = render(<AppBar back={null} cart={null} />);
    expect(empty.root.findAllByProps({ accessibilityLabel: 'Abrir o carrinho, vazio' })).toHaveLength(0);
    expect(texts(empty)).toContain('Porta a Porta');

    const one = render(<AppBar back={null} cart={{ count: 1, onPress: () => {} }} />);
    expect(one.root.findAllByProps({ accessibilityLabel: 'Abrir o carrinho, 1 item' }).length).toBeGreaterThan(0);

    let opened = 0;
    const two = render(
      <AppBar back={{ title: 'Lojas da vizinhanca', onPress: () => {} }} cart={{ count: 2, onPress: () => (opened += 1) }} />
    );
    const button = two.root.findAllByProps({ accessibilityLabel: 'Abrir o carrinho, 2 itens' })[0];
    act(() => button.props.onPress());
    expect(opened).toBe(1);

    // A seta de voltar nao depende do carrinho: a barra sem carrinho ainda sai.
    const back = render(<AppBar back={{ title: 'Avaliar pedido', onPress: () => {} }} cart={null} />);
    expect(back.root.findAllByProps({ accessibilityLabel: 'Voltar' }).length).toBeGreaterThan(0);
    expect(back.root.findAllByProps({ accessibilityLabel: 'Abrir o carrinho, vazio' })).toHaveLength(0);
  });
  // As abas sem barra põem `titleTop` acima do conteúdo para começar na mesma
  // altura da Vitrine, que tem barra. O valor sai da geometria da própria
  // barra -- se um dos dois lados mudar sozinho, as telas desalinham.
  it('11. titleTop e o recuo do titulo dentro da barra', () => {
    const bloco = (typeScale.store.lineHeight ?? 0) + (typeScale.meta.lineHeight ?? 0);

    expect(titleTop).toBe((appBarHeight - bloco) / 2);
    expect(titleTop).toBeGreaterThan(0);

    const bar = render(<AppBar back={null} cart={null} />);
    const alturas = styles(bar.root)
      .map((style) => style.height)
      .filter((altura) => typeof altura === 'number');

    expect(alturas).toContain(appBarHeight);
  });
});