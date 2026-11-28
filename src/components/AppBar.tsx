import React from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { appBarHeight, radius, spacing, touchTarget, useTheme, weight } from '../theme';
import { Text } from './Text';

// The app's only header. On a tab's root it says where you are; on any screen
// you walked into, the identity gives way to the way back.
//
// The cart is a slot, and `null` is a real answer: it is not reachable from
// everywhere any more, only from inside the Vitrine tab, which is the one
// place where it has a function (DESIGN.md section 12.1). Nullable and not
// optional on purpose -- every bar has to say which of the two it is, so a new
// screen cannot inherit a cart by forgetting to mention it.
export function AppBar({
 back,
 cart,
}:{
 back:{title:string;onPress:()=>void}|null;
 cart:{count:number;onPress:()=>void}|null;
}){
 const t = useTheme();

 return (
  <View style={{height:appBarHeight,paddingHorizontal:back?spacing.sm:spacing.lg,flexDirection:'row',alignItems:'center',gap:spacing.xs}}>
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

   {cart&&
    <Pressable
     onPress={cart.onPress}
     accessibilityRole="button"
     accessibilityLabel={cart.count?`Abrir o carrinho, ${cart.count} ${cart.count===1?'item':'itens'}`:'Abrir o carrinho, vazio'}
     hitSlop={spacing.md}
     style={({pressed})=>({width:touchTarget,height:touchTarget,alignItems:'flex-end',justifyContent:'center',opacity:pressed?0.6:1})}
    >
     <View>
      <Ionicons name="cart-outline" size={24} color={t.colors.ink as string}/>
      {cart.count>0&&
       <View
        style={{position:'absolute',top:-5,right:-7,minWidth:17,height:17,borderRadius:radius.pill,paddingHorizontal:4,backgroundColor:t.brand,alignItems:'center',justifyContent:'center'}}
       >
        <Text role="meta" tone="inkOn" style={{fontSize:10,...weight(700)}}>{cart.count}</Text>
       </View>
      }
     </View>
    </Pressable>
   }

  </View>
 )
}
