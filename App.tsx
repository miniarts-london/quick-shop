import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { StatusBar } from 'expo-status-bar'
import { ChevronLeft } from 'lucide-react-native'
import { CartProvider, useCart } from './src/CartContext'
import ProductListScreen from './src/ProductListScreen'
import ProductDetailScreen from './src/ProductDetailScreen'
import CartScreen from './src/CartScreen'
import { StripeProvider } from './src/payments'
import { ProductsProvider } from './src/ProductsContext'
import AdminScreen from './src/AdminScreen'
import BottomNav, { NAV_HEIGHT, type Tab } from './src/components/BottomNav'
import { MenuIcon } from './src/components/icons'
import AccountButton from './src/components/AccountButton'
import { colors } from './src/theme'

type Catalogue = 'list' | 'search' | 'favourites'

type Screen =
  | { name: Catalogue | 'cart' | 'admin' } // the bottom-nav tabs
  | { name: 'detail'; productId: number; from: Catalogue }

function Shop() {
  const [screen, setScreen] = useState<Screen>({ name: 'list' })
  // Hearts are kept for this session only (they aren't stored in Supabase).
  const [favorites, setFavorites] = useState<ReadonlySet<number>>(new Set())
  const { itemCount } = useCart()
  const insets = useSafeAreaInsets()

  const navBottom = Math.max(16, insets.bottom)
  const navSpace = NAV_HEIGHT + navBottom + 16
  const catalogue: Catalogue | null =
    screen.name === 'list' || screen.name === 'search' || screen.name === 'favourites' ? screen.name : null
  const activeTab: Tab = screen.name === 'detail' ? screen.from : screen.name

  const toggleFavorite = (id: number) =>
    setFavorites((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      {/* The product list screens draw their own header (brand + sort), as in the Figma design. */}
      {!catalogue && (
      <View style={styles.header}>
        {screen.name === 'detail' ? (
          <Pressable
            onPress={() => setScreen({ name: screen.from })}
            accessibilityRole="button"
            accessibilityLabel="Back"
            style={styles.iconButton}
          >
            <ChevronLeft size={28} color="#000" strokeWidth={1.5} />
          </Pressable>
        ) : (
          <View style={styles.iconButton}>
            <MenuIcon />
          </View>
        )}
        <Text style={styles.brand}>miniarts</Text>
        <AccountButton active={screen.name === 'admin'} onPress={() => setScreen({ name: 'admin' })} />
      </View>
      )}

      <View style={[styles.main, !catalogue && { paddingBottom: navSpace }]}>
        {catalogue && (
          <ProductListScreen
            mode={catalogue}
            onSelect={(productId) => setScreen({ name: 'detail', productId, from: catalogue })}
            favorites={favorites}
            onToggleFavorite={toggleFavorite}
            bottomSpace={navSpace}
            onCloseSearch={() => setScreen({ name: 'list' })}
            onOpenAccount={() => setScreen({ name: 'admin' })}
          />
        )}
        {screen.name === 'detail' && <ProductDetailScreen productId={screen.productId} />}
        {screen.name === 'cart' && <CartScreen />}
        {screen.name === 'admin' && <AdminScreen />}
      </View>

      <BottomNav
        active={activeTab}
        cartCount={itemCount}
        bottomOffset={navBottom}
        onChange={(tab) => setScreen({ name: tab })}
      />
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
  safe: { flex: 1, backgroundColor: colors.appBg },
  header: {
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    backgroundColor: '#fff',
    zIndex: 2, // keeps the list header's shadow from showing over the top bar
  },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 16 },
  brand: { fontWeight: '500', fontSize: 22, letterSpacing: -0.22, color: colors.green },
  main: { flex: 1 },
})
