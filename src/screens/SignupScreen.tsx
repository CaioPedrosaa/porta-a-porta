import React from 'react';
import { ScrollView, View } from 'react-native';

import { Back, Button, Field, Text } from '../components';
import type { AppState } from '../data/useAppState';
import { spacing } from '../theme';

export function SignupScreen({app, onBack}:{app:AppState; onBack:()=>void}){
 return (
  <ScrollView contentContainerStyle={{paddingBottom:spacing.xxl}} keyboardShouldPersistTaps="handled">
   <Back title="Criar conta" onPress={onBack}/>

   <View style={{paddingHorizontal:spacing.lg,gap:spacing.sm,paddingBottom:spacing.lg}}>
    <Text role="screen">Seus dados</Text>
    <Text role="body">
     Todo pedido fica vinculado à sua unidade. É assim que o vizinho sabe onde entregar.
    </Text>
   </View>

   <View style={{paddingHorizontal:spacing.lg,gap:spacing.lg}}>
    <Field
     label="Nome completo"
     value={app.signupName}
     onChangeText={app.setSignupName}
     placeholder="Como seus vizinhos te conhecem"
     autoCapitalize="words"
    />

    <Field
     label="E-mail"
     value={app.signupEmail}
     onChangeText={app.setSignupEmail}
     placeholder="voce@email.com"
     keyboardType="email-address"
     autoCapitalize="none"
     autoCorrect={false}
    />

    {/* Condomínio, bloco e apartamento já vieram do código: aparecem
        preenchidos e travados, para não serem digitados duas vezes. */}
    <Field label="Condomínio" value={app.invitedCondominium} editable={false}/>

    <View style={{flexDirection:'row',gap:spacing.md}}>
     <View style={{flex:1}}>
      <Field label="Bloco" value={app.inviteBlock} editable={false}/>
     </View>
     <View style={{flex:1}}>
      <Field label="Apartamento" value={app.inviteApartment} editable={false}/>
     </View>
    </View>

    <Field
     label="Senha"
     value={app.signupPassword}
     onChangeText={app.setSignupPassword}
     placeholder="Pelo menos 8 caracteres"
     secureTextEntry
     autoCapitalize="none"
     error={app.signupError}
    />

    <Button title="Criar conta" wide loading={app.authBusy} onPress={app.submitSignup}/>
   </View>
  </ScrollView>
 );
}
