import React from 'react';
import { View } from 'react-native';

import { radius, spacing, toneColor, useTheme, type Tone } from '../theme';
import { Text } from './Text';

type Props = {
  label: string;
  /** Text and dot colour. */
  tone: Tone;
  /** The soft pair of `tone`; both come measured from the contrast ruler. */
  soft: Tone;
  /** A state carries a dot; a role is just a word. */
  dot?: boolean;
  accessibilityLabel?: string;
};

// The chrome of a pill, with no idea what it is labelling. StatusPill (the six
// states of a pedido), MemberPill (the three of a morador) and RoleBadge all
// sit on top of it, so the shape lives in one place while each domain keeps
// its own words -- which is the point of not merging them (plano-p1.md 9.2).
export function Pill({ label, tone, soft, dot = true, accessibilityLabel }: Props) {
  const theme = useTheme();

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        gap: spacing.xs + 2,
        paddingHorizontal: spacing.sm + 2,
        paddingVertical: spacing.xs + 2,
        borderRadius: radius.pill,
        backgroundColor: toneColor(theme, soft),
      }}
      accessibilityRole="text"
      accessibilityLabel={accessibilityLabel ?? label}
    >
      {dot && (
        <View
          style={{
            width: 7,
            height: 7,
            borderRadius: radius.pill,
            backgroundColor: toneColor(theme, tone),
          }}
        />
      )}

      <Text role="meta" tone={tone} style={{ fontWeight: '600' }}>
        {label}
      </Text>
    </View>
  );
}

// The role seal of DESIGN.md section 5: it marks a row that only a síndico
// sees, and it is a label, never a state -- hence no dot.
export function RoleBadge({ label }: { label: string }) {
  return (
    <Pill
      label={label}
      tone="brand"
      soft="brandSoft"
      dot={false}
      accessibilityLabel={`Papel: ${label}`}
    />
  );
}
