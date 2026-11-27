import React from 'react';
import { ActivityIndicator, View, type StyleProp, type ViewStyle } from 'react-native';

import { hairlineWidth } from './hairline';
import { spacing, useTheme } from '../theme';
import { Text } from './Text';

type Props = {
  children?: React.ReactNode;
  /** Lists get an eighth state on top of the seven: empty (DESIGN.md section 9.4). */
  loading?: boolean;
  error?: string | null;
  empty?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
};

// The list is the default structure; a card is the exception and needs a
// reason (DESIGN.md section 4). Edge to edge, surface background, a hairline
// above and below -- never a border and a shadow on the same box.
export function List({ children, loading, error, empty, style }: Props) {
  const theme = useTheme();
  const rows = React.Children.toArray(children);

  const frame: StyleProp<ViewStyle> = [
    {
      backgroundColor: theme.colors.surface,
      borderTopWidth: hairlineWidth,
      borderBottomWidth: hairlineWidth,
      borderColor: theme.colors.line,
    },
    style,
  ];

  if (loading) {
    return (
      <View style={[frame, { paddingVertical: spacing.xxl, alignItems: 'center' }]}>
        <ActivityIndicator color={theme.brand} />
      </View>
    );
  }

  if (error) {
    return (
      <View style={[frame, { padding: spacing.lg, flexDirection: 'row', gap: spacing.sm }]}>
        <Text role="body" tone="stop">
          {error}
        </Text>
      </View>
    );
  }

  if (!rows.length) {
    return empty ? <View style={frame}>{empty}</View> : null;
  }

  return <View style={frame}>{rows}</View>;
}
