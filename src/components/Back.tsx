import React from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { spacing, touchTarget, useTheme } from '../theme';
import { Text } from './Text';

// Navigation bar: it looks like a title and works as a label, so it is body
// type, not display (DESIGN.md section 3).
// Antes do login não há shell, nem carrinho, nem abas: o convite e o cadastro
// carregam a própria volta.
export function Back({title,onPress}:{title:string;onPress:()=>void}){
 const t = useTheme();

 return (
  <View style={{flexDirection:'row',alignItems:'center',paddingHorizontal:spacing.sm,marginBottom:spacing.sm}}>
   <Pressable
    onPress={onPress}
    accessibilityRole="button"
    accessibilityLabel="Voltar"
    style={({pressed})=>({width:touchTarget,height:touchTarget,alignItems:'center',justifyContent:'center',opacity:pressed?0.6:1})}
   >
    <Ionicons name="chevron-back" size={24} color={t.brand as string}/>
   </Pressable>
   <Text role="nav">{title}</Text>
  </View>
 )
}
