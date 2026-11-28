import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Avatar, Button, Field, List, ListRow, SectionHeader, Text, formatBRL } from '../components';
import type { Order } from '../data/types';
import type { AppState } from '../data/useAppState';
import { spacing, touchTarget, useTheme } from '../theme';
import { resolveImage } from '../images/catalog';

const money = formatBRL;

export function ReviewScreen({app, order:reviewOrder}:{app:AppState; order:Order}){
 const {reviewScore, setReviewScore, reviewComment, setReviewComment, reviewSaving, submitReview} = app;
 const t = useTheme();

 return (
  <ScrollView contentContainerStyle={{paddingBottom:spacing.xxl}}>
   <List>
    <ListRow
     title={reviewOrder.seller}
     subtitle={reviewOrder.product}
     meta={`Pedido #${reviewOrder.id} • ${money(reviewOrder.price)}`}
     left={<Avatar source={resolveImage(reviewOrder.image)} size="thumb" shape="rounded"/>}
     lead="thumb"
     last
    />
   </List>

   <SectionHeader title="Que nota você dá?"/>

   <View style={{flexDirection:'row',gap:spacing.sm,paddingHorizontal:spacing.md}}>
    {[1,2,3,4,5].map(nota=>
     <Pressable
      key={nota}
      style={({pressed})=>({width:touchTarget,height:touchTarget,alignItems:'center',justifyContent:'center',opacity:pressed?0.6:1})}
      accessibilityRole="button"
      accessibilityLabel={nota===1?'1 estrela':`${nota} estrelas`}
      accessibilityState={{selected:reviewScore===nota}}
      onPress={()=>setReviewScore(nota)}
     >
      <Ionicons
       name={nota<=reviewScore?'star':'star-outline'}
       size={32}
       color={(nota<=reviewScore?t.gold:t.colors.ink3) as string}
      />
     </Pressable>
    )}
   </View>

   <SectionHeader title="Quer contar o que achou?"/>

   <View style={{paddingHorizontal:spacing.lg,gap:spacing.lg}}>
    <Field
     value={reviewComment}
     onChangeText={setReviewComment}
     placeholder="Opcional, até 500 caracteres"
     accessibilityLabel="Comentário sobre o pedido"
     multiline
     rows={3}
     maxLength={500}
    />

    <Button
     title="Enviar avaliação"
     wide
     loading={reviewSaving}
     disabled={reviewScore===0}
     onPress={submitReview}
    />

    {reviewScore===0&&
     <Text role="meta" style={{textAlign:'center'}}>
      Escolha de 1 a 5 estrelas para poder enviar.
     </Text>
    }
   </View>
  </ScrollView>
 );
}
