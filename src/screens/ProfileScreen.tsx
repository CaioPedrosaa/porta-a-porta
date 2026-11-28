import React from 'react';
import { ScrollView, View } from 'react-native';

import { Avatar, List, ListRow, RoleBadge, Text } from '../components';
import type { AppState } from '../data/useAppState';
import type { Account } from '../database/session';
import { spacing } from '../theme';

// Where each row goes comes in as a callback: the screen says what the row
// means, and the navigator alone knows the route names.
export function ProfileScreen({app, account, onSellerProfile, onSellerDashboard}:{
 app:AppState;
 account:Account;
 onSellerProfile:()=>void;
 onSellerDashboard:()=>void;
}){
 const {
  isSindico, loadSellerProducts, loadSellerOrders, loadSellerSummary,
  openResidents, confirmSignOut,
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
      onSellerProfile();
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
      onSellerDashboard();
      loadSellerSummary();
     }}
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
