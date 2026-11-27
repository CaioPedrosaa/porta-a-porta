import React from 'react';

import { Pill } from './Pill';

import type { Tone } from '../theme';

// usuario.status is a different domain from pedido.status, so it gets its own
// component instead of a variant of StatusPill (plano-p1.md 9.2). The reason
// is on the manager's screen: there, "Pendente" would mean both "waiting for
// the síndico" and "order nobody accepted yet". These words say which:
// "Aguardando confirmação" is a person, "Pendente" is an order.
const MEMBER = {
  PENDENTE: { label: 'Aguardando confirmação', tone: 'wait', soft: 'waitSoft' },
  CONFIRMADO: { label: 'Confirmado', tone: 'ok', soft: 'okSoft' },
  RECUSADO: { label: 'Recusado', tone: 'stop', soft: 'stopSoft' },
} as const satisfies Record<string, { label: string; tone: Tone; soft: Tone }>;

export type MemberStatus = keyof typeof MEMBER;

export function memberLabel(status: MemberStatus): string {
  return MEMBER[status].label;
}

export function MemberPill({ status }: { status: MemberStatus }) {
  const skin = MEMBER[status];

  return (
    <Pill
      label={skin.label}
      tone={skin.tone}
      soft={skin.soft}
      accessibilityLabel={`Situação do morador: ${skin.label}`}
    />
  );
}
