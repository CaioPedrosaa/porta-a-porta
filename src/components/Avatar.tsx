import React from 'react';
import { Image, View, type ImageSourcePropType } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { radius, toneColor, useTheme, type Tone } from '../theme';

/** The four sizes the lists use, so a row's separator indent always matches. */
export const avatarSize = { avatar: 40, thumb: 46, logo: 52, hero: 82 } as const;

type Props = {
  /** Already resolved by resolveImage: a bundled asset or a remote source. */
  source?: ImageSourcePropType | null;
  size?: keyof typeof avatarSize | number;
  /** Shown when there is no photo: a tinted block with one icon per category. */
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  shape?: 'circle' | 'rounded';
  tone?: Tone;
};

// A photo is a place a photo will go, not a display case for pictograms: the
// placeholder is a tinted block with one icon (DESIGN.md section 6).
export function Avatar({ source, size = 'avatar', icon = 'fast-food-outline', shape = 'circle', tone = 'brandSoft' }: Props) {
  const theme = useTheme();
  const side = typeof size === 'number' ? size : avatarSize[size];
  const corner = shape === 'circle' ? side / 2 : radius.md;

  if (source) {
    return <Image source={source} style={{ width: side, height: side, borderRadius: corner }} />;
  }

  return (
    <View
      style={{
        width: side,
        height: side,
        borderRadius: corner,
        backgroundColor: toneColor(theme, tone),
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Ionicons name={icon} size={Math.round(side * 0.45)} color={theme.brand} />
    </View>
  );
}
