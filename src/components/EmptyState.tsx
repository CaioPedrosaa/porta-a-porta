import React from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { spacing, useTheme } from '../theme';
import { Button } from './Button';
import { Text } from './Text';

type Props = {
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  title: string;
  message?: string;
  /** The way out of the empty state, when there is one. */
  action?: { label: string; onPress: () => void };
};

export function EmptyState({ icon = 'cube-outline', title, message, action }: Props) {
  const theme = useTheme();

  return (
    <View
      style={{
        alignItems: 'center',
        gap: spacing.sm,
        paddingVertical: spacing.xxl,
        paddingHorizontal: spacing.xl,
      }}
    >
      <Ionicons name={icon} size={34} color={theme.colors.ink3} />
      <Text role="item" style={{ textAlign: 'center' }}>
        {title}
      </Text>
      {!!message && (
        <Text role="body" style={{ textAlign: 'center' }}>
          {message}
        </Text>
      )}
      {action && (
        <Button
          title={action.label}
          onPress={action.onPress}
          variant="ghost"
          size="sm"
          style={{ marginTop: spacing.xs, alignSelf: 'center' }}
        />
      )}
    </View>
  );
}
