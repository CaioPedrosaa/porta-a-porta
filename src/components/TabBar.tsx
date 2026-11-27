import React from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { radius, spacing, touchTarget, useTheme, weight } from '../theme';
import { hairlineWidth } from './hairline';
import { Text } from './Text';

export type Tab<K extends string> = {
  key: K;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  /** A count the tab carries, like the cart's. */
  badge?: number;
};

type Props<K extends string> = {
  tabs: Tab<K>[];
  /** null when the screen on top is not one of the tabs, so none lights up. */
  active: K | null;
  onSelect: (key: K) => void;
};

export function TabBar<K extends string>({ tabs, active, onSelect }: Props<K>) {
  const theme = useTheme();

  return (
    <View
      style={{
        flexDirection: 'row',
        backgroundColor: theme.colors.surface,
        borderTopWidth: hairlineWidth,
        borderTopColor: theme.colors.line,
        paddingTop: spacing.sm,
        paddingBottom: spacing.sm,
      }}
    >
      {tabs.map((tab) => {
        const on = tab.key === active;

        return (
          <Pressable
            key={tab.key}
            onPress={() => onSelect(tab.key)}
            accessibilityRole="tab"
            accessibilityLabel={
              tab.badge ? `${tab.label}, ${tab.badge} ${tab.badge === 1 ? 'item' : 'itens'}` : tab.label
            }
            accessibilityState={{ selected: on }}
            style={({ pressed }) => ({
              flex: 1,
              minHeight: touchTarget,
              alignItems: 'center',
              justifyContent: 'center',
              gap: 3,
              opacity: pressed ? 0.6 : 1,
            })}
          >
            <View>
              <Ionicons
                name={tab.icon}
                size={22}
                color={(on ? theme.brand : theme.colors.ink3) as string}
              />
              {!!tab.badge && (
                <View
                  style={{
                    position: 'absolute',
                    top: -4,
                    right: -10,
                    minWidth: 16,
                    paddingHorizontal: 4,
                    borderRadius: radius.pill,
                    backgroundColor: theme.brand,
                    alignItems: 'center',
                  }}
                >
                  <Text role="meta" tone="inkOn" style={{ fontSize: 10, ...weight(700) }}>
                    {tab.badge}
                  </Text>
                </View>
              )}
            </View>

            <Text role="meta" tone={on ? 'brand' : 'ink3'} style={{ fontSize: 11 }}>
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
