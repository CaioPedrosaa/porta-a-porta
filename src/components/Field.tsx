import React from 'react';
import { ActivityIndicator, TextInput, View, type TextInputProps } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { radius, spacing, touchTarget, useTheme } from '../theme';
import { hairlineWidth } from './hairline';
import { Text } from './Text';

type Props = Omit<TextInputProps, 'style'> & {
  label?: string;
  /** Says what is wrong and paints the border; the field keeps the typed value. */
  error?: string | null;
  loading?: boolean;
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  /** A search box is a pill; a form field is a rounded box. */
  shape?: 'box' | 'pill';
  rows?: number;
};

export function Field({
  label,
  error,
  loading,
  icon,
  shape = 'box',
  rows,
  editable = true,
  multiline,
  onFocus,
  onBlur,
  accessibilityLabel,
  ...rest
}: Props) {
  const theme = useTheme();
  const [focused, setFocused] = React.useState(false);
  const borderTone = error ? theme.stop : focused ? theme.brand : theme.colors.line;

  return (
    <View style={{ gap: spacing.xs }}>
      {!!label && <Text role="meta">{label}</Text>}

      <View
        style={{
          minHeight: rows ? touchTarget + rows * 20 : touchTarget,
          backgroundColor: theme.colors.surface3,
          borderRadius: shape === 'pill' ? radius.pill : radius.md,
          borderWidth: error || focused ? 2 : hairlineWidth,
          borderColor: borderTone,
          paddingHorizontal: spacing.md,
          flexDirection: 'row',
          alignItems: multiline ? 'flex-start' : 'center',
          gap: spacing.sm,
          opacity: editable ? 1 : 0.4,
        }}
      >
        {icon && <Ionicons name={icon} size={18} color={theme.colors.ink3} />}

        <TextInput
          {...rest}
          editable={editable}
          multiline={multiline}
          accessibilityLabel={accessibilityLabel ?? label}
          placeholderTextColor={theme.colors.ink3 as string}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[
            theme.type.lbl,
            {
              flex: 1,
              color: theme.colors.ink,
              paddingVertical: multiline ? spacing.md : spacing.sm,
              textAlignVertical: multiline ? 'top' : 'center',
            },
          ]}
        />

        {loading && <ActivityIndicator size="small" color={theme.brand} />}
      </View>

      {!!error && (
        <Text role="meta" tone="stop">
          {error}
        </Text>
      )}
    </View>
  );
}
