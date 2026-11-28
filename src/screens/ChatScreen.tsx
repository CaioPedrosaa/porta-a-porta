import React from 'react';
import { ScrollView } from 'react-native';

import { Avatar, EmptyState, List, ListRow, Text } from '../components';
import type { AppState } from '../data/useAppState';
import { spacing, titleTop } from '../theme';

export function ChatScreen({app}:{app:AppState}){
 const {chats, loadConversation} = app;

 return (
  <ScrollView contentContainerStyle={{paddingTop:titleTop,paddingBottom:spacing.xxl}}>
   <Text role="screen" style={{paddingHorizontal:spacing.lg,marginBottom:spacing.sm}}>
    Mensagens
   </Text>

   <Text role="body" style={{paddingHorizontal:spacing.lg,marginBottom:spacing.md}}>
    Converse diretamente com moradores e vendedores do condomínio.
   </Text>

   <List
    empty={
     <EmptyState
      icon="chatbubbles-outline"
      title="Nenhuma conversa ainda"
      message="Cada pedido abre uma conversa com quem cozinhou."
     />
    }
   >
    {chats.map((c,i)=>
     <ListRow
      key={c.id}
      title={c.name}
      subtitle={c.preview}
      left={<Avatar icon="person"/>}
      right={<Text role="meta">{c.time}</Text>}
      last={i===chats.length-1}
      accessibilityLabel={`Conversa com ${c.name}`}
      onPress={()=>loadConversation(c)}
     />
    )}
   </List>
  </ScrollView>
 );
}
