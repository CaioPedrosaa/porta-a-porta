import {
  CommonActions,
  createNavigationContainerRef,
  type ParamListBase,
} from '@react-navigation/native';

import type { Screen } from '../data/types';

/** As quatro abas, pelas chaves que a `TabBar` já usava. */
export type TabKey = 'home' | 'orders' | 'chat' | 'profile';

// The navigation decision still lives with the data: `useAppState` loads a
// store and opens it in the same function, and splitting that apart is a
// separate job from putting the navigator in. So the hook keeps saying
// `setScreen('store')` and this ref is who answers -- the screens stay free of
// `useNavigation`, which is what lets their tests run without a provider.
// `ParamListBase` and not a param list of our own: this one ref serves the two
// trees that never exist at the same time, the authentication stack and the
// tabs, and the route names are checked by `TARGETS` below.
export const navigationRef = createNavigationContainerRef<ParamListBase>();

// Which route each key of the old `Screen` union means now. A key with a tab
// is nested: the tab is focused first and its stack navigates inside.
type Target = { tab: TabKey; route: string } | { route: string };

// `pending` and `cart` are missing on purpose. The waiting screen is not a
// route -- it is what the tree renders while the account is unconfirmed -- and
// the cart is a sheet, not a destination.
const TARGETS: Partial<Record<Screen, Target>> = {
  login: { route: 'Login' },
  invite: { route: 'Invite' },
  signup: { route: 'Signup' },

  home: { tab: 'home', route: 'Home' },
  store: { tab: 'home', route: 'Store' },

  orders: { tab: 'orders', route: 'Orders' },
  review: { tab: 'orders', route: 'Review' },

  chat: { tab: 'chat', route: 'Chat' },
  conversation: { tab: 'chat', route: 'Conversation' },

  profile: { tab: 'profile', route: 'Profile' },
  residents: { tab: 'profile', route: 'Residents' },
  sellerProfile: { tab: 'profile', route: 'SellerProfile' },
  sellerDashboard: { tab: 'profile', route: 'SellerDashboard' },
  sellerProductForm: { tab: 'profile', route: 'SellerProductForm' },
};

// The action is dispatched instead of calling the typed `navigate` helper: one
// ref serves two trees (the authentication stack and the tabs), and the action
// is the only form that does not need a param list covering both.
//
// `initial: false` is what makes the back arrow have somewhere to go. Without
// it, a nested navigate leaves the tab's stack holding the target alone, and
// going back from the dashboard would leave the Perfil tab altogether instead
// of landing on the profile.
export function navigateToScreen(screen: Screen): void {
  const target = TARGETS[screen];

  if (!target || !navigationRef.isReady()) return;

  navigationRef.dispatch(
    'tab' in target
      ? CommonActions.navigate(target.tab, { screen: target.route, initial: false })
      : CommonActions.navigate(target.route)
  );
}
