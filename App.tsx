import React from 'react';
import { ActivityIndicator, Image, Modal, Pressable, SafeAreaView, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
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
  Field,
  List,
  ListRow,
  MemberPill,
  Price,
  RoleBadge,
  SectionHeader,
  StatusPill,
  statusOf,
  TabBar,
  Text,
  formatBRL,
  hairlineWidth,
  type Tab,
} from './src/components';
import { radius, spacing, touchTarget, useTheme, weight } from './src/theme';
import { useAppState } from './src/data/useAppState';
import { resolveImage } from './src/images/catalog';
import type { Product } from './src/data/types';
import { currentMonthLabel, dateTime } from './src/lib/format';

const money = formatBRL;

// Quatro abas fixas, e o carrinho não é uma delas: ele é um destino momentâneo
// -- você entra, confere e sai -- então vive no header como sheet, e a aba que
// sobra fica com Mensagens, que é um lugar onde se volta (DESIGN.md seção 5).
const TABS: Tab<'home' | 'orders' | 'chat' | 'profile'>[] = [
  { key: 'home', icon: 'storefront-outline', label: 'Vitrine' },
  { key: 'orders', icon: 'receipt-outline', label: 'Pedidos' },
  { key: 'chat', icon: 'chatbubble-ellipses-outline', label: 'Mensagens' },
  { key: 'profile', icon: 'person-outline', label: 'Perfil' },
];

