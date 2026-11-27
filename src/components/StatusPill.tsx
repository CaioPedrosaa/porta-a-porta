import React from 'react';
import { View } from 'react-native';

import { radius, spacing, toneColor, useTheme, type Tone } from '../theme';
import { Text } from './Text';

// The six status of `pedido`, each with a label and a dot. Colour never
// carries the meaning on its own (DESIGN.md section 2, rule 4): the label does,
// and a reader who sees no colour still reads the state.
const STATUS = {
  PENDENTE: { label: 'Pendente', tone: 'wait', soft: 'waitSoft' },
  ACEITO: { label: 'Aceito', tone: 'go', soft: 'goSoft' },
  EM_PREPARO: { label: 'Em preparo', tone: 'wait', soft: 'waitSoft' },
  A_CAMINHO: { label: 'A caminho', tone: 'go', soft: 'goSoft' },
  FINALIZADO: { label: 'Finalizado', tone: 'ok', soft: 'okSoft' },
  CANCELADO: { label: 'Cancelado', tone: 'stop', soft: 'stopSoft' },
} as const satisfies Record<string, { label: string; tone: Tone; soft: Tone }>;

export type PedidoStatus = keyof typeof STATUS;

/**
 * Accepts the column value (`A_CAMINHO`) and the label the query already
 * builds for the buyer (`Pedido Finalizado`), so both sides of the app can
 * hand the same pill whatever they happen to hold.
 */
export function statusOf(value: string): PedidoStatus | null {
  const key = value
    .trim()
    .toUpperCase()
    .replace(/^PEDIDO[\s_]+/, '')
    .replace(/[\s-]+/g, '_');

  return key in STATUS ? (key as PedidoStatus) : null;
}

export function statusLabel(value: string): string {
  const key = statusOf(value);

  return key ? STATUS[key].label : value;
}

export function StatusPill({ status }: { status: string }) {
  const theme = useTheme();
  const key = statusOf(status);
  const skin = key ? STATUS[key] : { label: status, tone: 'ink3' as Tone, soft: 'surface3' as Tone };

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
        backgroundColor: toneColor(theme, skin.soft),
      }}
      accessibilityRole="text"
      accessibilityLabel={`Status do pedido: ${skin.label}`}
    >
      <View
        style={{
          width: 7,
          height: 7,
          borderRadius: radius.pill,
          backgroundColor: toneColor(theme, skin.tone),
        }}
      />
      <Text role="meta" tone={skin.tone} style={{ fontWeight: '600' }}>
        {skin.label}
      </Text>
    </View>
  );
}
