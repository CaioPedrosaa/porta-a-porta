import React from 'react';
import { act, create } from 'react-test-renderer';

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

// The header is reached through the rendered tree instead of being extracted:
// fonts are reported as loaded and the state hook is replaced by a fixture.
jest.mock('expo-font', () => ({ useFonts: () => [true] }));
jest.mock('@expo-google-fonts/bricolage-grotesque', () => ({ BricolageGrotesque_600SemiBold: 'font' }));
jest.mock('@expo-google-fonts/inter', () => ({
  Inter_300Light: 'font',
  Inter_400Regular: 'font',
  Inter_500Medium: 'font',
  Inter_600SemiBold: 'font',
  Inter_700Bold: 'font',
}));
jest.mock('../data/useAppState', () => ({ useAppState: jest.fn() }));

import App from '../../App';
import { useAppState } from '../data/useAppState';
import type { AppState } from '../data/useAppState';
import type { Account } from '../database/session';
import { navigateToScreen, navigationRef } from '../navigation';
import { makeAppState } from '../screens/__tests__/fixture';

const conta: Account = {
  session: { usuarioId: 1, condominioId: 1 },
  nome: 'Morador Teste',
  email: 'morador@example.com',
  blocoUnidade: 'Bloco A, apto 101',
  tipo: 'COMPRADOR',
  status: 'CONFIRMADO',
  nomeCondominio: 'Condominio Teste',
};

let tree: ReturnType<typeof create> | null = null;

afterEach(() => {
  act(() => {
    tree?.unmount();
  });

  tree = null;
});

// The back map that used to live in App() is gone: the arrow is the
// navigator's own `goBack`, so what is asserted now is where the stack lands.
function pressBackFrom(screen: Parameters<typeof navigateToScreen>[0]): AppState {
  const app = makeAppState({ account: conta });

  (useAppState as jest.Mock).mockReturnValue(app);

  act(() => {
    tree = create(<App />);
  });

  act(() => {
    navigateToScreen(screen);
  });

  const back = tree!.root.findAll(
    (n) => n.props.accessibilityLabel === 'Voltar' && typeof n.props.onPress === 'function'
  )[0];

  act(() => {
    back.props.onPress();
  });

  return app;
}

describe('the back arrow of a stacked screen', () => {
  // The profile screen is the only door to the dashboard, so back from it
  // lands on the profile, not on a seller profile the user never visited.
  it('sellerDashboard goes back to profile and reloads nothing', () => {
    const app = pressBackFrom('sellerDashboard');

    expect(navigationRef.getCurrentRoute()?.name).toBe('Profile');
    expect(app.loadSellerOrders).not.toHaveBeenCalled();
    expect(app.loadSellerProducts).not.toHaveBeenCalled();
  });
});
