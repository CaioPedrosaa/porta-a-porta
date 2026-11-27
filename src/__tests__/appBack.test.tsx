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

// The back map lives inside App() and dies with the navigator migration, so it
// is reached through the rendered header instead of being extracted: fonts are
// reported as loaded and the state hook is replaced by a fixture.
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

function pressBack(screen: AppState['screen']) {
  const app = makeAppState({ screen, account: conta });
  (useAppState as jest.Mock).mockReturnValue(app);
  let tree!: ReturnType<typeof create>;
  act(() => {
    tree = create(<App />);
  });
  const back = tree.root.findAll((n) => n.props.accessibilityLabel === 'Voltar' && typeof n.props.onPress === 'function')[0];
  act(() => {
    back.props.onPress();
  });

  return app;
}

describe('back map in App', () => {
  // The profile screen is the only door to the dashboard, so back from it
  // lands on the profile, not on a seller profile the user never visited.
  it('sellerDashboard goes back to profile and reloads nothing', () => {
    const app = pressBack('sellerDashboard');

    expect(app.setScreen).toHaveBeenCalledTimes(1);
    expect(app.setScreen).toHaveBeenCalledWith('profile');
    expect(app.loadSellerOrders).not.toHaveBeenCalled();
    expect(app.loadSellerProducts).not.toHaveBeenCalled();
  });
});
