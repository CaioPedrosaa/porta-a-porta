import React from 'react';
import { ScrollView, View } from 'react-native';

import { Button, Field, Text } from '../components';
import type { Chat } from '../data/types';
import type { AppState } from '../data/useAppState';
import { radius, spacing, touchTarget, useTheme } from '../theme';

// `chat` is the narrowed `selectedChat`: App.tsx only mounts this screen once
// its guard has proved there is one, and the prop type carries that proof.
// The body does not read it today -- the header already shows the chat's name.
export function ConversationScreen({app}:{app:AppState;chat:Chat}){
 const {chatMessages, currentUserId, message, setMessage, handleSendMessage} = app;
 const t = useTheme();

 return (
  <View style={{flex:1}}>

   <ScrollView contentContainerStyle={{flexGrow:1,justifyContent:'flex-end',paddingHorizontal:spacing.lg,paddingVertical:spacing.md,gap:spacing.sm}}>
    {chatMessages.map((msg)=>{
     const mine = msg.remetente_id === currentUserId;

     return (
      <View
       key={msg.id}
       style={{
        alignSelf: mine ? 'flex-end' : 'flex-start',
        maxWidth: '82%',
        padding: spacing.md,
        borderRadius: radius.lg,
        borderBottomRightRadius: mine ? radius.sm/2 : radius.lg,
        borderBottomLeftRadius: mine ? radius.lg : radius.sm/2,
        backgroundColor: mine ? t.brand : t.colors.surface3,
       }}
      >
       <Text role="body" tone={mine?'inkOn':'ink'}>{msg.texto_mensagem}</Text>
       <Text role="meta" tone={mine?'inkOn':'ink3'} style={{textAlign:'right',marginTop:2}}>
        {new Date(msg.data_envio).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}
       </Text>
      </View>
     );
    })}
   </ScrollView>

   <View style={{flexDirection:'row',alignItems:'center',gap:spacing.sm,paddingHorizontal:spacing.lg,paddingBottom:spacing.md}}>
    <View style={{flex:1}}>
     <Field
      value={message}
      onChangeText={setMessage}
      placeholder="Digite uma mensagem..."
      accessibilityLabel="Mensagem"
      shape="pill"
      onSubmitEditing={handleSendMessage}
      returnKeyType="send"
     />
    </View>

    <Button
     title=""
     icon="send"
     accessibilityLabel="Enviar mensagem"
     disabled={!message.trim()}
     onPress={handleSendMessage}
     style={{width:touchTarget,paddingHorizontal:0,borderRadius:radius.pill}}
    />
   </View>
  </View>
 );
}
