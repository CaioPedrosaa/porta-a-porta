import React from 'react';
import { ScrollView, View } from 'react-native';

import {
  Avatar,
  Button,
  EmptyState,
  List,
  ListRow,
  Price,
  SectionHeader,
  Text,
  hairlineWidth,
} from '../components';
import type { AppState } from '../data/useAppState';
import { spacing, useTheme } from '../theme';
import { resolveImage } from '../images/catalog';

// A última parada antes de o pedido existir. O sheet do carrinho é onde se
// confere o que entrou; aqui é onde se confere o que vai ser combinado com o
// vizinho -- quem vende, quanto dá e como se paga -- e só então se confirma.
//
// Tela, e não um segundo passo dentro do sheet: tem seta de voltar, tem
// endereço próprio na pilha da Vitrine e renderiza sozinha no teste.
export function CheckoutScreen({app, onShowcase}:{app:AppState; onShowcase:()=>void}){
 const {cart, confirmCheckout} = app;
 const t = useTheme();

 const total = cart.reduce((soma,produto)=>soma+produto.price,0);

 // Uma linha por vendedor: no condomínio um carrinho pode ter coisa de dois
 // vizinhos, e quem recebe o pedido é cada um deles.
 const vendedores = Array.from(new Set(cart.map(produto=>produto.seller)));

 if(!cart.length){
  return (
   <EmptyState
    icon="cart-outline"
    title="Não há nada para revisar"
    message="Seu carrinho está vazio."
    action={{label:'Ver a vitrine',onPress:onShowcase}}
   />
  );
 }

 return (
  <View style={{flex:1}}>
   <ScrollView contentContainerStyle={{paddingBottom:spacing.xl}}>
    <SectionHeader title={cart.length===1?'1 item':`${cart.length} itens`}/>

    <List>
     {cart.map((produto,posicao)=>
      <ListRow
       key={`${produto.id}-${posicao}`}
       title={produto.name}
       subtitle={produto.seller}
       left={<Avatar source={resolveImage(produto.image)} size="thumb" shape="rounded"/>}
       lead="thumb"
       right={<Price value={produto.price}/>}
       last={posicao===cart.length-1}
      />
     )}
    </List>

    <SectionHeader title="Como fica combinado"/>

    <View style={{paddingHorizontal:spacing.lg,gap:spacing.xs}}>
     {/* O nome vem depois dos dois-pontos, e não dentro da frase: o vendedor
         tanto pode ser uma pessoa ("Caio Matos") quanto uma loja ("Loja de
         Caio Matos"), e "combinar com Loja de Caio Matos" sai sem artigo. */}
     <Text role="body">
      {vendedores.length===1
       ? `Você combina a entrega pelo chat com quem preparou: ${vendedores[0]}.`
       : `Você combina a entrega pelo chat com cada vizinho: ${vendedores.join(', ')}.`}
     </Text>
     <Text role="body">O pagamento é combinado na entrega — o app não cobra nada.</Text>
    </View>
   </ScrollView>

   {/* O total e a confirmação ficam fixos no pé: é a decisão da tela, e ela
       não pode depender de a pessoa ter rolado até o fim da lista. */}
   <View
    style={{
     paddingHorizontal:spacing.lg,
     paddingTop:spacing.md,
     paddingBottom:spacing.xl,
     gap:spacing.md,
     borderTopWidth:hairlineWidth,
     borderTopColor:t.colors.line as string,
    }}
   >
    <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'baseline'}}>
     <Text role="item">Total</Text>
     <Price value={total} size="total"/>
    </View>

    <Button
     title="Confirmar pedido"
     wide
     accessibilityLabel="Confirmar pedido"
     onPress={confirmCheckout}
    />
   </View>
  </View>
 );
}
