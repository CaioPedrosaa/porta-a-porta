import React from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { spacing, useTheme } from '../theme';
import { Text } from './Text';

// The rating, in the one format the app uses, and "Sem avaliações ainda" when
// there is none -- never a zero, which reads as a bad score instead of an
// absent one (DESIGN.md section 11).
export function Rating({rating,reviews}:{rating:number|null;reviews:number}){
 const t = useTheme();

 if (!reviews||rating===null) return <Text role="body">Sem avaliações ainda</Text>;

 return (
  <View style={{flexDirection:'row',alignItems:'center',gap:spacing.xs}}>
   <Ionicons name="star" size={15} color={t.gold as string}/>
   <Text role="body">
    {`${rating.toFixed(1).replace('.',',')} • ${reviews===1?'1 avaliação':`${reviews} avaliações`}`}
   </Text>
  </View>
 );
}
