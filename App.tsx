import React from 'react';
import { ActivityIndicator, Image, Modal, Pressable, SafeAreaView, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import { BricolageGrotesque_600SemiBold } from '@expo-google-fonts/bricolage-grotesque';
import {
  Inter_300Light,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';

import {
  Avatar,
  Button,
  EmptyState,
  List,
  ListRow,
  Price,
  Text,
  formatBRL,
  hairlineWidth,
} from './src/components';
import { radius, spacing, touchTarget, useTheme } from './src/theme';
import { useAppState } from './src/data/useAppState';
import { RootNavigator, navigateToScreen } from './src/navigation';
import { OrderSheet } from './src/screens';
import type { Product } from './src/data/types';
import { resolveImage } from './src/images/catalog';

// The view alone, and less of it every time: where you go is decided by the
// navigator in `src/navigation/`, and what the app knows lives in
// `useAppState`. What is left here are the three sheets -- the item's, the
// cart's and an order's -- because a sheet is not a route: you come in, check
// and leave without leaving where you were (DESIGN.md section 12.7). The
// order's body lives in `OrderSheet`; what is here is the modal around it.
export default function App(){
 const app = useAppState();
 const { booting, cart, add, orderDetail, closeOrderDetail, openReview } = app;
 const t = useTheme();
 const [cartOpen,setCartOpen] = React.useState(false);
 const [sheetItem,setSheetItem] = React.useState<Product|null>(null);
 const [sheetQty,setSheetQty] = React.useState(1);

 const [fontsReady] = useFonts({
  BricolageGrotesque_600SemiBold,
  Inter_300Light,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
 });

 // Nothing with a glyph in it may be drawn before the families are registered.
 // Every role in the type scale names one, and text measured against a family
 // the system does not have yet keeps the fallback's advance widths: the string
 // then renders in the real font, wider, and the last letter is clipped inside
 // its own frame -- "Adicionar" came out "Adicional", "R$ 29,50" lost the zero.
 // So the font gate shows a spinner, and only the database gate gets a line of
 // text, by which point the fonts are in memory.
 if (!fontsReady) return <Booting silent/>;
 if (booting) return <Booting/>;

 return (
  <SafeAreaProvider>
   <SafeAreaView style={{flex:1,backgroundColor:t.colors.surface2}}>

    <RootNavigator
     app={app}
     onOpenCart={()=>setCartOpen(true)}
     onPickItem={(p)=>{setSheetQty(1);setSheetItem(p);}}
    />

    {/* The item sheet: the cart's only way in (DESIGN.md section 5). */}
    <Modal
     visible={sheetItem!==null}
     animationType="slide"
     presentationStyle="pageSheet"
     onRequestClose={()=>setSheetItem(null)}
    >
     {sheetItem&&(()=>{const sheetPhoto=resolveImage(sheetItem.image);return(
      <View style={{flex:1,backgroundColor:t.colors.surface2}}>
       <ScrollView contentContainerStyle={{paddingBottom:spacing.xl}}>
        {/* The photo takes the sheet's whole top, with no bar above it: it is
            the first thing that decides whether the person wants the item
            (proposal, `sheet` screen). The close button floats over it, on a
            dark disc that works over both a light and a dark photo. With no
            photo, the same tinted block the lists use. */}
        {sheetPhoto
         ? <Image source={sheetPhoto} style={{width:'100%',height:270}}/>
         : <View style={{width:'100%',height:270,backgroundColor:t.brandSoft,alignItems:'center',justifyContent:'center'}}>
            <Ionicons name="pricetag" size={52} color={t.brand as string}/>
           </View>
        }

        <View style={{paddingHorizontal:spacing.lg,paddingTop:spacing.lg,gap:spacing.sm}}>
         <Text role="store">{sheetItem.name}</Text>
         {!!sheetItem.description&&<Text role="body">{sheetItem.description}</Text>}
         <Price value={sheetItem.price} size="total"/>
         <Text role="meta">{`${sheetItem.seller} • o pagamento é combinado na entrega`}</Text>
        </View>
       </ScrollView>

       <Pressable
        onPress={()=>setSheetItem(null)}
        accessibilityRole="button"
        accessibilityLabel="Fechar"
        hitSlop={spacing.sm}
        style={({pressed})=>({position:'absolute',top:spacing.md,right:spacing.md,width:36,height:36,borderRadius:18,backgroundColor:t.mediaScrim,alignItems:'center',justifyContent:'center',opacity:pressed?0.7:1})}
       >
        <Ionicons name="close" size={20} color={t.inkOnMedia}/>
       </Pressable>

       <View style={{flexDirection:'row',alignItems:'center',gap:spacing.md,paddingHorizontal:spacing.lg,paddingTop:spacing.md,paddingBottom:spacing.xl,borderTopWidth:hairlineWidth,borderTopColor:t.colors.line as string}}>
        <View style={{flexDirection:'row',alignItems:'center',gap:spacing.md,borderWidth:hairlineWidth,borderColor:t.colors.line as string,borderRadius:radius.pill,paddingHorizontal:spacing.sm}}>
         <Pressable
          onPress={()=>setSheetQty(q=>Math.max(1,q-1))}
          disabled={sheetQty===1}
          accessibilityRole="button"
          accessibilityLabel="Tirar um"
          style={({pressed})=>({width:touchTarget,height:touchTarget,alignItems:'center',justifyContent:'center',opacity:sheetQty===1?0.3:pressed?0.6:1})}
         >
          <Ionicons name="remove" size={20} color={t.colors.ink as string}/>
         </Pressable>

         <Text role="item" accessibilityLabel={`${sheetQty} ${sheetQty===1?'unidade':'unidades'}`}>{sheetQty}</Text>

         <Pressable
          onPress={()=>setSheetQty(q=>Math.min(20,q+1))}
          accessibilityRole="button"
          accessibilityLabel="Pôr mais um"
          style={({pressed})=>({width:touchTarget,height:touchTarget,alignItems:'center',justifyContent:'center',opacity:pressed?0.6:1})}
         >
          <Ionicons name="add" size={20} color={t.colors.ink as string}/>
         </Pressable>
        </View>

        <View style={{flex:1}}>
         <Button
          title={`Adicionar · ${formatBRL(sheetItem.price*sheetQty)}`}
          wide
          accessibilityLabel={`Adicionar ${sheetQty} ${sheetItem.name} ao carrinho`}
          onPress={()=>{
           for(let n=0;n<sheetQty;n++)add(sheetItem);
           setSheetItem(null);
          }}
         />
        </View>
       </View>
      </View>
     );})()}
    </Modal>

    <Modal
     visible={cartOpen}
     animationType="slide"
     presentationStyle="pageSheet"
     onRequestClose={()=>setCartOpen(false)}
    >
     <SafeAreaView style={{flex:1,backgroundColor:t.colors.surface2}}>
      <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:spacing.lg,height:56}}>
       <Text role="store">Seu pedido</Text>
       <Pressable
        onPress={()=>setCartOpen(false)}
        accessibilityRole="button"
        accessibilityLabel="Fechar o carrinho"
        hitSlop={spacing.md}
        style={({pressed})=>({width:touchTarget,height:touchTarget,alignItems:'flex-end',justifyContent:'center',opacity:pressed?0.6:1})}
       >
        <Ionicons name="close" size={24} color={t.colors.ink2 as string}/>
       </Pressable>
      </View>

     <ScrollView contentContainerStyle={{paddingBottom:spacing.xxl}}>
      <List
       empty={
        <EmptyState
         icon="cart-outline"
         title="Seu carrinho está vazio"
         message="Escolha algo que um vizinho está fazendo hoje."
         action={{label:'Ver a vitrine',onPress:()=>{setCartOpen(false);navigateToScreen('home');}}}
        />
       }
      >
       {cart.map((p,i)=>
        <ListRow
         key={`${p.id}-${i}`}
         title={p.name}
         subtitle={p.seller}
         left={<Avatar source={resolveImage(p.image)} size="thumb" shape="rounded"/>}
         lead="thumb"
         right={<Price value={p.price}/>}
         last={i===cart.length-1}
        />
       )}
      </List>

      {!!cart.length&&
       <View style={{paddingHorizontal:spacing.lg,paddingTop:spacing.lg,gap:spacing.md}}>
        <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'baseline'}}>
         <Text role="item">Total</Text>
         <Price value={cart.reduce((a,p)=>a+p.price,0)} size="total"/>
        </View>

        {/* O sheet não finaliza mais nada: ele leva para a revisão, que é
            onde o pedido é confirmado (DESIGN.md 12.8). */}
        <Button
         title="Revisar pedido"
         wide
         onPress={()=>{setCartOpen(false);navigateToScreen('checkout');}}
        />
       </View>
      }
     </ScrollView>
     </SafeAreaView>
    </Modal>

    {/* O detalhe de um pedido, aberto pela linha da aba Pedidos. */}
    <Modal
     visible={orderDetail!==null}
     animationType="slide"
     presentationStyle="pageSheet"
     onRequestClose={closeOrderDetail}
    >
     {orderDetail&&
      <OrderSheet
       detail={orderDetail}
       onClose={closeOrderDetail}
       onReview={()=>{
        // Fecha antes de navegar: a tela de avaliação é da aba Pedidos, que
        // está embaixo deste sheet -- navegar sem fechar deixaria o sheet por
        // cima dela.
        closeOrderDetail();
        openReview(orderDetail.order);
       }}
      />
     }
    </Modal>

   </SafeAreaView>
  </SafeAreaProvider>
 )
}

function Booting({silent=false}:{silent?:boolean}){
 const t = useTheme();

 return (
  <SafeAreaView style={{flex:1,backgroundColor:t.colors.surface2,alignItems:'center',justifyContent:'center'}}>
   {silent
    ? <ActivityIndicator accessibilityLabel="Carregando"/>
    : <Text role="meta">Abrindo o condomínio…</Text>}
  </SafeAreaView>
 );
}
