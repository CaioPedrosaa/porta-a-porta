import React from 'react';
import { Image, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Avatar, Button, EmptyState, List, ListRow, Price, Rating, SectionHeader, Text, formatBRL, hairlineWidth } from '../components';
import type { AppState } from '../data/useAppState';
import type { Product, Store } from '../data/types';
import { spacing, useTheme } from '../theme';
import { resolveImage } from '../images/catalog';

// The sheet and the cart sheet live in the App (local state, not the app state),
// so opening them comes in as callbacks.
export function StoreScreen({app, store, onPickItem, onOpenCart}:{
 app:AppState;
 store:Store;
 onPickItem:(product:Product)=>void;
 onOpenCart:()=>void;
}){
 const {cart, storeMenu, storeLoading, closeStore} = app;
 const t = useTheme();

 // A capa e o logo mostram a mesma foto: resolve uma vez.
 const storePhoto = resolveImage(store.photo);

 return (
  <View style={{flex:1}}>
   <ScrollView contentContainerStyle={{paddingBottom:cart.length?96:spacing.xxl}}>
    {/* A capa é o que faz a loja parecer uma loja e não mais uma lista.
        Com foto, ela é a foto; sem foto, o mesmo placeholder tingido do
        DESIGN.md seção 6. */}
    {storePhoto
     ? <Image source={storePhoto} style={{width:'100%',height:116}} resizeMode="cover"/>
     : <View style={{height:116,backgroundColor:t.brandSoft,alignItems:'center',justifyContent:'center'}}>
        <Ionicons name="storefront" size={40} color={t.brand as string}/>
       </View>
    }

    <View style={{paddingHorizontal:spacing.lg,paddingTop:spacing.md,gap:spacing.md}}>
     <View style={{flexDirection:'row',gap:spacing.md,alignItems:'flex-start'}}>
      <Avatar source={storePhoto} size="logo" shape="rounded" icon="storefront"/>

      <View style={{flex:1,minWidth:0,gap:spacing.xs}}>
       <Text role="store">{store.name}</Text>
       <Rating rating={store.rating} reviews={store.reviews}/>
      </View>
     </View>

     <View style={{flexDirection:'row',gap:spacing.xl,paddingTop:spacing.md,borderTopWidth:hairlineWidth,borderTopColor:t.colors.line as string}}>
      <View style={{gap:1}}>
       <Text role="meta">Unidade</Text>
       <Text role="item">{store.unit}</Text>
      </View>
      <View style={{gap:1}}>
       <Text role="meta">Entrega</Text>
       <Text role="item">Combinada no chat</Text>
      </View>
     </View>
    </View>

    <SectionHeader title="Cardápio"/>

    <List
     loading={storeLoading}
     empty={
      <EmptyState
       icon="pricetag-outline"
       title="Essa loja não tem itens no ar"
       message="Volte à vitrine e escolha outro vizinho."
       action={{label:'Ver as lojas',onPress:closeStore}}
      />
     }
    >
     {/* A linha inteira abre o item: o preço fica sob o texto e a foto à
         direita, como na proposta, e nenhum botão divide a célula. */}
     {storeMenu.map((p,i)=>
      <ListRow
       key={p.id}
       title={p.name}
       subtitle={p.description??undefined}
       right={<Avatar source={resolveImage(p.image)} size="thumb" shape="rounded"/>}
       last={i===storeMenu.length-1}
       accessibilityLabel={`${p.name}, ${formatBRL(p.price)}`}
       onPress={()=>onPickItem(p)}
      >
       <View style={{marginTop:spacing.xs,alignItems:'flex-start'}}>
        <Price value={p.price}/>
       </View>
      </ListRow>
     )}
    </List>
   </ScrollView>

   {/* A barra fixa é o caminho de volta ao carrinho sem subir até o header,
       e só existe quando há o que conferir. */}
   {!!cart.length&&
    <View style={{position:'absolute',left:0,right:0,bottom:0,paddingHorizontal:spacing.lg,paddingTop:spacing.md,paddingBottom:spacing.md,backgroundColor:t.colors.surface,borderTopWidth:hairlineWidth,borderTopColor:t.colors.line as string}}>
     <Button
      title={`Ver carrinho · ${cart.length===1?'1 item':`${cart.length} itens`}`}
      wide
      onPress={onOpenCart}
     />
    </View>
   }
  </View>
 );
}
