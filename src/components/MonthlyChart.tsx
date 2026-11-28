import React from 'react';
import { View } from 'react-native';

import { spacing, useTheme } from '../theme';
import { Text } from './Text';
import { formatBRL } from './Price';

const MONTHS = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];

export function MonthlyChart({ data }: { data: { mes: number; faturamento: number }[] }) {
  const t = useTheme();
  const values = MONTHS.map(
    (_, index) => data.find((item) => item.mes === index + 1)?.faturamento ?? 0
  );
  const peak = Math.max(...values, 1);

  return (
    <View
      style={{
        height: 180,
        flexDirection: 'row',
        alignItems: 'flex-end',
        gap: spacing.xs,
        paddingTop: spacing.lg,
      }}
      accessibilityRole="image"
      accessibilityLabel={`Receita por mês. Maior valor: ${formatBRL(peak)}.`}
    >
      {values.map((value, index) => (
        <View
          key={MONTHS[index]}
          style={{
            flex: 1,
            height: '100%',
            justifyContent: 'flex-end',
            alignItems: 'center',
            gap: spacing.xs,
          }}
        >
          <View
            style={{
              width: '60%',
              height: `${Math.max((value / peak) * 100, value > 0 ? 4 : 0)}%`,
              minHeight: value > 0 ? 4 : 0,
              borderTopLeftRadius: spacing.xs,
              borderTopRightRadius: spacing.xs,
              backgroundColor: t.brand,
            }}
          />
          <Text role="meta" style={{ fontSize: 9 }}>
            {MONTHS[index]}
          </Text>
        </View>
      ))}
    </View>
  );
}
