import React from 'react';
import type { StyleProp, TextStyle } from 'react-native';

import type { Tone } from '../theme';
import { Text } from './Text';

/** Tabular numerals and a decimal comma, everywhere a value is shown. */
export function formatBRL(value: number): string {
  return Number.isFinite(value)
    ? value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
    : 'R$ 0,00';
}

type Props = {
  value: number;
  /** `total` is the one in a checkout or a report; `md` is a line in a list. */
  size?: 'sm' | 'md' | 'total';
  tone?: Tone;
  prefix?: string;
  style?: StyleProp<TextStyle>;
};

export function Price({ value, size = 'md', tone, prefix, style }: Props) {
  const text = prefix ? `${prefix} ${formatBRL(value)}` : formatBRL(value);
  const scale =
    size === 'total' ? { fontSize: 21, fontWeight: '700' as const } : size === 'sm' ? { fontSize: 14 } : null;

  return (
    <Text role="price" tone={tone} style={[scale, style]}>
      {text}
    </Text>
  );
}
