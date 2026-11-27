// react-native ships this module as JavaScript without types, and the component
// test mocks it by its deep path because that is the module useColorScheme()
// really reads. Declaring it here keeps the test inside the typecheck instead
// of outside it.
declare module 'react-native/Libraries/Utilities/useColorScheme' {
  import type { ColorSchemeName } from 'react-native';

  export default function useColorScheme(): ColorSchemeName;
}
