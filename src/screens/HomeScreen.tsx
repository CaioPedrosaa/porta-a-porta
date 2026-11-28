import React from 'react';
import { ScrollView, View } from 'react-native';

import { Avatar, EmptyState, Field, List, ListRow, Rating, SectionHeader } from '../components';
import type { AppState } from '../data/useAppState';
import { spacing } from '../theme';
import { resolveImage } from '../images/catalog';

// The root of the Vitrine tab's stack. Opening a store pushes on top of it, and
// the native stack keeps this screen mounted, so the list comes back where it
// was (plano-p2.md item 10) -- which is what the old visibility wrapper in
// App.tsx imitated by hand.
export function HomeScreen({app}:{app:AppState}){
 const {search, setSearch, filteredStores, openStore} = app;

 return (
  <ScrollView contentContainerStyle={{paddingBottom:spacing.xxl}}>
   <View style={{paddingHorizontal:spacing.lg}}>
    <Field
     value={search}
     onChangeText={setSearch}
     placeholder="Buscar loja ou prato"
     accessibilityLabel="Buscar loja ou prato"
     icon="search"
     shape="pill"
     autoCorrect={false}
    />
   </View>

   {!!filteredStores.length&&
    <SectionHeader
     title={
      search
       ? filteredStores.length===1 ? '1 loja encontrada' : `${filteredStores.length} lojas encontradas`
       : filteredStores.length===1 ? '1 loja no seu condomínio' : `${filteredStores.length} lojas no seu condomínio`
     }
    />
   }

   <List
    empty={
     <EmptyState
      icon="storefront-outline"
      title={search?'Nenhuma loja com esse nome':'Nenhuma loja por aqui ainda'}
      message={
       search
        ? 'Procure pelo nome do vizinho ou de um prato do cardápio dele.'
        : 'Quando um vizinho publicar o primeiro produto, a loja dele aparece aqui.'
      }
      action={search?{label:'Limpar busca',onPress:()=>setSearch('')}:undefined}
     />
    }
   >
    {filteredStores.map((loja,i)=>
     <ListRow
      key={loja.id}
      title={loja.name}
      subtitle={`${loja.items===1?'1 item':`${loja.items} itens`} • ${loja.unit}`}
      left={<Avatar source={resolveImage(loja.photo)} icon="storefront"/>}
      lead="avatar"
      chevron
      accessibilityLabel={`Abrir a ${loja.name}, ${loja.items===1?'1 item':`${loja.items} itens`}`}
      last={i===filteredStores.length-1}
      onPress={()=>openStore(loja)}
     >
      <Rating rating={loja.rating} reviews={loja.reviews}/>
     </ListRow>
    )}
   </List>
  </ScrollView>
 );
}
