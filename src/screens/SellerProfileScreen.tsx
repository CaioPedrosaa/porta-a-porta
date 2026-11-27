import React from 'react';
import { ScrollView, View } from 'react-native';

import { Avatar, Button, EmptyState, List, ListRow, Price, Rating, SectionHeader, StatusPill, Text } from '../components';
import type { AppState } from '../data/useAppState';
import type { Account } from '../database/session';
import { spacing } from '../theme';

export function SellerProfileScreen({app, account}:{app:AppState; account:Account}){
 const {
  sellerRating, sellerOrders, activeSellerProducts, advance, openSellerConversation,
  setProductTitle, setProductDescription, setProductPrice, setProductImage,
  setEditingProductId, setScreen, handleDeactivateSellerProduct, loadSellerSummary,
 } = app;

 return (
  <ScrollView contentContainerStyle={{paddingBottom:spacing.xxl}}>
   <View style={{alignItems:'center',gap:spacing.xs,paddingHorizontal:spacing.lg}}>
    <Avatar size="hero" icon="storefront"/>
    <Text role="store" style={{marginTop:spacing.sm,textAlign:'center'}}>
     {`Loja de ${account.nome}`}
    </Text>
    <Rating rating={sellerRating.media} reviews={sellerRating.totalAvaliacoes}/>
    <Text role="meta">{`${account.blocoUnidade} • combine a retirada pelo chat`}</Text>
   </View>

   <SectionHeader title="Sobre a loja"/>
   <Text role="body" style={{paddingHorizontal:spacing.lg}}>
    Produtos artesanais preparados pelos moradores do condomínio. Faça seu pedido e combine a retirada ou entrega pelo chat.
   </Text>

   <SectionHeader title="Pedidos recebidos"/>
   <List
    empty={
     <EmptyState
      icon="receipt-outline"
      title="Nenhum pedido recebido"
      message="Quando um vizinho pedir, ele aparece aqui."
     />
    }
   >
    {sellerOrders.map((pedido,i)=>
     <ListRow
      key={pedido.id}
      title={`Pedido #${pedido.id}`}
      subtitle={pedido.produtos}
      meta={`${pedido.nome_comprador} • ${pedido.bloco_unidade}`}
      right={<Price value={pedido.total}/>}
      last={i===sellerOrders.length-1}
     >
      <View style={{gap:spacing.sm,marginTop:spacing.xs,alignItems:'flex-start'}}>
       <StatusPill status={pedido.status_entrega}/>

       <View style={{flexDirection:'row',gap:spacing.sm,flexWrap:'wrap'}}>
        {pedido.status_entrega!=='FINALIZADO'&&
         <Button
          title="Avançar status"
          size="sm"
          accessibilityLabel={`Avançar o status do pedido ${pedido.id}`}
          onPress={()=>advance(pedido.id)}
         />
        }

        <Button
         title="Conversar"
         variant="ghost"
         size="sm"
         accessibilityLabel={`Conversar com ${pedido.nome_comprador} sobre o pedido ${pedido.id}`}
         onPress={()=>openSellerConversation(pedido)}
        />
       </View>
      </View>
     </ListRow>
    )}
   </List>

   <SectionHeader
    title="Produtos ativos"
    action={{
     label:'Adicionar',
     onPress:()=>{
      setProductTitle('');
      setProductDescription('');
      setProductPrice('');
      setProductImage('');
      setEditingProductId(null);
      setScreen('sellerProductForm');
     },
    }}
   />

   <Text role="meta" style={{paddingHorizontal:spacing.lg,marginBottom:spacing.sm}}>
    {activeSellerProducts.length}/15 produtos ativos
   </Text>

   <List
    empty={
     <EmptyState
      icon="pricetag-outline"
      title="Nenhum produto ativo"
      message="Cadastre o que você faz para os vizinhos verem."
      action={{label:'Adicionar produto',onPress:()=>setScreen('sellerProductForm')}}
     />
    }
   >
    {activeSellerProducts.map((p,i)=>
     <ListRow
      key={p.id}
      title={p.titulo}
      subtitle={p.descricao??undefined}
      left={<Avatar uri={p.foto_url} size="thumb" shape="rounded"/>}
      lead="thumb"
      right={<Price value={p.preco}/>}
      last={i===activeSellerProducts.length-1}
     >
      <View style={{flexDirection:'row',gap:spacing.sm,marginTop:spacing.sm,flexWrap:'wrap'}}>
       <Button
        title="Editar"
        variant="ghost"
        size="sm"
        accessibilityLabel={`Editar ${p.titulo}`}
        onPress={()=>{
         setProductTitle(p.titulo);
         setProductDescription(p.descricao??'');
         setProductPrice(String(p.preco).replace('.',','));
         setProductImage(p.foto_url??'');
         setEditingProductId(p.id);
         setScreen('sellerProductForm');
        }}
       />

       <Button
        title="Desativar"
        variant="danger"
        size="sm"
        accessibilityLabel={`Desativar ${p.titulo}`}
        onPress={()=>handleDeactivateSellerProduct(p.id)}
       />
      </View>
     </ListRow>
    )}
   </List>

   <View style={{paddingHorizontal:spacing.lg,paddingTop:spacing.xl}}>
    <Button
     title="Abrir dashboard de vendas"
     variant="ghost"
     wide
     onPress={()=>{
      setScreen('sellerDashboard');
      loadSellerSummary();
     }}
    />
   </View>
  </ScrollView>
 );
}
