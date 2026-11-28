// The barrel is for whoever renders the tree: `App.tsx` and the tests. The
// data layer imports `./routes` directly on purpose -- see the note on that
// import in `src/data/useAppState.ts`.
export { RootNavigator } from './RootNavigator';
export {
  navigateToScreen,
  navigationRef,
  type ParamlessScreen,
  type RoutableScreen,
  type ScreenParams,
  type TabKey,
} from './routes';
