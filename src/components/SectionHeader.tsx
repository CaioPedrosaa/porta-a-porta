import React from 'react';
import { Pressable, View } from 'react-native';

import { spacing, touchTarget } from '../theme';
import { Text } from './Text';

type Props = {
  title: string;
  /** Optional trailing control -- "Ver tudo", a filter, a count. */
  action?: { label: string; onPress: () => void; disabled?: boolean };
};

export function SectionHeader({ title, action }: Props) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: spacing.lg,
        marginTop: spacing.xl,
        marginBottom: spacing.sm,
      }}
    >
      <Text role="sec">{title}</Text>

      {action && (
        <Pressable
          onPress={action.onPress}
          disabled={action.disabled}
          accessibilityRole="button"
          accessibilityLabel={action.label}
          accessibilityState={{ disabled: !!action.disabled }}
          hitSlop={spacing.md}
          style={({ pressed }) => ({
            minHeight: touchTarget,
            justifyContent: 'center',
            opacity: action.disabled ? 0.4 : pressed ? 0.6 : 1,
          })}
        >
          <Text role="meta" tone="brand" style={{ fontWeight: '600' }}>
            {action.label}
          </Text>
        </Pressable>
      )}
    </View>
  );
}
