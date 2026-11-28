import React from 'react';
import { Pressable, SafeAreaView, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import {
  Avatar,
  Button,
  List,
  ListRow,
  Price,
  SectionHeader,
  StatusPill,
  Text,
  formatBRL,
  statusOf,
} from '../components';
import type { AppState } from '../data/useAppState';
import { dateTime } from '../lib/format';
import { spacing, touchTarget, useTheme } from '../theme';
import { resolveImage } from '../images/catalog';

// O detalhe de um pedido: o que a linha da lista não cabe dizer -- cada item
// com quantidade e preço unitário, quem vende, quando foi feito e em que pé
// está. Sheet e não tela porque é consulta: entra, confere, sai, sem sair de
// onde se estava (DESIGN.md 12.7).
export function OrderSheet({
 detail,
 onClose,
 onReview,
}:{
 detail:NonNullable<AppState['orderDetail']>;
 onClose:()=>void;
 onReview:()=>void;
}){
 const t = useTheme();
 const {order, items} = detail;

 const total = items.reduce((soma,item)=>soma+item.subtotal,0);
 const finalizado = statusOf(order.status)==='FINALIZADO';

 return (
  <SafeAreaView style={{flex:1,backgroundColor:t.colors.surface2}}>
   <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:spacing.lg,height:56}}>
    <Text role="store">{`Pedido #${order.id}`}</Text>
    <Pressable
     onPress={onClose}
     accessibilityRole="button"
     accessibilityLabel="Fechar o pedido"
     hitSlop={spacing.md}
     style={({pressed})=>({width:touchTarget,height:touchTarget,alignItems:'flex-end',justifyContent:'center',opacity:pressed?0.6:1})}
    >
     <Ionicons name="close" size={24} color={t.colors.ink2 as string}/>
    </Pressable>
   </View>

   <ScrollView contentContainerStyle={{paddingBottom:spacing.xxl}}>
    <List>
     <ListRow
      title={order.seller}
      subtitle={dateTime(order.orderedAt)}
      left={<Avatar source={resolveImage(order.image)} size="thumb" shape="rounded"/>}
      lead="thumb"
      right={<StatusPill status={order.status}/>}
      last
     />
    </List>

    <SectionHeader title={items.length===1?'1 item':`${items.length} itens`}/>

    <List>
     {items.map((item,posicao)=>
      <ListRow
       key={`${item.produto_id}-${posicao}`}
       title={item.titulo}
       // A conta aberta, que é o que a linha da lista de pedidos não mostra:
       // duas coxinhas a 12 não são um pedido de 12. Vai como texto, e não
       // como `Price`, porque é frase e não coluna -- o algarismo tabular do
       // `Price` serve para alinhar valores um sob o outro.
       subtitle={`${item.quantidade} × ${formatBRL(item.preco_unitario)}`}
       meta={item.nome_vendedor}
       right={<Price value={item.subtotal}/>}
       last={posicao===items.length-1}
      />
     )}
    </List>

    <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'baseline',paddingHorizontal:spacing.lg,paddingTop:spacing.lg}}>
     <Text role="item">Total</Text>
     <Price value={total} size="total"/>
    </View>

    {finalizado&&
     <View style={{paddingHorizontal:spacing.lg,paddingTop:spacing.lg}}>
      <Button
       title="Avaliar"
       wide
       accessibilityLabel={`Avaliar o pedido ${order.id} de ${order.seller}`}
       onPress={onReview}
      />
     </View>
    }
   </ScrollView>
  </SafeAreaView>
 );
}
