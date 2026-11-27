import { StyleSheet } from 'react-native';

import { hairline } from '../theme';

/** One device pixel where the screen allows it, never thinner than the token. */
export const hairlineWidth = Math.min(hairline, StyleSheet.hairlineWidth) || hairline;
