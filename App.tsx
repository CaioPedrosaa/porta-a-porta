import React from 'react';
import { Pressable, SafeAreaView, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import {
  Avatar,
  Button,
  EmptyState,
  Field,
  List,
  ListRow,
  Price,
  SectionHeader,
  StatusPill,
  statusOf,
  TabBar,
  Text,
  formatBRL,
  type Tab,
} from './src/components';
import { radius, spacing, touchTarget, useTheme } from './src/theme';
import { useAppState } from './src/data/useAppState';
import { currentMonthLabel, dateTime } from './src/lib/format';

const money = formatBRL;

const TABS: Tab<'home' | 'orders' | 'cart' | 'profile'>[] = [
  { key: 'home', icon: 'storefront-outline', label: 'Vitrine' },
  { key: 'orders', icon: 'receipt-outline', label: 'Pedidos' },
  { key: 'cart', icon: 'cart-outline', label: 'Carrinho' },
  { key: 'profile', icon: 'person-outline', label: 'Perfil' },
];

export default function App(){
 const {
  screen, setScreen, search, setSearch, cart, orders, sellerOrders,
  message, setMessage, products, activeSellerProducts, filtered,
  productTitle, setProductTitle, productDescription, setProductDescription,
  productPrice, setProductPrice, productImage, setProductImage,
  editingProductId, setEditingProductId,
  recentSales, salesSummary, dailyRevenue, monthlyRevenue, monthlySales,
  selectedChat, chatMessages, currentUserId, chats, sellerRating,
  reviewOrder, reviewScore, setReviewScore, reviewComment, setReviewComment,
  reviewSaving,
  loadSellerOrders, loadSellerProducts, saveSellerProduct,
  handleDeactivateSellerProduct, openReview, submitReview, openChats,
  openSellerConversation, loadConversation, loadSellerSummary,
  add, checkout, advance, handleSendMessage,
 } = useAppState();
 const t = useTheme();

 return (
  <SafeAreaView style={{flex:1,backgroundColor:t.colors.surface2}}>
   <View style={{flex:1}}>

    <View style={{height:64,paddingHorizontal:spacing.lg,flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
     <View>
      <Text role="store">Porta a Porta</Text>
      <Text role="meta">Compre de quem mora perto</Text>
     </View>

     <Pressable
      onPress={openChats}
      accessibilityRole="button"
      accessibilityLabel="Abrir mensagens"
      hitSlop={spacing.md}
      style={({pressed})=>({width:touchTarget,height:touchTarget,alignItems:'flex-end',justifyContent:'center',opacity:pressed?0.6:1})}
     >
      <Ionicons name="chatbubble-ellipses-outline" size={24} color={t.colors.ink as string}/>
     </Pressable>
    </View>

    {screen==='home'&&
     <ScrollView contentContainerStyle={{paddingBottom:spacing.xxl}}>
      <Text role="screen" style={{paddingHorizontal:spacing.lg,marginBottom:spacing.md}}>
       Produtos da vizinhança
      </Text>

      <View style={{paddingHorizontal:spacing.lg,marginBottom:spacing.md}}>
       <Field
        value={search}
        onChangeText={setSearch}
        placeholder="Buscar produto"
        accessibilityLabel="Buscar produto"
        icon="search"
        shape="pill"
        autoCorrect={false}
       />
      </View>

      <List
       empty={
        <EmptyState
         icon="storefront-outline"
         title={search?'Nada com esse nome':'Nenhum produto por aqui ainda'}
         message={
          search
           ? 'Tente outra palavra ou limpe a busca.'
           : 'Quando um vizinho publicar algo, aparece aqui.'
         }
         action={search?{label:'Limpar busca',onPress:()=>setSearch('')}:undefined}
        />
       }
      >
       {filtered.map((p,i)=>
        <ListRow
         key={p.id}
         title={p.name}
         subtitle={p.seller}
         left={<Avatar uri={p.image||null} size="thumb" shape="rounded"/>}
         lead="thumb"
         right={<Price value={p.price}/>}
         last={i===filtered.length-1}
        >
         <View style={{marginTop:spacing.sm,alignItems:'flex-start'}}>
          <Button
           title="Adicionar"
           size="sm"
           accessibilityLabel={`Adicionar ${p.name} ao carrinho`}
           onPress={()=>add(p)}
          />
         </View>
        </ListRow>
       )}
      </List>
     </ScrollView>
    }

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
       {orders.map((o,i)=>
        <ListRow
         key={o.id}
         title={o.product}
         subtitle={o.seller}
         meta={dateTime(o.orderedAt)}
         left={<Avatar uri={o.image||null} size="thumb" shape="rounded"/>}
         lead="thumb"
         right={<Price value={o.price}/>}
         last={i===orders.length-1}
        >
         <View style={{gap:spacing.sm,marginTop:spacing.xs,alignItems:'flex-start'}}>
          <StatusPill status={o.status}/>

          <View style={{flexDirection:'row',gap:spacing.sm,flexWrap:'wrap'}}>
           {statusOf(o.status)==='FINALIZADO'&&
            <Button
             title="Avaliar pedido"
             variant="ghost"
             size="sm"
             accessibilityLabel={`Avaliar o pedido ${o.id} de ${o.seller}`}
             onPress={()=>openReview(o)}
            />
           }

           <Button
            title="Peça de novo"
            size="sm"
            accessibilityLabel={`Pedir ${o.product} de novo`}
            onPress={()=>{
             const p=products.find(x=>x.name===o.product.split(' + ')[0]);
             if(p)add(p);
            }}
           />
          </View>
         </View>
        </ListRow>
       )}
      </List>
     </ScrollView>
    }

    {screen==='cart'&&
     <ScrollView contentContainerStyle={{paddingBottom:spacing.xxl}}>
      <Text role="screen" style={{paddingHorizontal:spacing.lg,marginBottom:spacing.lg}}>
       Carrinho
      </Text>

      <List
       empty={
        <EmptyState
         icon="cart-outline"
         title="Seu carrinho está vazio"
         message="Escolha algo que um vizinho está fazendo hoje."
         action={{label:'Ver a vitrine',onPress:()=>setScreen('home')}}
        />
       }
      >
       {cart.map((p,i)=>
        <ListRow
         key={`${p.id}-${i}`}
         title={p.name}
         subtitle={p.seller}
         left={<Avatar uri={p.image||null} size="thumb" shape="rounded"/>}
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

        <Button title="Finalizar pedido" wide onPress={checkout}/>
       </View>
      }
     </ScrollView>
    }

    {screen==='profile'&&
     <ScrollView contentContainerStyle={{paddingBottom:spacing.xxl}}>
      <View style={{alignItems:'center',gap:spacing.xs,paddingHorizontal:spacing.lg,paddingBottom:spacing.lg}}>
       <Avatar size="hero" icon="person"/>
       <Text role="screen" style={{marginTop:spacing.sm}}>Meu perfil</Text>
       <Text role="item">Caio Matos</Text>
       <Text role="body">Bloco A • Apartamento 101</Text>
       <Text role="meta">caio@email.com</Text>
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
        last
        onPress={openChats}
       />
      </List>
     </ScrollView>
    }

    {screen==='sellerProfile'&&
     <ScrollView contentContainerStyle={{paddingBottom:spacing.xxl}}>
      <Back title="Perfil do vendedor" onPress={()=>setScreen('profile')}/>

      <View style={{alignItems:'center',gap:spacing.xs,paddingHorizontal:spacing.lg}}>
       <Avatar size="hero" icon="storefront"/>
       <Text role="store" style={{marginTop:spacing.sm,textAlign:'center'}}>
        Padaria da dona Roberta
       </Text>
       {sellerRating.totalAvaliacoes === 0
        ? <Text role="body">Sem avaliações ainda</Text>
        : <View style={{flexDirection:'row',alignItems:'center',gap:spacing.xs}}>
           <Ionicons name="star" size={15} color={t.gold as string}/>
           <Text role="body">
            {`${sellerRating.media.toFixed(1).replace('.', ',')} • ${
              sellerRating.totalAvaliacoes === 1
               ? '1 avaliação'
               : `${sellerRating.totalAvaliacoes} avaliações`
             }`}
           </Text>
          </View>
       }
       <Text role="meta">Bloco A • funciona de 08h às 19h</Text>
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
         left={<Avatar uri={p.foto_url} size="thumb" shape="rounded"/>}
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
      <Back
       title={editingProductId!==null?'Editar produto':'Novo produto'}
       onPress={()=>{
        setScreen('sellerProfile');
        setProductTitle('');
        setProductDescription('');
        setProductPrice('');
        setProductImage('');
        setEditingProductId(null);
       }}
      />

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
      <Back
       title="Dashboard de vendas"
       onPress={()=>{
        setScreen('sellerProfile');
        loadSellerOrders();
        loadSellerProducts();
       }}
      />

      <View style={{paddingHorizontal:spacing.lg,gap:2}}>
       <Text role="store">Padaria da dona Roberta</Text>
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
         left={<Avatar uri={sale.imagem} size="thumb" shape="rounded"/>}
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
      <Back title="Avaliar pedido" onPress={()=>setScreen('orders')}/>

      <List>
       <ListRow
        title={reviewOrder.seller}
        subtitle={reviewOrder.product}
        meta={`Pedido #${reviewOrder.id} • ${money(reviewOrder.price)}`}
        left={<Avatar uri={reviewOrder.image||null} size="thumb" shape="rounded"/>}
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
      <Back title="Mensagens" onPress={()=>setScreen('profile')}/>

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
      <Back title={selectedChat.name} onPress={openChats}/>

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
     tabs={TABS.map(tab=>tab.key==='cart'?{...tab,badge:cart.length}:tab)}
     active={
      screen==='profile'||screen==='sellerProfile'||screen==='sellerDashboard'||screen==='sellerProductForm'
       ? 'profile'
       : screen==='home'||screen==='orders'||screen==='cart'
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
