import React from 'react';
import { ScrollView, View } from 'react-native';

import { Avatar, Button, EmptyState, List, ListRow, MemberPill, RoleBadge, SectionHeader, Text } from '../components';
import type { AppState } from '../data/useAppState';
import type { Account } from '../database/session';
import { dateTime } from '../lib/format';
import { radius, spacing, useTheme } from '../theme';

export function ResidentsScreen({app, account}:{app:AppState; account:Account}){
 const {invite, pendingResidents, confirmedResidents, decideResident, renewInvite} = app;
 const t = useTheme();

 return (
  <ScrollView contentContainerStyle={{paddingBottom:spacing.xxl}}>
   <View style={{paddingHorizontal:spacing.lg,paddingBottom:spacing.lg}}>
    <Text role="screen">Quem entra no prédio</Text>
   </View>

   {/* O código é a fronteira do multitenant: é ele que decide em qual
       prédio uma conta nova nasce. */}
   <View style={{marginHorizontal:spacing.lg,padding:spacing.lg,gap:spacing.sm,borderRadius:radius.md,backgroundColor:t.colors.surface3}}>
    <Text role="price" style={{fontSize:24,letterSpacing:2}} accessibilityLabel={
     invite?`Código ativo: ${invite.codigo.split('').join(' ')}`:'Nenhum código ativo'
    }>
     {invite?invite.codigo:'—'}
    </Text>

    <Text role="body">
     {invite
      ? `Código ativo do ${account.nomeCondominio}. Compartilhe no grupo do prédio; ele vale até ${dateTime(invite.expira_em)}.`
      : 'Nenhum código ativo. Gere um para que os moradores possam se cadastrar.'}
    </Text>

    <Button
     title={invite?'Gerar código novo':'Gerar código'}
     variant="ghost"
     size="sm"
     onPress={renewInvite}
    />

    {!!invite&&
     <Text role="meta">Gerar um código novo faz o anterior parar de valer.</Text>
    }
   </View>

   <SectionHeader title="Aguardando sua confirmação"/>

   <List
    empty={
     <EmptyState
      icon="checkmark-done-outline"
      title="Ninguém esperando"
      message="Quando um vizinho se cadastrar com o código, ele aparece aqui."
     />
    }
   >
    {pendingResidents.map((morador,i)=>
     <ListRow
      key={morador.id}
      title={morador.nome}
      subtitle={morador.bloco_unidade}
      meta={morador.email}
      left={<Avatar icon="person"/>}
      last={i===pendingResidents.length-1}
     >
      <View style={{gap:spacing.sm,marginTop:spacing.sm,alignItems:'flex-start'}}>
       <MemberPill status="PENDENTE"/>

       <View style={{flexDirection:'row',gap:spacing.sm,flexWrap:'wrap'}}>
        <Button
         title="Confirmar"
         size="sm"
         accessibilityLabel={`Confirmar ${morador.nome}, ${morador.bloco_unidade}`}
         onPress={()=>decideResident(morador,'CONFIRMADO')}
        />
        <Button
         title="Recusar"
         variant="danger"
         size="sm"
         accessibilityLabel={`Recusar ${morador.nome}, ${morador.bloco_unidade}`}
         onPress={()=>decideResident(morador,'RECUSADO')}
        />
       </View>
      </View>
     </ListRow>
    )}
   </List>

   <SectionHeader
    title={
     confirmedResidents.length===1
      ? '1 morador confirmado'
      : `${confirmedResidents.length} moradores confirmados`
    }
   />

   <List>
    {confirmedResidents.map((morador,i)=>
     <ListRow
      key={morador.id}
      title={morador.nome}
      subtitle={morador.bloco_unidade}
      left={<Avatar icon="person"/>}
      right={morador.tipo_usuario==='SINDICO'?<RoleBadge label="síndico"/>:undefined}
      last={i===confirmedResidents.length-1}
     />
    )}
   </List>

   <Text role="meta" style={{paddingHorizontal:spacing.lg,paddingTop:spacing.lg}}>
    O condomínio em si é cadastrado pelo operador do app, a pedido do síndico.
    Não é autoatendimento: prédio falso derruba a premissa inteira.
   </Text>
  </ScrollView>
 );
}
