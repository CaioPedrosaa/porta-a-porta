import React from 'react';
import { View } from 'react-native';
import {
  CommonActions,
  DarkTheme,
  DefaultTheme,
  NavigationContainer,
  StackActions,
  type NavigationState,
  type NavigatorScreenParams,
  type PartialState,
  type Theme as NavigationTheme,
} from '@react-navigation/native';
import { createBottomTabNavigator, type BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { AppBar, TabBar, type Tab } from '../components';
import type { Product } from '../data/types';
import type { AppState } from '../data/useAppState';
import type { Account } from '../database/session';
import { toneColor, useTheme, type Theme } from '../theme';
import {
  ChatScreen,
  ConversationScreen,
  HomeScreen,
  InviteScreen,
  LoginScreen,
  OrdersScreen,
  ProfileScreen,
  ResidentsScreen,
  ReviewScreen,
  SellerDashboardScreen,
  SellerProductFormScreen,
  SellerProfileScreen,
  SignupScreen,
  StoreScreen,
  WaitingScreen,
} from '../screens';
import { navigateToScreen, navigationRef, type ScreenParams, type TabKey } from './routes';

// Four fixed tabs, and the cart is not one of them: it is a momentary
// destination -- you come in, check and leave -- so it lives in the header as a
// sheet, and the tab that frees up goes to Mensagens, which is a place you come
// back to (DESIGN.md section 5).
const TABS: Tab<TabKey>[] = [
  { key: 'home', icon: 'storefront-outline', label: 'Vitrine' },
  { key: 'orders', icon: 'receipt-outline', label: 'Pedidos' },
  { key: 'chat', icon: 'chatbubble-ellipses-outline', label: 'Mensagens' },
  { key: 'profile', icon: 'person-outline', label: 'Perfil' },
];

// The conversation is the only screen with no tab bar -- confirmed in the
// simulator: it opens with the back AppBar on top and the message field at the
// bottom, and nothing else. Every other stacked screen (store, review,
// residents, seller profile, dashboard, product form) keeps the bar visible.
// Since the `tabBar` is ours, nobody reads the bottom-tabs `tabBarStyle`: the
// list is declared here, by route, and the bar below is who consults it.
const ROUTES_WITHOUT_TAB_BAR: readonly string[] = ['Conversation'];

type AuthParamList = {
  Login: undefined;
  Invite: undefined;
  Signup: undefined;
};

// The three routes that are about something carry its identity in the param,
// and read the payload off the state -- see `ScreenParams` in `routes.ts` for
// why the payload is not fetched by the id.
type HomeParamList = {
  Home: undefined;
  Store: ScreenParams['store'];
};

type OrdersParamList = {
  Orders: undefined;
  Review: ScreenParams['review'];
};

type ChatParamList = {
  Chat: undefined;
  Conversation: ScreenParams['conversation'];
};

type ProfileParamList = {
  Profile: undefined;
  Residents: undefined;
  SellerProfile: undefined;
  SellerDashboard: undefined;
  SellerProductForm: undefined;
};

type TabParamList = {
  home: NavigatorScreenParams<HomeParamList> | undefined;
  orders: NavigatorScreenParams<OrdersParamList> | undefined;
  chat: NavigatorScreenParams<ChatParamList> | undefined;
  profile: NavigatorScreenParams<ProfileParamList> | undefined;
};

const AuthStack = createNativeStackNavigator<AuthParamList>();
const HomeStack = createNativeStackNavigator<HomeParamList>();
const OrdersStack = createNativeStackNavigator<OrdersParamList>();
const ChatStack = createNativeStackNavigator<ChatParamList>();
const ProfileStack = createNativeStackNavigator<ProfileParamList>();
const Tabs = createBottomTabNavigator<TabParamList>();

// The AppBar is the app's only top bar (DESIGN.md), so the navigator's own
// header never shows.
const HIDDEN_HEADER = { headerShown: false } as const;

// The back titles came verbatim from the `back` map in `App.tsx`, which this
// navigator replaced when it was first built, and they are inconsistent with
// each other: `Store` says "Lojas da vizinhança", which is where the chevron
// goes, while `Residents` says "Moradores", which is the screen you are on. Not
// normalised here -- changing visible text is a product decision.

// The container paints a background, and with no `theme` it paints it with
// `DefaultTheme`'s fixed grey, which does not listen to `useColorScheme`: in
// dark that gave white text on light grey (Rule 5 and Rule 7). Every colour
// here comes from `src/theme/`.
//
// The `theme` is what fixes it, and not a `contentStyle` on the screens,
// because the container's `colors.background` is read in three different places
// of the native-stack: the screen's default `contentStyle`
// (`NativeStackView.native.tsx:497`), the `nativeContainerStyle`, which is what
// shows *during* the push (`:607`), and `@react-navigation/elements`'
// `<Background>` (`Background.tsx:21`), which sits behind the safe areas. A
// `contentStyle` would cover only the first.
//
// The cast is there because the chrome tokens are `PlatformColor` -- opaque
// objects, not strings -- while react-navigation types `Theme['colors']` as
// `string`. At runtime the values only ever reach a style's `backgroundColor`,
// which accepts `OpaqueColorValue`. The alternative would be hex, which Rule 4
// forbids.
function toNavigationTheme(theme: Theme): NavigationTheme {
  const base = theme.scheme === 'dark' ? DarkTheme : DefaultTheme;
  const tone = (name: Parameters<typeof toneColor>[1]) =>
    toneColor(theme, name) as unknown as string;

  return {
    ...base,
    dark: theme.scheme === 'dark',
    colors: {
      ...base.colors,
      background: tone('surface2'),
      card: tone('surface'),
      text: tone('ink'),
      border: tone('line'),
      primary: tone('brand'),
    },
  };
}

function topRouteName(
  state: NavigationState | PartialState<NavigationState> | undefined
): string | undefined {
  if (!state || !state.routes.length) return undefined;

  return state.routes[state.index ?? state.routes.length - 1]?.name;
}

// Runs `onExit` when the route leaves the stack, whichever way it left: the
// chevron, the iOS swipe, the Android back button, or a sign-out that unmounts
// the whole tree. Hanging the cleanup on the chevron's `onPress` -- where the
// old `back` map kept it -- would leave the product form filled after a
// swipe-back, and the next "Novo produto" would open with the last one's text.
function OnExit({ onExit, children }: { onExit: () => void; children: React.ReactNode }) {
  const latest = React.useRef(onExit);

  latest.current = onExit;

  React.useEffect(() => () => latest.current(), []);

  return <>{children}</>;
}

// Every stacked screen wears the same bar: chevron, title and cart. The
// chevron is the navigator's `goBack`, so that it, the gesture and the Android
// button all take the same way out.
function Stacked({
  title,
  onBack,
  cartCount,
  onCart,
  children,
}: {
  title: string;
  onBack: () => void;
  cartCount: number;
  onCart: () => void;
  children: React.ReactNode;
}) {
  return (
    <View style={{ flex: 1 }}>
      <AppBar back={{ title, onPress: onBack }} cart={{ count: cartCount, onPress: onCart }} />
      {children}
    </View>
  );
}

// Our own tab bar, wired to the navigator: the lit tab is the focused one, and
// touching a tab that is already focused takes its stack back to the root --
// which is what the state-driven navigation did, because it had no stack to
// preserve in the first place.
function AppTabBar({
  state,
  navigation,
  onReenter,
}: BottomTabBarProps & { onReenter: (tab: TabKey) => void }) {
  const focused = state.routes[state.index];
  const top = topRouteName(focused.state);

  if (top && ROUTES_WITHOUT_TAB_BAR.includes(top)) return null;

  return (
    <TabBar
      tabs={TABS}
      active={focused.name as TabKey}
      onSelect={(key) => {
        const route = state.routes.find((item) => item.name === key);

        if (!route) return;

        const event = navigation.emit({
          type: 'tabPress',
          target: route.key,
          canPreventDefault: true,
        });

        if (event.defaultPrevented) return;

        if (route.key === focused.key) {
          // `popToTop` is aimed at the tab's own stack, by key. The key is
          // missing until that stack has rendered once, and an action with no
          // target bubbles with nobody to handle it -- a no-op that looks like
          // a dispatch.
          const stack = route.state?.key;
          const deep = (route.state?.index ?? 0) > 0;

          // Two answers to a touch on the tab that is already lit, and they
          // have to coexist: the stack goes back to its root, and the root
          // reloads. Popping is what hands the root its `focus` back, and the
          // focus listener is who reloads -- so for a deep stack the pop
          // covers both. A stack already at its root (or with no state yet,
          // which has not left its initial route either) has nothing to pop
          // and emits no `focus`, so the re-entry is announced instead.
          if (stack && deep) {
            navigation.dispatch({ ...StackActions.popToTop(), target: stack });
          } else {
            onReenter(key);
          }

          return;
        }

        navigation.dispatch({ ...CommonActions.navigate(key), target: state.key });
      }}
    />
  );
}

type TreeProps = {
  app: AppState;
  onOpenCart: () => void;
  onPickItem: (product: Product) => void;
};

function HomeTab({ app, onOpenCart, onPickItem }: TreeProps) {
  return (
    <HomeStack.Navigator screenOptions={HIDDEN_HEADER}>
      {/* The showcase is the only tab root with a bar: it is the one the cart
          has to be within reach of. On the others the screen's own title
          already says where you are, and a bar repeating it only steals
          height. */}
      <HomeStack.Screen name="Home">
        {() => (
          <View style={{ flex: 1 }}>
            <AppBar back={null} cart={{ count: app.cart.length, onPress: onOpenCart }} />
            <HomeScreen app={app} />
          </View>
        )}
      </HomeStack.Screen>

      {/* The bar sits outside the data's `if`: a route with nothing to show
          still has to have the chevron, or the person is stuck on a blank
          screen with only the system gesture to get out. The empty body is the
          minimum here -- a drawn empty state is another conversation. */}
      <HomeStack.Screen name="Store">
        {({ navigation, route }) => {
          // The param says which store this route is; the state says which one
          // was loaded. They disagree while the next store's menu is still on
          // its way, and whenever a stale store is left behind -- and drawing
          // the wrong neighbour's menu is worse than drawing nothing, because
          // the prices and the item sheet would be somebody else's.
          // `route.params` is read with `?.` because the route can still be
          // reached without one: the nested form of the navigate action is not
          // type-checked (see `navigationRef` in `routes.ts`). Reading a
          // missing param as a plain property throws in render, and a throw in
          // render takes the whole container down -- not one screen. An absent
          // param lands on the same "no payload" path a mismatched one does.
          const store =
            app.selectedStore?.id === route.params?.lojaId ? app.selectedStore : null;

          return (
            <Stacked
              title="Lojas da vizinhança"
              onBack={() => navigation.goBack()}
              cartCount={app.cart.length}
              onCart={onOpenCart}
            >
              {store ? (
                <StoreScreen
                  app={app}
                  store={store}
                  onPickItem={onPickItem}
                  onOpenCart={onOpenCart}
                />
              ) : null}
            </Stacked>
          );
        }}
      </HomeStack.Screen>
    </HomeStack.Navigator>
  );
}

function OrdersTab({ app, onOpenCart }: TreeProps) {
  return (
    <OrdersStack.Navigator screenOptions={HIDDEN_HEADER}>
      {/* "Ver a vitrine" crosses to another tab, which this stack's own
          `navigation` cannot do -- that jump is what `navigateToScreen` is
          for. */}
      <OrdersStack.Screen name="Orders">
        {() => <OrdersScreen app={app} onShowcase={() => navigateToScreen('home')} />}
      </OrdersStack.Screen>

      <OrdersStack.Screen name="Review">
        {({ navigation, route }) => {
          // Same revalidation as the store: a review form bound to the order
          // the route names, never to the one left in the state. Sending a
          // rating against another neighbour's order is not recoverable.
          const order =
            app.reviewOrder?.id === route.params?.pedidoId ? app.reviewOrder : null;

          return (
            <Stacked
              title="Avaliar pedido"
              onBack={() => navigation.goBack()}
              cartCount={app.cart.length}
              onCart={onOpenCart}
            >
              {order ? <ReviewScreen app={app} order={order} /> : null}
            </Stacked>
          );
        }}
      </OrdersStack.Screen>
    </OrdersStack.Navigator>
  );
}

function ChatTab({ app, onOpenCart }: TreeProps) {
  return (
    <ChatStack.Navigator screenOptions={HIDDEN_HEADER}>
      {/* The conversation list reloads when it is focused, and the listener
          lives here and not inside the screen: a `ChatScreen` with no
          `useFocusEffect` is what keeps its own tests running without a
          navigation provider. There used to be two doors to this screen and
          only one reloaded; the tab is the one that is left. */}
      <ChatStack.Screen name="Chat" listeners={{ focus: () => void app.loadChats() }}>
        {() => <ChatScreen app={app} />}
      </ChatStack.Screen>

      <ChatStack.Screen name="Conversation">
        {({ navigation, route }) => {
          // The messages and the message field both go to
          // `selectedChat.pedidoId`, so a stale chat here would show one
          // conversation under another one's name and send the next message to
          // the wrong order. The title comes from the revalidated chat too.
          const chat =
            app.selectedChat?.pedidoId === route.params?.pedidoId ? app.selectedChat : null;

          return (
            <Stacked
              // Without a revalidated chat there is no name to show, and an
              // empty chevron is a bar that says nothing. It falls back to
              // where the chevron goes, which is how `Store` reads its title
              // too.
              title={chat?.name ?? 'Mensagens'}
              onBack={() => navigation.goBack()}
              cartCount={app.cart.length}
              onCart={onOpenCart}
            >
              {chat ? <ConversationScreen app={app} /> : null}
            </Stacked>
          );
        }}
      </ChatStack.Screen>
    </ChatStack.Navigator>
  );
}

function ProfileTab({ app, account, onOpenCart }: TreeProps & { account: Account }) {
  return (
    <ProfileStack.Navigator screenOptions={HIDDEN_HEADER}>
      <ProfileStack.Screen name="Profile">
        {({ navigation }) => (
          <ProfileScreen
            app={app}
            account={account}
            onSellerProfile={() => navigation.navigate('SellerProfile')}
            onSellerDashboard={() => navigation.navigate('SellerDashboard')}
          />
        )}
      </ProfileStack.Screen>

      <ProfileStack.Screen name="Residents">
        {({ navigation }) => (
          <Stacked
            title="Moradores"
            onBack={() => navigation.goBack()}
            cartCount={app.cart.length}
            onCart={onOpenCart}
          >
            <ResidentsScreen app={app} account={account} />
          </Stacked>
        )}
      </ProfileStack.Screen>

      <ProfileStack.Screen name="SellerProfile">
        {({ navigation }) => (
          <Stacked
            title="Perfil do vendedor"
            onBack={() => navigation.goBack()}
            cartCount={app.cart.length}
            onCart={onOpenCart}
          >
            <SellerProfileScreen
              app={app}
              account={account}
              onProductForm={() => navigation.navigate('SellerProductForm')}
            />
          </Stacked>
        )}
      </ProfileStack.Screen>

      <ProfileStack.Screen name="SellerDashboard">
        {({ navigation }) => (
          <Stacked
            title="Dashboard de vendas"
            onBack={() => navigation.goBack()}
            cartCount={app.cart.length}
            onCart={onOpenCart}
          >
            <SellerDashboardScreen app={app} account={account} />
          </Stacked>
        )}
      </ProfileStack.Screen>

      <ProfileStack.Screen name="SellerProductForm">
        {({ navigation }) => (
          <OnExit onExit={() => clearProductForm(app)}>
            <Stacked
              title={app.editingProductId !== null ? 'Editar produto' : 'Novo produto'}
              onBack={() => navigation.goBack()}
              cartCount={app.cart.length}
              onCart={onOpenCart}
            >
              <SellerProductFormScreen app={app} />
            </Stacked>
          </OnExit>
        )}
      </ProfileStack.Screen>
    </ProfileStack.Navigator>
  );
}

function clearProductForm(app: AppState): void {
  app.setProductTitle('');
  app.setProductDescription('');
  app.setProductPrice('');
  app.setProductImage('');
  app.setEditingProductId(null);
}

// The session decides which app exists. Nobody reaches the showcase without
// one, and whoever the síndico has not confirmed yet reaches the waiting
// screen and nothing else (P1 items 4.2 and 4.5) -- without a navigator,
// because there is nowhere to go from there.
export function RootNavigator({ app, onOpenCart, onPickItem }: TreeProps) {
  const { account } = app;
  const theme = useTheme();

  if (account && account.status !== 'CONFIRMADO') return <WaitingScreen app={app} />;

  // Touching the lit tab while its root is already on screen emits no `focus`,
  // so the one root that reloads on focus has to be told. Mensagens is that
  // root; the others load from the row that opens them.
  const onReenter = (tab: TabKey) => {
    if (tab === 'chat') void app.loadChats();
  };

  return (
    <NavigationContainer ref={navigationRef} theme={toNavigationTheme(theme)}>
      {account ? (
        <Tabs.Navigator
          screenOptions={HIDDEN_HEADER}
          tabBar={(props) => <AppTabBar {...props} onReenter={onReenter} />}
        >
          <Tabs.Screen name="home">
            {() => <HomeTab app={app} onOpenCart={onOpenCart} onPickItem={onPickItem} />}
          </Tabs.Screen>

          <Tabs.Screen name="orders">
            {() => <OrdersTab app={app} onOpenCart={onOpenCart} onPickItem={onPickItem} />}
          </Tabs.Screen>

          <Tabs.Screen name="chat">
            {() => <ChatTab app={app} onOpenCart={onOpenCart} onPickItem={onPickItem} />}
          </Tabs.Screen>

          <Tabs.Screen name="profile">
            {() => (
              <ProfileTab
                app={app}
                account={account}
                onOpenCart={onOpenCart}
                onPickItem={onPickItem}
              />
            )}
          </Tabs.Screen>
        </Tabs.Navigator>
      ) : (
        <AuthStack.Navigator screenOptions={HIDDEN_HEADER}>
          <AuthStack.Screen name="Login">{() => <LoginScreen app={app} />}</AuthStack.Screen>
          {/* The "back" of the two entrance screens is the stack's own
              `goBack`: the invite goes back to the login and the signup to the
              invite, which is exactly where each was opened from. */}
          <AuthStack.Screen name="Invite">
            {({ navigation }) => <InviteScreen app={app} onBack={() => navigation.goBack()} />}
          </AuthStack.Screen>
          <AuthStack.Screen name="Signup">
            {({ navigation }) => <SignupScreen app={app} onBack={() => navigation.goBack()} />}
          </AuthStack.Screen>
        </AuthStack.Navigator>
      )}
    </NavigationContainer>
  );
}