export default function App(){
 const app = useAppState();
 const {
  booting, account, isSindico,
  screen, setScreen, search, setSearch, cart, orders, sellerOrders,
  message, setMessage, products, activeSellerProducts,
  filteredStores, selectedStore, storeMenu, storeLoading, openStore, closeStore,
  productTitle, setProductTitle, productDescription, setProductDescription,
  productPrice, setProductPrice, productImage, setProductImage,
  editingProductId, setEditingProductId,
  recentSales, salesSummary, dailyRevenue, monthlyRevenue, monthlySales,
  selectedChat, chatMessages, currentUserId, chats, sellerRating,
  confirmSignOut, openResidents, pendingResidents, confirmedResidents,
  invite, decideResident, renewInvite,
  reviewOrder, reviewScore, setReviewScore, reviewComment, setReviewComment,
  reviewSaving,
  loadSellerOrders, loadSellerProducts, saveSellerProduct,
  handleDeactivateSellerProduct, openReview, submitReview, openChats,
  openSellerConversation, loadConversation, loadSellerSummary,
  add, checkout, advance, handleSendMessage,
 } = app;
 const t = useTheme();

 // A capa e o logo da loja aberta mostram a mesma foto: resolve uma vez.
 const storePhoto = resolveImage(selectedStore?.photo);
 const [cartOpen,setCartOpen] = React.useState(false);
 const [sheetItem,setSheetItem] = React.useState<Product|null>(null);
 const [sheetQty,setSheetQty] = React.useState(1);

 // Por onde se volta, por tela. `null` é uma raiz de aba, e raiz não tem volta:
 // é isso que decide se o header mostra a identidade do condomínio ou a seta.
 const back =
  screen==='store' ? {title:'Lojas da vizinhança',onPress:closeStore}
  : screen==='residents' ? {title:'Moradores',onPress:()=>setScreen('profile')}
  : screen==='sellerProfile' ? {title:'Perfil do vendedor',onPress:()=>setScreen('profile')}
  : screen==='review' ? {title:'Avaliar pedido',onPress:()=>setScreen('orders')}
  : screen==='conversation'&&selectedChat ? {title:selectedChat.name,onPress:openChats}
  : screen==='sellerProductForm' ? {
     title:editingProductId!==null?'Editar produto':'Novo produto',
     onPress:()=>{
      setScreen('sellerProfile');
      setProductTitle('');
      setProductDescription('');
      setProductPrice('');
      setProductImage('');
      setEditingProductId(null);
     },
    }
  : screen==='sellerDashboard' ? {
     title:'Dashboard de vendas',
     onPress:()=>{
      setScreen('sellerProfile');
      loadSellerOrders();
      loadSellerProducts();
     },
    }
  : null;

 const [fontsReady] = useFonts({
  BricolageGrotesque_600SemiBold,
  Inter_300Light,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
 });

 // The session decides which app exists. Nobody reaches the showcase without
 // one, and whoever the síndico has not confirmed yet reaches the waiting
 // screen and nothing else (P1 items 4.2 and 4.5).
 // Nothing with a glyph in it may be drawn before the families are registered.
 // Every role in the type scale names one, and text measured against a family
 // the system does not have yet keeps the fallback's advance widths: the string
 // then renders in the real font, wider, and the last letter is clipped inside
 // its own frame -- "Adicionar" came out "Adicional", "R$ 29,50" lost the zero.
 // So the font gate shows a spinner, and only the database gate gets a line of
 // text, by which point the fonts are in memory.
 if (!fontsReady) return <Booting silent/>;
 if (booting) return <Booting/>;

 if (!account) return (
  <SafeAreaView style={{flex:1,backgroundColor:t.colors.surface2}}>
   {screen==='invite' ? <InviteScreen app={app}/>
    : screen==='signup' ? <SignupScreen app={app}/>
    : <LoginScreen app={app}/>}
  </SafeAreaView>
 );

 if (account.status!=='CONFIRMADO') return (
  <SafeAreaView style={{flex:1,backgroundColor:t.colors.surface2}}>
   <WaitingScreen app={app}/>
  </SafeAreaView>
 );

 return (
  <SafeAreaView style={{flex:1,backgroundColor:t.colors.surface2}}>
   <View style={{flex:1}}>

    {/* O header existe na vitrine, que precisa do carrinho à mão, e em toda
        tela em que se entrou, que precisa da volta. Nas outras abas o título
        da própria tela já diz onde você está, e uma barra repetindo isso só
        rouba altura. */}
    {(screen==='home'||back)&&
     <AppBar back={back} cartCount={cart.length} onCart={()=>setCartOpen(true)}/>
    }

    {/* The showcase and the store stay mounted together, and the one behind
        goes away with `display:'none'` instead of unmounting: an unmounted
        ScrollView comes back at the top, and coming back from a store has to
        return the list where it was (plano-p2.md item 10). */}
    {(screen==='home'||screen==='store')&&
     <View style={{flex:1,display:screen==='home'?'flex':'none'}}>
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
     </View>
    }

    {screen==='store'&&selectedStore&&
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
          <Text role="store">{selectedStore.name}</Text>
          <Rating rating={selectedStore.rating} reviews={selectedStore.reviews}/>
         </View>
        </View>

        <View style={{flexDirection:'row',gap:spacing.xl,paddingTop:spacing.md,borderTopWidth:hairlineWidth,borderTopColor:t.colors.line as string}}>
         <View style={{gap:1}}>
          <Text role="meta">Unidade</Text>
          <Text role="item">{selectedStore.unit}</Text>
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
          onPress={()=>{setSheetQty(1);setSheetItem(p);}}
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
         onPress={()=>setCartOpen(true)}
        />
       </View>
      }
     </View>
    }

    {/* Sheet do item: a única porta de entrada do carrinho (DESIGN.md seção 5). */}
    <Modal
     visible={sheetItem!==null}
     animationType="slide"
     presentationStyle="pageSheet"
     onRequestClose={()=>setSheetItem(null)}
    >
     {sheetItem&&(()=>{const sheetPhoto=resolveImage(sheetItem.image);return(
      <View style={{flex:1,backgroundColor:t.colors.surface2}}>
       <ScrollView contentContainerStyle={{paddingBottom:spacing.xl}}>
        {/* A foto ocupa o topo inteiro do sheet, sem barra acima dela: é a
            primeira coisa que decide se a pessoa quer o item (proposta, tela
            `sheet`). O fechar flutua sobre ela, num disco escuro que funciona
            tanto sobre foto clara quanto escura. Sem foto, o mesmo bloco
            tingido das listas. */}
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

    {screen==='orders'&&
     <ScrollView contentContainerStyle={{paddingBottom:spacing.xxl}}>
      <Text role="screen" style={{paddingHorizontal:spacing.lg,marginBottom:spacing.lg}}>
       Meus pedidos
      </Text>

      <List
       empty={
        <EmptyState
         icon="receipt-outline"
         title="Nenhum pedido ainda"
         message="O que você pedir dos vizinhos aparece aqui."
         action={{label:'Ver a vitrine',onPress:()=>setScreen('home')}}
        />
       }
      >
       {/* O status sobe para a direita da linha e preço e ações dividem um
           rodapé só. Empilhar pílula e dois botões dentro da coluna do meio
           era o que fazia o card inchar e os botões quebrarem linha. */}
       {orders.map((o,i)=>
        <ListRow
         key={o.id}
         title={o.product}
         subtitle={o.seller}
         meta={dateTime(o.orderedAt)}
         left={<Avatar source={resolveImage(o.image)} size="thumb" shape="rounded"/>}
         lead="thumb"
         right={<StatusPill status={o.status}/>}
         last={i===orders.length-1}
         footer={
          <View style={{flexDirection:'row',alignItems:'center',gap:spacing.sm}}>
           <Price value={o.price} size="sm"/>
           <View style={{flex:1,minWidth:0}}/>

           {statusOf(o.status)==='FINALIZADO'&&
            <Button
             title="Avaliar"
             size="sm"
             accessibilityLabel={`Avaliar o pedido ${o.id} de ${o.seller}`}
             onPress={()=>openReview(o)}
            />
           }

           <Button
            title="Peça de novo"
            variant="ghost"
            size="sm"
            accessibilityLabel={`Pedir ${o.product} de novo`}
            onPress={()=>{
             const p=products.find(x=>x.name===o.product.split(' + ')[0]);
             if(p)add(p);
            }}
           />
          </View>
         }
        />
       )}
      </List>
     </ScrollView>
    }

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
         action={{label:'Ver a vitrine',onPress:()=>{setCartOpen(false);setScreen('home');}}}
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

        <Button title="Finalizar pedido" wide onPress={()=>{setCartOpen(false);checkout();}}/>
       </View>
      }
     </ScrollView>
     </SafeAreaView>
    </Modal>

    {screen==='profile'&&
     <ScrollView contentContainerStyle={{paddingBottom:spacing.xxl}}>
      <View style={{alignItems:'center',gap:spacing.xs,paddingHorizontal:spacing.lg,paddingBottom:spacing.lg}}>
       <Avatar size="hero" icon="person"/>
       <Text role="screen" style={{marginTop:spacing.sm}}>Meu perfil</Text>
       <Text role="item">{account.nome}</Text>
       <Text role="body">{`${account.blocoUnidade} • ${account.nomeCondominio}`}</Text>
       <Text role="meta">{account.email}</Text>
      </View>

      <List>
       <ListRow
        title="Perfil de vendedor"
        subtitle="Gerencie sua loja, produtos e informações"
        left={<Avatar icon="storefront-outline"/>}
        chevron
        onPress={()=>{
         setScreen('sellerProfile');
         loadSellerProducts();
         loadSellerOrders();
        }}
       />

       <ListRow
        title="Dashboard de vendas"
        subtitle="Acompanhe pedidos, receita e ticket médio"
        left={<Avatar icon="bar-chart-outline"/>}
        chevron
        onPress={()=>{
         setScreen('sellerDashboard');
         loadSellerSummary();
        }}
       />

       <ListRow
        title="Mensagens"
        subtitle="Converse com compradores e vendedores"
        left={<Avatar icon="chatbubbles-outline"/>}
        chevron
        onPress={openChats}
       />

       {/* Linha de síndico: selo de papel e só para quem é (DESIGN.md 5). */}
       {isSindico&&
        <ListRow
         title="Moradores e convites"
         subtitle="Confirme quem mora no prédio e distribua o código"
         left={<Avatar icon="people-outline"/>}
         right={<RoleBadge label="síndico"/>}
         chevron
         onPress={openResidents}
        />
       }

       <ListRow
        title="Sair da conta"
        subtitle={account.email}
        left={<Avatar icon="log-out-outline"/>}
        last
        accessibilityLabel="Sair da conta"
        onPress={confirmSignOut}
       />
      </List>
     </ScrollView>
    }

    {screen==='residents'&&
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
    }

    {screen==='sellerProfile'&&
     <ScrollView contentContainerStyle={{paddingBottom:spacing.xxl}}>
      <View style={{alignItems:'center',gap:spacing.xs,paddingHorizontal:spacing.lg}}>
       <Avatar size="hero" icon="storefront"/>
       <Text role="store" style={{marginTop:spacing.sm,textAlign:'center'}}>
        {`Loja de ${account.nome}`}
       </Text>
       <Rating rating={sellerRating.media} reviews={sellerRating.totalAvaliacoes}/>
       <Text role="meta">{`${account.blocoUnidade} • combine a retirada pelo chat`}</Text>
      </View>

      <SectionHeader title="Sobre a loja"/>
      <Text role="body" style={{paddingHorizontal:spacing.lg}}>
       Produtos artesanais preparados pelos moradores do condomínio. Faça seu pedido e combine a retirada ou entrega pelo chat.
      </Text>

      <SectionHeader title="Pedidos recebidos"/>
      <List
       empty={
        <EmptyState
         icon="receipt-outline"
         title="Nenhum pedido recebido"
         message="Quando um vizinho pedir, ele aparece aqui."
        />
       }
      >
       {sellerOrders.map((pedido,i)=>
        <ListRow
         key={pedido.id}
         title={`Pedido #${pedido.id}`}
         subtitle={pedido.produtos}
         meta={`${pedido.nome_comprador} • ${pedido.bloco_unidade}`}
         right={<Price value={pedido.total}/>}
         last={i===sellerOrders.length-1}
        >
         <View style={{gap:spacing.sm,marginTop:spacing.xs,alignItems:'flex-start'}}>
          <StatusPill status={pedido.status_entrega}/>

          <View style={{flexDirection:'row',gap:spacing.sm,flexWrap:'wrap'}}>
           {pedido.status_entrega!=='FINALIZADO'&&
            <Button
             title="Avançar status"
             size="sm"
             accessibilityLabel={`Avançar o status do pedido ${pedido.id}`}
             onPress={()=>advance(pedido.id)}
            />
           }

           <Button
            title="Conversar"
            variant="ghost"
            size="sm"
            accessibilityLabel={`Conversar com ${pedido.nome_comprador} sobre o pedido ${pedido.id}`}
            onPress={()=>openSellerConversation(pedido)}
           />
          </View>
         </View>
        </ListRow>
       )}
      </List>

      <SectionHeader
       title="Produtos ativos"
       action={{
        label:'Adicionar',
        onPress:()=>{
         setProductTitle('');
         setProductDescription('');
         setProductPrice('');
         setProductImage('');
         setEditingProductId(null);
         setScreen('sellerProductForm');
        },
       }}
      />

      <Text role="meta" style={{paddingHorizontal:spacing.lg,marginBottom:spacing.sm}}>
       {activeSellerProducts.length}/15 produtos ativos
      </Text>

      <List
       empty={
        <EmptyState
         icon="pricetag-outline"
         title="Nenhum produto ativo"
         message="Cadastre o que você faz para os vizinhos verem."
         action={{label:'Adicionar produto',onPress:()=>setScreen('sellerProductForm')}}
        />
       }
      >
       {activeSellerProducts.map((p,i)=>
        <ListRow
         key={p.id}
         title={p.titulo}
         subtitle={p.descricao??undefined}
         left={<Avatar source={resolveImage(p.foto_url)} size="thumb" shape="rounded"/>}
         lead="thumb"
         right={<Price value={p.preco}/>}
         last={i===activeSellerProducts.length-1}
        >
         <View style={{flexDirection:'row',gap:spacing.sm,marginTop:spacing.sm,flexWrap:'wrap'}}>
          <Button
           title="Editar"
           variant="ghost"
           size="sm"
           accessibilityLabel={`Editar ${p.titulo}`}
           onPress={()=>{
            setProductTitle(p.titulo);
            setProductDescription(p.descricao??'');
            setProductPrice(String(p.preco).replace('.',','));
            setProductImage(p.foto_url??'');
            setEditingProductId(p.id);
            setScreen('sellerProductForm');
           }}
          />

          <Button
           title="Desativar"
           variant="danger"
           size="sm"
           accessibilityLabel={`Desativar ${p.titulo}`}
           onPress={()=>handleDeactivateSellerProduct(p.id)}
          />
         </View>
        </ListRow>
       )}
      </List>

      <View style={{paddingHorizontal:spacing.lg,paddingTop:spacing.xl}}>
       <Button
        title="Abrir dashboard de vendas"
        variant="ghost"
        wide
        onPress={()=>{
         setScreen('sellerDashboard');
         loadSellerSummary();
        }}
       />
      </View>
     </ScrollView>
    }

    {screen==='sellerProductForm'&&
     <ScrollView contentContainerStyle={{paddingBottom:spacing.xxl}}>
      <View style={{paddingHorizontal:spacing.lg,gap:spacing.lg}}>
       <Field
        label="Nome do produto"
        value={productTitle}
        onChangeText={setProductTitle}
        placeholder="Ex.: Bolo de cenoura"
       />

       <Field
        label="Descrição"
        value={productDescription}
        onChangeText={setProductDescription}
        placeholder="Descreva seu produto"
        multiline
        rows={2}
       />

       <Field
        label="Preço (R$)"
        value={productPrice}
        onChangeText={setProductPrice}
        placeholder="Ex.: 25,90"
        keyboardType="decimal-pad"
       />

       <Field
        label="URL da foto"
        value={productImage}
        onChangeText={setProductImage}
        placeholder="https://..."
        autoCapitalize="none"
       />

       <Button
        title={editingProductId!==null?'Salvar alterações':'Cadastrar produto'}
        wide
        onPress={saveSellerProduct}
       />
      </View>
     </ScrollView>
    }

    {screen==='sellerDashboard'&&
     <ScrollView contentContainerStyle={{paddingBottom:spacing.xxl}}>
      <View style={{paddingHorizontal:spacing.lg,gap:2}}>
       <Text role="store">{`Loja de ${account.nome}`}</Text>
       <Text role="meta">Visão geral • {currentMonthLabel()}</Text>
      </View>

      <View style={{flexDirection:'row',gap:spacing.sm,paddingHorizontal:spacing.lg,marginTop:spacing.lg}}>
       <Metric
        title="Receita do dia"
        value={formatBRL(dailyRevenue)}
        icon="trending-up-outline"
       />
       <Metric
        title="Pedidos finalizados"
        value={String(salesSummary.totalPedidos)}
        icon="cart-outline"
       />
       <Metric
        title="Ticket médio"
        value={formatBRL(
         salesSummary.totalPedidos>0
          ? salesSummary.faturamentoTotal/salesSummary.totalPedidos
          : 0
        )}
        icon="analytics-outline"
       />
      </View>

      <SectionHeader title="Receita mensal"/>

      <View style={{paddingHorizontal:spacing.lg,gap:spacing.sm}}>
       <Text role="meta">
        Total de vendas finalizadas no mês: {formatBRL(monthlyRevenue)}
       </Text>

       <MonthlyChart data={monthlySales}/>
      </View>

      <SectionHeader title="Vendas recentes"/>

      <List
       empty={
        <EmptyState
         icon="analytics-outline"
         title="Nenhuma venda encontrada"
         message="As vendas finalizadas da loja aparecem aqui."
        />
       }
      >
       {recentSales.map((sale,i)=>
        <ListRow
         key={sale.pedidoId}
         title={`Pedido #${sale.pedidoId}`}
         subtitle={sale.produtos}
         meta={`${sale.comprador} • ${new Date(sale.dataPedido).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}`}
         left={<Avatar source={resolveImage(sale.imagem)} size="thumb" shape="rounded"/>}
         lead="thumb"
         right={
          <View style={{alignItems:'flex-end',gap:spacing.xs}}>
           <Price value={Number(sale.total)}/>
           <StatusPill status={sale.status}/>
          </View>
         }
         last={i===recentSales.length-1}
        />
       )}
      </List>

      <View style={{flexDirection:'row',gap:spacing.md,paddingHorizontal:spacing.lg,paddingTop:spacing.xl}}>
       <Button title="Ver relatório completo" variant="ghost" disabled onPress={()=>{}} style={{flex:1}}/>
       <Button title="Filtrar por data" disabled onPress={()=>{}} style={{flex:1}}/>
      </View>
     </ScrollView>
    }

    {screen==='review'&&reviewOrder&&
     <ScrollView contentContainerStyle={{paddingBottom:spacing.xxl}}>
      <List>
       <ListRow
        title={reviewOrder.seller}
        subtitle={reviewOrder.product}
        meta={`Pedido #${reviewOrder.id} • ${money(reviewOrder.price)}`}
        left={<Avatar source={resolveImage(reviewOrder.image)} size="thumb" shape="rounded"/>}
        lead="thumb"
        last
       />
      </List>

      <SectionHeader title="Que nota você dá?"/>

      <View style={{flexDirection:'row',gap:spacing.sm,paddingHorizontal:spacing.md}}>
       {[1,2,3,4,5].map(nota=>
        <Pressable
         key={nota}
         style={({pressed})=>({width:touchTarget,height:touchTarget,alignItems:'center',justifyContent:'center',opacity:pressed?0.6:1})}
         accessibilityRole="button"
         accessibilityLabel={nota===1?'1 estrela':`${nota} estrelas`}
         accessibilityState={{selected:reviewScore===nota}}
         onPress={()=>setReviewScore(nota)}
        >
         <Ionicons
          name={nota<=reviewScore?'star':'star-outline'}
          size={32}
          color={(nota<=reviewScore?t.gold:t.colors.ink3) as string}
         />
        </Pressable>
       )}
      </View>

      <SectionHeader title="Quer contar o que achou?"/>

      <View style={{paddingHorizontal:spacing.lg,gap:spacing.lg}}>
       <Field
        value={reviewComment}
        onChangeText={setReviewComment}
        placeholder="Opcional, até 500 caracteres"
        accessibilityLabel="Comentário sobre o pedido"
        multiline
        rows={3}
        maxLength={500}
       />

       <Button
        title="Enviar avaliação"
        wide
        loading={reviewSaving}
        disabled={reviewScore===0}
        onPress={submitReview}
       />

       {reviewScore===0&&
        <Text role="meta" style={{textAlign:'center'}}>
         Escolha de 1 a 5 estrelas para poder enviar.
        </Text>
       }
      </View>
     </ScrollView>
    }

    {screen==='chat'&&
     <ScrollView contentContainerStyle={{paddingBottom:spacing.xxl}}>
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
    }

    {screen==='conversation'&&selectedChat&&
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
    }

   {screen !== 'conversation' && (
    <TabBar
     tabs={TABS}
     active={
      screen==='profile'||screen==='sellerProfile'||screen==='sellerDashboard'||screen==='sellerProductForm'||screen==='residents'
       ? 'profile'
       : screen==='store'
       ? 'home'
       : screen==='home'||screen==='orders'||screen==='chat'
       ? screen
       : null
     }
     onSelect={setScreen}
    />
   )}

   </View>
  </SafeAreaView>
 )
}

// Navigation bar: it looks like a title and works as a label, so it is body
// type, not display (DESIGN.md section 3).
// Antes do login não há shell, nem carrinho, nem abas: o convite e o cadastro
// carregam a própria volta.
function Back({title,onPress}:{title:string;onPress:()=>void}){
 const t = useTheme();

 return (
  <View style={{flexDirection:'row',alignItems:'center',paddingHorizontal:spacing.sm,marginBottom:spacing.sm}}>
   <Pressable
    onPress={onPress}
    accessibilityRole="button"
    accessibilityLabel="Voltar"
    style={({pressed})=>({width:touchTarget,height:touchTarget,alignItems:'center',justifyContent:'center',opacity:pressed?0.6:1})}
   >
    <Ionicons name="chevron-back" size={24} color={t.brand as string}/>
   </Pressable>
   <Text role="nav">{title}</Text>
  </View>
 )
}


// O único header do app. Numa raiz de aba ele diz onde você está; em qualquer
// tela em que você entrou, a identidade dá lugar à volta. O carrinho fica à
// direita nos dois casos, porque é alcançável de qualquer lugar.
function AppBar({
 back,
 cartCount,
 onCart,
}:{
 back:{title:string;onPress:()=>void}|null;
 cartCount:number;
 onCart:()=>void;
}){
 const t = useTheme();

 return (
  <View style={{height:64,paddingHorizontal:back?spacing.sm:spacing.lg,flexDirection:'row',alignItems:'center',gap:spacing.xs}}>
   {back
    ? <>
       <Pressable
        onPress={back.onPress}
        accessibilityRole="button"
        accessibilityLabel="Voltar"
        style={({pressed})=>({width:touchTarget,height:touchTarget,alignItems:'center',justifyContent:'center',opacity:pressed?0.6:1})}
       >
        <Ionicons name="chevron-back" size={24} color={t.brand as string}/>
       </Pressable>
       <Text role="nav" numberOfLines={1} style={{flex:1,minWidth:0}}>{back.title}</Text>
      </>
    : <View style={{flex:1,minWidth:0}}>
       <Text role="store" numberOfLines={1}>Porta a Porta</Text>
       <Text role="meta" numberOfLines={1}>Compre de quem mora perto</Text>
      </View>
   }

   <Pressable
    onPress={onCart}
    accessibilityRole="button"
    accessibilityLabel={cartCount?`Abrir o carrinho, ${cartCount} ${cartCount===1?'item':'itens'}`:'Abrir o carrinho, vazio'}
    hitSlop={spacing.md}
    style={({pressed})=>({width:touchTarget,height:touchTarget,alignItems:'flex-end',justifyContent:'center',opacity:pressed?0.6:1})}
   >
    <View>
     <Ionicons name="cart-outline" size={24} color={t.colors.ink as string}/>
     {cartCount>0&&
      <View
       style={{position:'absolute',top:-5,right:-7,minWidth:17,height:17,borderRadius:radius.pill,paddingHorizontal:4,backgroundColor:t.brand,alignItems:'center',justifyContent:'center'}}
      >
       <Text role="meta" tone="inkOn" style={{fontSize:10,...weight(700)}}>{cartCount}</Text>
      </View>
     }
    </View>
   </Pressable>
  </View>
 )
}


// The rating, in the one format the app uses, and "Sem avaliações ainda" when
// there is none -- never a zero, which reads as a bad score instead of an
// absent one (DESIGN.md section 11).
function Rating({rating,reviews}:{rating:number|null;reviews:number}){
 const t = useTheme();

 if (!reviews||rating===null) return <Text role="body">Sem avaliações ainda</Text>;

 return (
  <View style={{flexDirection:'row',alignItems:'center',gap:spacing.xs}}>
   <Ionicons name="star" size={15} color={t.gold as string}/>
   <Text role="body">
    {`${rating.toFixed(1).replace('.',',')} • ${reviews===1?'1 avaliação':`${reviews} avaliações`}`}
   </Text>
  </View>
 );
}


// Metric and MonthlyChart stay local on purpose: the dashboard is rewritten in
// the P2, and only its skeleton is migrated here (plan section 5).
function Metric({
  title,
  value,
  icon,
}: {
  title: string;
  value: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
}) {
  const t = useTheme();

  return (
    <View
      style={{
        flex: 1,
        minWidth: 0,
        minHeight: 108,
        gap: spacing.xs,
        padding: spacing.md,
        borderRadius: radius.md,
        backgroundColor: t.colors.surface3,
        justifyContent: 'space-between',
      }}
    >
      <Text role="meta" numberOfLines={2}>
        {title}
      </Text>

      <Text role="price" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
        {value}
      </Text>

      <Ionicons name={icon} size={20} color={t.colors.ink3 as string} />
    </View>
  );
}

const MONTHS = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];

function MonthlyChart({ data }: { data: { mes: number; faturamento: number }[] }) {
  const t = useTheme();
  const values = MONTHS.map(
    (_, index) => data.find((item) => item.mes === index + 1)?.faturamento ?? 0
  );
  const peak = Math.max(...values, 1);

  return (
    <View
      style={{
        height: 180,
        flexDirection: 'row',
        alignItems: 'flex-end',
        gap: spacing.xs,
        paddingTop: spacing.lg,
      }}
      accessibilityRole="image"
      accessibilityLabel={`Receita por mês. Maior valor: ${formatBRL(peak)}.`}
    >
      {values.map((value, index) => (
        <View
          key={MONTHS[index]}
          style={{
            flex: 1,
            height: '100%',
            justifyContent: 'flex-end',
            alignItems: 'center',
            gap: spacing.xs,
          }}
        >
          <View
            style={{
              width: '60%',
              height: `${Math.max((value / peak) * 100, value > 0 ? 4 : 0)}%`,
              minHeight: value > 0 ? 4 : 0,
              borderTopLeftRadius: spacing.xs,
              borderTopRightRadius: spacing.xs,
              backgroundColor: t.brand,
            }}
          />
          <Text role="meta" style={{ fontSize: 9 }}>
            {MONTHS[index]}
          </Text>
        </View>
      ))}
    </View>
  );
}


// ── Entrada: as telas que existem antes da sessão ──────────────────────────
// Todas compostas do sistema do Bloco 0 (DESIGN.md): Field, Button, Text,
// List e EmptyState. Nenhum hex e nenhum StyleSheet novo.

type AppState = ReturnType<typeof useAppState>;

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

function LoginScreen({app}:{app:AppState}){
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

function InviteScreen({app}:{app:AppState}){
 return (
  <ScrollView contentContainerStyle={{paddingBottom:spacing.xxl}} keyboardShouldPersistTaps="handled">
   <Back title="Entrar no condomínio" onPress={()=>app.setScreen('login')}/>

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

function SignupScreen({app}:{app:AppState}){
 return (
  <ScrollView contentContainerStyle={{paddingBottom:spacing.xxl}} keyboardShouldPersistTaps="handled">
   <Back title="Criar conta" onPress={()=>app.setScreen('invite')}/>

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

// O estado de espera: o protótipo não o cobre, e ele é o que a pessoa vê por
// horas. Diz o que já aconteceu, o que falta, e dá a única ação que existe.
function WaitingScreen({app}:{app:AppState}){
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
