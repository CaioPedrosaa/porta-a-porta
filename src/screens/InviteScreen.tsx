import React from 'react';
import { ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Avatar, Back, Button, Field, List, ListRow, SectionHeader, Text } from '../components';
import type { AppState } from '../data/useAppState';
import { spacing } from '../theme';

// Por que o código vem antes do cadastro: é ele que decide em qual prédio a
// conta nasce. Validar depois seria pedir nome, e-mail e senha para então
// dizer que o código não serve.
const PERKS: {icon:React.ComponentProps<typeof Ionicons>['name'];title:string;text:string}[] = [
 {icon:'time-outline',title:'Entrega em minutos, sem taxa',
  text:'A distância é um corredor. Não há entregador, rota nem taxa para pagar.'},
 {icon:'chatbubble-ellipses-outline',title:'Pedido combinado no chat',
  text:'Sem cebola, cortado ao meio, entregue às 19h quando você chegar.'},
 {icon:'receipt-outline',title:'O preço inteiro vai para quem cozinhou',
  text:'Não há comissão de plataforma. R$ 29,50 chegam R$ 29,50.'},
 {icon:'restaurant-outline',title:'Vasilhame volta amanhã',
  text:'Você devolve o pote no dia seguinte. Nenhum app de entrega faz isso.'},
 {icon:'person-outline',title:'Você encontra essa pessoa no elevador',
  text:'A reputação é social, não a nota de um estranho.'},
];

// Leaving is the stack's own back: the chevron, the iOS swipe and the Android
// button then all take the same way out.
export function InviteScreen({app, onBack}:{app:AppState; onBack:()=>void}){
 return (
  <ScrollView contentContainerStyle={{paddingBottom:spacing.xxl}} keyboardShouldPersistTaps="handled">
   <Back title="Entrar no condomínio" onPress={onBack}/>

   <View style={{paddingHorizontal:spacing.lg,gap:spacing.sm,paddingBottom:spacing.lg}}>
    <Text role="screen">Qual é o seu condomínio?</Text>
    <Text role="body">
     O Porta a Porta é fechado por prédio. Você só vê e só compra de vizinhos do seu
     condomínio — é isso que faz a entrega ser em minutos e não ter taxa.
    </Text>
   </View>

   <View style={{paddingHorizontal:spacing.lg,gap:spacing.lg}}>
    <View style={{gap:spacing.xs}}>
     <Field
      label="Código do convite"
      value={app.inviteCode}
      onChangeText={app.setInviteCode}
      placeholder="PORTA1"
      autoCapitalize="characters"
      autoCorrect={false}
      error={app.inviteError}
     />
     <Text role="meta">O síndico distribui no grupo do prédio ou no mural.</Text>
    </View>

    <View style={{flexDirection:'row',gap:spacing.md}}>
     <View style={{flex:1}}>
      <Field label="Bloco" value={app.inviteBlock} onChangeText={app.setInviteBlock} placeholder="A"/>
     </View>
     <View style={{flex:1}}>
      <Field
       label="Apartamento"
       value={app.inviteApartment}
       onChangeText={app.setInviteApartment}
       placeholder="101"
       keyboardType="number-pad"
      />
     </View>
    </View>

    <Text role="body">
     O síndico confirma que você mora nessa unidade antes de liberar seu acesso.
     Em geral leva algumas horas.
    </Text>

    <Button title="Continuar" wide loading={app.authBusy} onPress={app.submitInvite}/>
   </View>

   <SectionHeader title="Por que é fechado"/>

   <List>
    {PERKS.map((perk,i)=>
     <ListRow
      key={perk.title}
      title={perk.title}
      subtitle={perk.text}
      left={<Avatar icon={perk.icon}/>}
      last={i===PERKS.length-1}
     />
    )}
   </List>
  </ScrollView>
 );
}
