import React from 'react';
import { ScrollView, View } from 'react-native';

import { Button, Field } from '../components';
import type { AppState } from '../data/useAppState';
import { spacing } from '../theme';

export function SellerProductFormScreen({app}:{app:AppState}){
 const {
  productTitle, setProductTitle, productDescription, setProductDescription,
  productPrice, setProductPrice, productImage, setProductImage,
  editingProductId, saveSellerProduct,
 } = app;

 return (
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
 );
}
