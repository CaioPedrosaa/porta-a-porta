import React from 'react';
import { ScrollView, View } from 'react-native';

import { Avatar, List, ListRow, RoleBadge, Text } from '../components';
import type { AppState } from '../data/useAppState';
import type { Account } from '../database/session';
import { spacing } from '../theme';

export function ProfileScreen({app, account}:{app:AppState; account:Account}){
 const {
  isSindico, setScreen, loadSellerProducts, loadSellerOrders, loadSellerSummary,
  openChats, openResidents, confirmSignOut,
 } = app;

 return (
  <ScrollView contentContainerStyle={{paddingBottom:spacing.xxl}}>
   <View style={{alignItems:'center',gap:spacing.xs,paddingHorizontal:spacing.lg,paddingBottom:spacing.lg}}>
    <Avatar size="hero" icon="person"/>
    <Text role="screen" style={{marginTop:spacing.sm}}>Meu perfil</Text>
    <Text role="item">{account.nome}</Text>
    <Text role="body">{`${account.blocoUnidade} • ${account.nomeCondominio}`}</Text>
    <Text role="meta">{account.email}</Text>
   </View>

   <List>
    <ListRow
     title="Perfil de vendedor"
     subtitle="Gerencie sua loja, produtos e informações"
     left={<Avatar icon="storefront-outline"/>}
     chevron
     onPress={()=>{
      setScreen('sellerProfile');
      loadSellerProducts();
      loadSellerOrders();
     }}
    />

    <ListRow
     title="Dashboard de vendas"
     subtitle="Acompanhe pedidos, receita e ticket médio"
     left={<Avatar icon="bar-chart-outline"/>}
     chevron
     onPress={()=>{
      setScreen('sellerDashboard');
      loadSellerSummary();
     }}
    />

    <ListRow
     title="Mensagens"
     subtitle="Converse com compradores e vendedores"
     left={<Avatar icon="chatbubbles-outline"/>}
     chevron
     onPress={openChats}
    />

    {/* Linha de síndico: selo de papel e só para quem é (DESIGN.md 5). */}
    {isSindico&&
     <ListRow
      title="Moradores e convites"
      subtitle="Confirme quem mora no prédio e distribua o código"
      left={<Avatar icon="people-outline"/>}
      right={<RoleBadge label="síndico"/>}
      chevron
      onPress={openResidents}
     />
    }

    <ListRow
     title="Sair da conta"
     subtitle={account.email}
     left={<Avatar icon="log-out-outline"/>}
     last
     accessibilityLabel="Sair da conta"
     onPress={confirmSignOut}
    />
   </List>
  </ScrollView>
 );
}
