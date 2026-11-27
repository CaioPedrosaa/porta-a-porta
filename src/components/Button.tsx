import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  View,
  type ColorValue,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { radius, spacing, toneColor, touchTarget, useTheme, weight, type Tone } from '../theme';
import { Text } from './Text';

type Props = {
  title: string;
  onPress: () => void;
  /** `danger` is the destructive one: desativar, cancelar, sair da conta. */
  variant?: 'primary' | 'ghost' | 'danger';
  size?: 'sm' | 'md';
  disabled?: boolean;
  loading?: boolean;
  /** Fills the width -- the single action at the foot of a screen. */
  wide?: boolean;
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

// Seven states (DESIGN.md section 9.4): default, pressed, focused, selected,
// disabled, loading -- and the seventh, error, is the `danger` variant, because
// a button has no invalid value of its own to report.
export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled,
  loading,
  wide,
  icon,
  accessibilityLabel,
  style,
}: Props) {
  const theme = useTheme();
  const [focused, setFocused] = React.useState(false);
  const blocked = !!disabled || !!loading;

  type Skin = { bg: ColorValue; fg: Tone; pressedBg: ColorValue; pressedFg: Tone };

  const skins: Record<NonNullable<Props['variant']>, Skin> = {
    primary: { bg: theme.brand, fg: 'inkOn', pressedBg: theme.brandSoft, pressedFg: 'brand' },
    ghost: { bg: theme.colors.surface3, fg: 'ink', pressedBg: theme.brandSoft, pressedFg: 'brand' },
    danger: { bg: theme.stopSoft, fg: 'stop', pressedBg: theme.stop, pressedFg: 'inkOn' },
  };

  const skin = skins[variant];

  return (
    <Pressable
      onPress={onPress}
      disabled={blocked}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: blocked, busy: !!loading }}
      style={({ pressed }) => [
        {
          minHeight: touchTarget,
          minWidth: touchTarget,
          paddingHorizontal: size === 'sm' ? spacing.md : spacing.lg,
          borderRadius: radius.sm,
          backgroundColor: pressed ? skin.pressedBg : skin.bg,
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'row',
          gap: spacing.sm,
          alignSelf: wide ? 'stretch' : 'flex-start',
          opacity: blocked ? 0.4 : 1,
          borderWidth: focused ? 2 : 0,
          borderColor: theme.brand,
        },
        style,
      ]}
    >
      {({ pressed }) => (
        <>
          {loading ? (
            <ActivityIndicator
              size="small"
              color={toneColor(theme, pressed ? skin.pressedFg : skin.fg) as string}
            />
          ) : (
            icon && (
              <Ionicons
                name={icon}
                size={size === 'sm' ? 15 : 18}
                color={toneColor(theme, pressed ? skin.pressedFg : skin.fg) as string}
              />
            )
          )}
          {!!title && (
            <Text
              role="lbl"
              tone={pressed ? skin.pressedFg : skin.fg}
              style={{
                ...weight(600),
                // HIG: Footnote is 13/18, Subhead 15/20 -- the leading follows the size.
                fontSize: size === 'sm' ? 13 : 15,
                lineHeight: size === 'sm' ? 18 : 20,
              }}
            >
              {title}
            </Text>
          )}
        </>
      )}
    </Pressable>
  );
}
