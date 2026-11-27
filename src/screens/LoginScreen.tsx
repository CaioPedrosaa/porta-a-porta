import React from 'react';
import { ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Button, Field, Text } from '../components';
import type { AppState } from '../data/useAppState';
import { radius, spacing, useTheme } from '../theme';

export function LoginScreen({app}:{app:AppState}){
 const t = useTheme();

 return (
  <ScrollView contentContainerStyle={{paddingBottom:spacing.xxl}} keyboardShouldPersistTaps="handled">
   <View style={{alignItems:'center',paddingHorizontal:spacing.xl,paddingTop:spacing.xxl,paddingBottom:spacing.xl,gap:spacing.xs}}>
    <View style={{width:66,height:66,borderRadius:radius.lg,backgroundColor:t.brand,alignItems:'center',justifyContent:'center',marginBottom:spacing.md}}>
     <Ionicons name="storefront" size={30} color={t.inkOn as string}/>
    </View>
    <Text role="screen">Porta a Porta</Text>
    <Text role="body">Compre de quem mora perto</Text>
   </View>

   <View style={{paddingHorizontal:spacing.lg,gap:spacing.lg}}>
    <Field
     label="E-mail"
     value={app.loginEmail}
     onChangeText={app.setLoginEmail}
     placeholder="voce@email.com"
     keyboardType="email-address"
     autoCapitalize="none"
     autoCorrect={false}
     textContentType="emailAddress"
    />

    <Field
     label="Senha"
     value={app.loginPassword}
     onChangeText={app.setLoginPassword}
     placeholder="Sua senha"
     secureTextEntry
     autoCapitalize="none"
     textContentType="password"
     error={app.loginError}
     onSubmitEditing={app.submitLogin}
     returnKeyType="go"
    />

    <Button title="Entrar" wide loading={app.authBusy} onPress={app.submitLogin}/>

    <Button
     title="Criar conta do meu apartamento"
     variant="ghost"
     wide
     onPress={app.openInvite}
    />

    <Text role="meta" style={{textAlign:'center'}}>
     O acesso é restrito aos moradores do condomínio.
    </Text>
   </View>
  </ScrollView>
 );
}
