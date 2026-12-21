import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { ChevronLeft } from 'lucide-react-native'
import { useCart } from '../shared/CartContext'
import { colors } from '../shared/theme'
import CartScreen from '../screens/CartScreen'
import AccountScreen from '../screens/AccountScreen'
import ProductListScreen from './ProductListScreen'
import ProductDetailScreen from './ProductDetailScreen'
import BottomNav, { NAV_HEIGHT, type Tab } from './components/BottomNav'
import { MenuIcon } from './components/icons'
import AccountButton from './components/AccountButton'

type Catalogue = 'list' | 'search' | 'favourites'

type Screen =
  | { name: Catalogue | 'cart' | 'admin' } // the bottom-nav tabs
  | { name: 'detail'; productId: number; from: Catalogue }

type Props = {
  favorites: ReadonlySet<number>
  onToggleFavorite: (productId: number) => void
}

// The phone layout: one screen at a time, with a floating bottom nav.
export default function MobileShop({ favorites, onToggleFavorite: toggleFavorite }: Props) {
  const [screen, setScreen] = useState<Screen>({ name: 'list' })
  const { itemCount } = useCart()
  const insets = useSafeAreaInsets()

  const navBottom = Math.max(16, insets.bottom)
  const navSpace = NAV_HEIGHT + navBottom + 16
  const catalogue: Catalogue | null =
    screen.name === 'list' || screen.name === 'search' || screen.name === 'favourites' ? screen.name : null
  const activeTab: Tab = screen.name === 'detail' ? screen.from : screen.name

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
        {screen.name === 'admin' && <AccountScreen />}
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
