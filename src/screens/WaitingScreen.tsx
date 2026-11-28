import React from 'react';
import { ScrollView, View } from 'react-native';

import { Button, EmptyState, MemberPill } from '../components';
import type { AppState } from '../data/useAppState';
import { spacing } from '../theme';

// O estado de espera: o protótipo não o cobre, e ele é o que a pessoa vê por
// horas. Diz o que já aconteceu, o que falta, e dá a única ação que existe.
export function WaitingScreen({app}:{app:AppState}){
 const conta = app.account;

 if (!conta) return null;

 return (
  <ScrollView contentContainerStyle={{flexGrow:1,justifyContent:'center',paddingBottom:spacing.xxl}}>
   <View style={{flexDirection:'row',justifyContent:'center',paddingBottom:spacing.md}}>
    <MemberPill status={conta.status}/>
   </View>

   <EmptyState
    icon={conta.status==='RECUSADO'?'close-circle-outline':'time-outline'}
    title={
     conta.status==='RECUSADO'
      ? 'O síndico não confirmou seu cadastro'
      : 'Falta o síndico confirmar sua unidade'
    }
    message={
     conta.status==='RECUSADO'
      ? `Procure a administração do ${conta.nomeCondominio} para entender o que houve.`
      : `Seu cadastro em ${conta.blocoUnidade}, no ${conta.nomeCondominio}, está com o síndico. Em geral leva algumas horas.`
    }
    action={
     conta.status==='RECUSADO'
      ? undefined
      : {label:'Já fui confirmado',onPress:app.checkConfirmation}
    }
   />

   <View style={{flexDirection:'row',justifyContent:'center',paddingHorizontal:spacing.lg,paddingTop:spacing.lg}}>
    <Button title="Sair da conta" variant="danger" onPress={app.confirmSignOut}/>
   </View>
  </ScrollView>
 );
}
