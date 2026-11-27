import React from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { indent, spacing, touchTarget, useTheme } from '../theme';
import { hairlineWidth } from './hairline';
import { Text } from './Text';

type Props = {
  title: string;
  subtitle?: string;
  meta?: string;
  /** Avatar, thumbnail or store logo. `lead` has to match it, or the separator lies. */
  left?: React.ReactNode;
  lead?: keyof typeof indent;
  /** Price, pill, chevron -- whatever closes the row. */
  right?: React.ReactNode;
  /**
   * Uma faixa de largura inteira sob a linha, dentro da mesma célula. É onde
   * vão as ações: dentro da coluna do meio elas disputam espaço com o texto e
   * quebram linha, aqui elas têm a largura da tela.
   */
  footer?: React.ReactNode;
  onPress?: () => void;
  disabled?: boolean;
  /** A row that is the current choice, not a row that is merely pressed. */
  selected?: boolean;
  /** The last row of a list draws no separator (DESIGN.md section 4). */
  last?: boolean;
  chevron?: boolean;
  accessibilityLabel?: string;
  children?: React.ReactNode;
};

// Separator pushed in to where the text starts, never under the avatar or the
// logo: 18 / 71 / 77 / 83 px by what opens the row (DESIGN.md section 4).
export function ListRow({
  title,
  subtitle,
  meta,
  left,
  lead = left ? 'avatar' : 'text',
  right,
  footer,
  onPress,
  disabled,
  selected,
  last,
  chevron,
  accessibilityLabel,
  children,
}: Props) {
  const theme = useTheme();

  const body = (pressed: boolean) => (
    <View style={{ backgroundColor: pressed ? theme.colors.surface3 : 'transparent' }}>
      <View
        style={{
          minHeight: touchTarget + spacing.sm,
          paddingHorizontal: spacing.lg,
          paddingVertical: spacing.md,
          flexDirection: 'row',
          // A row that carries extra content below the text aligns to the top,
          // or the avatar floats in the middle of it.
          alignItems: children ? 'flex-start' : 'center',
          gap: spacing.md,
          opacity: disabled ? 0.4 : 1,
        }}
      >
        {left}

        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <Text role="item" tone={selected ? 'brand' : 'ink'} numberOfLines={2}>
            {title}
          </Text>
          {!!subtitle && (
            <Text role="body" numberOfLines={2}>
              {subtitle}
            </Text>
          )}
          {!!meta && <Text role="meta">{meta}</Text>}
          {children}
        </View>

        {right}
        {chevron && <Ionicons name="chevron-forward" size={18} color={theme.colors.ink3} />}
      </View>

      {!!footer && (
        <View style={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.md }}>{footer}</View>
      )}

      {!last && (
        <View
          style={{
            marginLeft: indent[lead],
            height: hairlineWidth,
            backgroundColor: theme.colors.line,
          }}
        />
      )}
    </View>
  );

  if (!onPress) return body(false);

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: !!disabled, selected: !!selected }}
    >
      {({ pressed }) => body(pressed)}
    </Pressable>
  );
}
