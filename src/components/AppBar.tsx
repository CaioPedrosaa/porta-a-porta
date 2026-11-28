import React from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { radius, spacing, touchTarget, useTheme, weight } from '../theme';
import { Text } from './Text';

// The app's only header. On a tab's root it says where you are; on any screen
// you walked into, the identity gives way to the way back. The cart sits on
// the right in both cases, because it is reachable from anywhere.
export function AppBar({
 back,
 cartCount,
 onCart,
}:{
 back:{title:string;onPress:()=>void}|null;
 cartCount:number;
 onCart:()=>void;
}){
 const t = useTheme();

 return (
  <View style={{height:64,paddingHorizontal:back?spacing.sm:spacing.lg,flexDirection:'row',alignItems:'center',gap:spacing.xs}}>
   {back
    ? <>
       <Pressable
        onPress={back.onPress}
        accessibilityRole="button"
        accessibilityLabel="Voltar"
        style={({pressed})=>({width:touchTarget,height:touchTarget,alignItems:'center',justifyContent:'center',opacity:pressed?0.6:1})}
       >
        <Ionicons name="chevron-back" size={24} color={t.brand as string}/>
       </Pressable>
       <Text role="nav" numberOfLines={1} style={{flex:1,minWidth:0}}>{back.title}</Text>
      </>
    : <View style={{flex:1,minWidth:0}}>
       <Text role="store" numberOfLines={1}>Porta a Porta</Text>
       <Text role="meta" numberOfLines={1}>Compre de quem mora perto</Text>
      </View>
   }

   <Pressable
    onPress={onCart}
    accessibilityRole="button"
    accessibilityLabel={cartCount?`Abrir o carrinho, ${cartCount} ${cartCount===1?'item':'itens'}`:'Abrir o carrinho, vazio'}
    hitSlop={spacing.md}
    style={({pressed})=>({width:touchTarget,height:touchTarget,alignItems:'flex-end',justifyContent:'center',opacity:pressed?0.6:1})}
   >
    <View>
     <Ionicons name="cart-outline" size={24} color={t.colors.ink as string}/>
     {cartCount>0&&
      <View
       style={{position:'absolute',top:-5,right:-7,minWidth:17,height:17,borderRadius:radius.pill,paddingHorizontal:4,backgroundColor:t.brand,alignItems:'center',justifyContent:'center'}}
      >
       <Text role="meta" tone="inkOn" style={{fontSize:10,...weight(700)}}>{cartCount}</Text>
      </View>
     }
    </View>
   </Pressable>
  </View>
 )
}
