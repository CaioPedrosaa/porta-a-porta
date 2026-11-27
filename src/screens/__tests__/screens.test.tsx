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

import { InviteScreen, LoginScreen, SignupScreen, WaitingScreen } from '..';
import type { Account } from '../../database/session';
import { makeAppState } from './fixture';

function render(node: React.ReactElement) {
  let tree!: ReturnType<typeof create>;
  act(() => {
    tree = create(node);
  });

  return tree;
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
    const tree = render(<InviteScreen app={makeAppState({ screen: 'invite' })} />);

    expect(tree.toJSON()).not.toBeNull();
  });

  it('SignupScreen', () => {
    const tree = render(<SignupScreen app={makeAppState({ screen: 'signup' })} />);

    expect(tree.toJSON()).not.toBeNull();
  });

  it('WaitingScreen, awaiting confirmation', () => {
    const tree = render(
      <WaitingScreen app={makeAppState({ screen: 'pending', account: account('PENDENTE') })} />,
    );

    expect(tree.toJSON()).not.toBeNull();
  });

  it('WaitingScreen, refused', () => {
    const tree = render(
      <WaitingScreen app={makeAppState({ screen: 'pending', account: account('RECUSADO') })} />,
    );

    expect(tree.toJSON()).not.toBeNull();
  });

  it('WaitingScreen renders nothing without an account', () => {
    const tree = render(<WaitingScreen app={makeAppState({ screen: 'pending' })} />);

    expect(tree.toJSON()).toBeNull();
  });
});
