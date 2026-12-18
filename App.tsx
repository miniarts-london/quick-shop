import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { StatusBar } from 'expo-status-bar'
import { CartProvider, useCart } from './src/CartContext'
import ProductListScreen from './src/ProductListScreen'
import ProductDetailScreen from './src/ProductDetailScreen'
import CartScreen from './src/CartScreen'
import { StripeProvider } from './src/payments'
import { ProductsProvider } from './src/ProductsContext'
import AdminScreen from './src/AdminScreen'

type Screen =
  | { name: 'list' }
  | { name: 'detail'; productId: number }
  | { name: 'cart' }
  | { name: 'admin' }
  
function Shop() {
  const [screen, setScreen] = useState<Screen>({ name: 'list' })
  const { itemCount } = useCart()

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        {screen.name !== 'list' ? (
          <Pressable onPress={() => setScreen({ name: 'list' })}>
            <Text style={styles.headerButton}>‹ Shop</Text>
          </Pressable>
        ) : (
          <Text style={styles.title}>Shop</Text>
        )}
        <View style={{ flexDirection: 'row', gap: 16 }}>
          <Pressable onPress={() => setScreen({ name: 'admin' })}>
            <Text style={styles.headerButton}>Admin</Text>
          </Pressable>
          <Pressable onPress={() => setScreen({ name: 'cart' })}>
            <Text style={styles.headerButton}>Cart ({itemCount})</Text>
          </Pressable>
        </View>
      </View>

      {screen.name === 'list' && (
        <ProductListScreen onSelect={(productId) => setScreen({ name: 'detail', productId })} />
      )}
      {screen.name === 'detail' && <ProductDetailScreen productId={screen.productId} />}
      {screen.name === 'cart' && <CartScreen />}
      {screen.name === 'admin' && <AdminScreen />}
    </SafeAreaView>
  )
}

export default function App() {
  const publishableKey = process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY;
  
  return (
    <SafeAreaProvider>
      <StripeProvider publishableKey={publishableKey ?? ''}> 
        <ProductsProvider>
          <CartProvider>
            <StatusBar style="auto" />
            <Shop />
          </CartProvider>
        </ProductsProvider>
      </StripeProvider>
    </SafeAreaProvider>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f6f6f6' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderColor: '#e5e5e5' },
  title: { fontSize: 20, fontWeight: '700' },
  headerButton: { fontSize: 16, fontWeight: '600' },
})
