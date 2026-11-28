import React from 'react';
import { ScrollView, View } from 'react-native';

import { Avatar, Button, List, ListRow, RoleBadge, Text } from '../components';
import type { AppState } from '../data/useAppState';
import type { Account } from '../database/session';
import { spacing, titleTop } from '../theme';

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

 // `flexGrow` e o espaçador abaixo são o que põe o botão de sair no pé da
 // tela e não logo embaixo da última linha: com pouco conteúdo ele desce até
 // o fim da área visível, e com muito ele continua sendo a última coisa da
 // rolagem.
 return (
  <ScrollView contentContainerStyle={{flexGrow:1,paddingTop:titleTop,paddingBottom:spacing.xxl}}>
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
     last={!isSindico}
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
      last
      onPress={openResidents}
     />
    }
   </List>

   {/* Sair não é mais uma linha de lista entre as outras: é a ação
       destrutiva da tela, então vem no pé, centralizada e no vermelho do
       sistema (`variant="danger"`, que é `stopSoft` com texto `stop` --
       nenhuma cor nova). Linha de lista a igualava a "Perfil de vendedor",
       que é só navegação. */}
   <View style={{flex:1,minHeight:spacing.xl}}/>

   <View style={{paddingHorizontal:spacing.lg}}>
    <Button
     title="Sair da conta"
     variant="danger"
     icon="log-out-outline"
     accessibilityLabel="Sair da conta"
     // O `alignSelf` vai no botão, não um `alignItems` no pai: o `Button`
     // declara o seu próprio (`flex-start` quando não é `wide`), e alignSelf
     // vence alignItems -- com o pai centralizando, ele continuava à esquerda.
     style={{alignSelf:'center'}}
     onPress={confirmSignOut}
    />
   </View>
  </ScrollView>
 );
}
