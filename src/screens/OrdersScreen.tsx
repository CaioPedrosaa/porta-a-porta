import React from 'react';
import { ScrollView, View } from 'react-native';

import { Avatar, Button, EmptyState, List, ListRow, Price, StatusPill, statusOf, Text } from '../components';
import type { AppState } from '../data/useAppState';
import { dateTime } from '../lib/format';
import { spacing, titleTop } from '../theme';
import { resolveImage } from '../images/catalog';

export function OrdersScreen({app, onShowcase}:{app:AppState; onShowcase:()=>void}){
 const {orders, products, openReview, openOrderDetail, add} = app;

 return (
  <ScrollView contentContainerStyle={{paddingTop:titleTop,paddingBottom:spacing.xxl}}>
   <Text role="screen" style={{paddingHorizontal:spacing.lg,marginBottom:spacing.lg}}>
    Meus pedidos
   </Text>

   <List
    empty={
     <EmptyState
      icon="receipt-outline"
      title="Nenhum pedido ainda"
      message="O que você pedir dos vizinhos aparece aqui."
      action={{label:'Ver a vitrine',onPress:onShowcase}}
     />
    }
   >
    {/* O status sobe para a direita da linha e preço e ações dividem um
        rodapé só. Empilhar pílula e dois botões dentro da coluna do meio
        era o que fazia o card inchar e os botões quebrarem linha. */}
    {orders.map((o,i)=>
     <ListRow
      key={o.id}
      title={o.product}
      subtitle={o.seller}
      meta={dateTime(o.orderedAt)}
      left={<Avatar source={resolveImage(o.image)} size="thumb" shape="rounded"/>}
      lead="thumb"
      right={<StatusPill status={o.status}/>}
      last={i===orders.length-1}
      accessibilityLabel={`Pedido ${o.id}, ${o.product}, de ${o.seller}`}
      onPress={()=>openOrderDetail(o)}
      footer={
       <View style={{flexDirection:'row',alignItems:'center',gap:spacing.sm}}>
        <Price value={o.price} size="sm"/>
        <View style={{flex:1,minWidth:0}}/>

        {statusOf(o.status)==='FINALIZADO'&&
         <Button
          title="Avaliar"
          size="sm"
          accessibilityLabel={`Avaliar o pedido ${o.id} de ${o.seller}`}
          onPress={()=>openReview(o)}
         />
        }

        <Button
         title="Peça de novo"
         variant="ghost"
         size="sm"
         accessibilityLabel={`Pedir ${o.product} de novo`}
         onPress={()=>{
          const p=products.find(x=>x.name===o.product.split(' + ')[0]);
          if(p)add(p);
         }}
        />
       </View>
      }
     />
    )}
   </List>
  </ScrollView>
 );
}
