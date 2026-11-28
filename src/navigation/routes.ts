import { CommonActions, createNavigationContainerRef } from '@react-navigation/native';

import type { Screen } from '../data/types';

/** The four tabs, by the keys the `TabBar` already used. */
export type TabKey = 'home' | 'orders' | 'chat' | 'profile';

// What the container itself holds: the four tabs, or -- when there is no
// session -- the three screens of the authentication stack. The two trees never
// exist at the same time, so one list covers both. The nested params are left
// as `object` because the tab's own stack is who reads them; the names of the
// routes inside each tab live in `RootNavigator`, and `TARGETS` below is what
// keeps this module honest about them.
type RootParamList = {
  Login: undefined;
  Invite: undefined;
  Signup: undefined;
  home: object | undefined;
  orders: object | undefined;
  chat: object | undefined;
  profile: object | undefined;
};

// The navigation decision still lives with the data: `useAppState` loads a
// store and opens it in the same function, and splitting that apart is a
// separate job from putting the navigator in. So the hook calls
// `navigateToScreen` and this ref is who answers -- the screens stay free of
// `useNavigation`, which is what lets their tests run without a provider.
//
// The list is `RootParamList` and not `ParamListBase`: with the base, every
// string was a route name, so `navigationRef.navigate('Store')` compiled and
// landed on the route with no param at all. It does not compile any more.
// `navigate('home', { screen: 'Store' })` still does -- the nested param is not
// checked here -- which is why the three routes that take a param read it with
// `?.`.
export const navigationRef = createNavigationContainerRef<RootParamList>();

// Which route each key of the old `Screen` union means now. A key with a tab
// is nested: the tab is focused first and its stack navigates inside.
type Target = { tab: TabKey; route: string } | { route: string };

// `pending` and `cart` are missing on purpose. The waiting screen is not a
// route -- it is what the tree renders while the account is unconfirmed -- and
// the cart is a sheet, not a destination.
const TARGETS = {
  login: { route: 'Login' },
  invite: { route: 'Invite' },
  signup: { route: 'Signup' },

  home: { tab: 'home', route: 'Home' },
  store: { tab: 'home', route: 'Store' },
  // A revisão é da aba Vitrine porque é de lá que se compra: voltar dela cai
  // na vitrine ou na loja de onde o carrinho foi montado.
  checkout: { tab: 'home', route: 'Checkout' },

  orders: { tab: 'orders', route: 'Orders' },
  review: { tab: 'orders', route: 'Review' },

  chat: { tab: 'chat', route: 'Chat' },
  conversation: { tab: 'chat', route: 'Conversation' },

  profile: { tab: 'profile', route: 'Profile' },
  residents: { tab: 'profile', route: 'Residents' },
  sellerProfile: { tab: 'profile', route: 'SellerProfile' },
  sellerDashboard: { tab: 'profile', route: 'SellerDashboard' },
  sellerProductForm: { tab: 'profile', route: 'SellerProductForm' },
} satisfies Partial<Record<Screen, Target>>;

// Every key anyone can ask for, and only those: `cart` and `pending` are not
// in `TARGETS`, so `navigateToScreen('cart')` fails to compile instead of
// doing nothing.
export type RoutableScreen = keyof typeof TARGETS;

// Which identity each route needs to be asked for. The param carries who the
// route is about and nothing else: the payload the screen draws stays in the
// state (`selectedStore`, `reviewOrder`, `selectedChat`), because the seller's
// conversation is built from a received order and never exists in `chats`, so a
// lookup by id would come back empty on that path. What the param buys is the
// route being addressable, and the screen being able to tell that the payload
// beside it is about some other store, order or conversation.
export type ScreenParams = {
  store: { lojaId: number };
  review: { pedidoId: number };
  conversation: { pedidoId: number };
};

/** Every route that is asked for by name alone. */
export type ParamlessScreen = Exclude<RoutableScreen, keyof ScreenParams>;

// The action is dispatched instead of calling the typed `navigate` helper: one
// ref serves two trees (the authentication stack and the tabs), and the action
// is the only form that does not need a param list covering both.
//
// The two flags on the nested params are both load-bearing, in opposite
// directions:
//
// - `initial: false` is what makes the back arrow have somewhere to go the
//   first time a tab is entered. Without it the tab's stack holds the target
//   alone, and going back from the dashboard leaves the Perfil tab entirely
//   instead of landing on the profile.
// - `pop: true` is what keeps a destination that is already in the stack from
//   being pushed a second time. React Navigation 7 changed `navigate`: it no
//   longer walks back to an existing entry, it pushes a copy, and `pop` is the
//   flag that asks for the old behaviour (`StackRouter.tsx:391` and `:425`).
//   Without it, saving a product left `SellerProductForm` in the stack under
//   `SellerProfile`, so the form's cleanup never ran and the next "Novo
//   produto" opened with the last one's text -- and "Ver as lojas" left the
//   showcase stacked as `[Home, Store, Home]`.
//
// The router makes the push-or-return decision itself, from its own state. Doing
// it here would mean reading the stack before every navigation and keeping a
// second copy of what the navigator already knows.
export function navigateToScreen(screen: ParamlessScreen): void;
export function navigateToScreen<S extends keyof ScreenParams & RoutableScreen>(
  screen: S,
  params: ScreenParams[S]
): void;
export function navigateToScreen(screen: RoutableScreen, params?: object): void {
  const target = TARGETS[screen];

  if (!navigationRef.isReady()) {
    // No path through the app lands here today -- whoever navigates already has
    // the tree mounted -- but a silent drop is an invisible bug. The route name
    // and nothing else: Rule 9 holds for development logs too.
    if (__DEV__) {
      console.warn(
        `[navigation] "${screen}" foi pedido antes de o navegador estar pronto e nada aconteceu.`
      );
    }

    return;
  }

  navigationRef.dispatch(
    'tab' in target
      ? // The nested form: `params` is what the tab hands down to the route it
        // opens, while `screen`, `initial` and `pop` are read by the tab's own
        // navigator (`useNavigationBuilder.tsx:736`).
        CommonActions.navigate(target.tab, {
          screen: target.route,
          params,
          initial: false,
          pop: true,
        })
      : CommonActions.navigate(target.route, params)
  );
}
