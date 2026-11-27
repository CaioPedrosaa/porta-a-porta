import React from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { radius, spacing, useTheme } from '../theme';
import { Text } from './Text';

export function Metric({
  title,
  value,
  icon,
}: {
  title: string;
  value: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
}) {
  const t = useTheme();

  return (
    <View
      style={{
        flex: 1,
        minWidth: 0,
        minHeight: 108,
        gap: spacing.xs,
        padding: spacing.md,
        borderRadius: radius.md,
        backgroundColor: t.colors.surface3,
        justifyContent: 'space-between',
      }}
    >
      <Text role="meta" numberOfLines={2}>
        {title}
      </Text>

      <Text role="price" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
        {value}
      </Text>

      <Ionicons name={icon} size={20} color={t.colors.ink3 as string} />
    </View>
  );
}
