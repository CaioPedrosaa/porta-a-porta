import React from 'react';
import { ScrollView, View } from 'react-native';

import {
  Avatar, Button, EmptyState, List, ListRow, Metric, MonthlyChart, Price,
  SectionHeader, StatusPill, Text, formatBRL,
} from '../components';
import type { AppState } from '../data/useAppState';
import type { Account } from '../database/session';
import { currentMonthLabel } from '../lib/format';
import { spacing } from '../theme';
import { resolveImage } from '../images/catalog';

export function SellerDashboardScreen({app, account}:{app:AppState; account:Account}){
 const {dailyRevenue, salesSummary, monthlyRevenue, monthlySales, recentSales} = app;

 return (
  <ScrollView contentContainerStyle={{paddingBottom:spacing.xxl}}>
   <View style={{paddingHorizontal:spacing.lg,gap:2}}>
    <Text role="store">{`Loja de ${account.nome}`}</Text>
    <Text role="meta">Visão geral • {currentMonthLabel()}</Text>
   </View>

   <View style={{flexDirection:'row',gap:spacing.sm,paddingHorizontal:spacing.lg,marginTop:spacing.lg}}>
    <Metric
     title="Receita do dia"
     value={formatBRL(dailyRevenue)}
     icon="trending-up-outline"
    />
    <Metric
     title="Pedidos finalizados"
     value={String(salesSummary.totalPedidos)}
     icon="cart-outline"
    />
    <Metric
     title="Ticket médio"
     value={formatBRL(
      salesSummary.totalPedidos>0
       ? salesSummary.faturamentoTotal/salesSummary.totalPedidos
       : 0
     )}
     icon="analytics-outline"
    />
   </View>

   <SectionHeader title="Receita mensal"/>

   <View style={{paddingHorizontal:spacing.lg,gap:spacing.sm}}>
    <Text role="meta">
     Total de vendas finalizadas no mês: {formatBRL(monthlyRevenue)}
    </Text>

    <MonthlyChart data={monthlySales}/>
   </View>

   <SectionHeader title="Vendas recentes"/>

   <List
    empty={
     <EmptyState
      icon="analytics-outline"
      title="Nenhuma venda encontrada"
      message="As vendas finalizadas da loja aparecem aqui."
     />
    }
   >
    {recentSales.map((sale,i)=>
     <ListRow
      key={sale.pedidoId}
      title={`Pedido #${sale.pedidoId}`}
      subtitle={sale.produtos}
      meta={`${sale.comprador} • ${new Date(sale.dataPedido).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}`}
      left={<Avatar source={resolveImage(sale.imagem)} size="thumb" shape="rounded"/>}
      lead="thumb"
      right={
       <View style={{alignItems:'flex-end',gap:spacing.xs}}>
        <Price value={Number(sale.total)}/>
        <StatusPill status={sale.status}/>
       </View>
      }
      last={i===recentSales.length-1}
     />
    )}
   </List>

   <View style={{flexDirection:'row',gap:spacing.md,paddingHorizontal:spacing.lg,paddingTop:spacing.xl}}>
    <Button title="Ver relatório completo" variant="ghost" disabled onPress={()=>{}} style={{flex:1}}/>
    <Button title="Filtrar por data" disabled onPress={()=>{}} style={{flex:1}}/>
   </View>
  </ScrollView>
 );
}
