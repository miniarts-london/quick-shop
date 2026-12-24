import { useEffect, useState } from 'react'
import { BackHandler, Platform, Pressable, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { ChevronLeft } from 'lucide-react-native'
import { useCart } from '../shared/CartContext'
import { colors } from '../shared/theme'
import type { Category } from '../shared/data'
import CartScreen from '../screens/CartScreen'
import AccountScreen from '../screens/AccountScreen'
import { HomeScreen } from './HomeScreen'
import ProductListScreen, {Filter} from './ProductListScreen'
import ProductDetailScreen from './ProductDetailScreen'
import BottomNav, { NAV_HEIGHT, type Tab } from './components/BottomNav'
import { MenuIcon } from './components/icons'
import AccountButton from './components/AccountButton'

type Catalogue = 'list' | 'search' | 'favourites'

type Screen =
  | { name: 'home' | Catalogue | 'cart' | 'admin' } // home (launch + logo) and the bottom-nav tabs
  | { name: 'list'; category: Category } // the Shop list opened from a home-screen category link
  | { name: 'detail'; productId: number; from: Catalogue }

type Props = {
  favorites: ReadonlySet<number>
  onToggleFavorite: (productId: number) => void
}

// The phone layout: one screen at a time, with a floating bottom nav.
export default function MobileShop({ favorites, onToggleFavorite: toggleFavorite }: Props) {
  const [screen, setScreen] = useState<Screen>({ name: 'home' })
  const [filter, setFilter] = useState<Filter>('All')
  const { itemCount } = useCart()
  const insets = useSafeAreaInsets()

  const navBottom = Math.max(16, insets.bottom)
  const navSpace = NAV_HEIGHT + navBottom + 16
  const catalogue: Catalogue | null =
    screen.name === 'list' || screen.name === 'search' || screen.name === 'favourites' ? screen.name : null
  const activeTab: Tab = screen.name === 'detail' ? screen.from : screen.name


  useEffect(() => {
  if (Platform.OS !== 'android') return

  const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
    if (screen.name === 'home') {
      return false // let the OS handle it (close the app)
    } else if (screen.name === 'detail') {
      setScreen({ name: screen.from })
      return true // we handled it
    } else {
      setScreen({ name: 'home' })
      return true // we handled it
    }
  })

  return () => subscription.remove()
}, [screen])

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      {/* The product list screens draw their own header (brand + sort), as in the Figma design. */}
      {!catalogue && (
      <View style={styles.header}>
        {/* Equal-width side slots keep the logo centred. */}
        <View style={styles.side}>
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
              {/* <MenuIcon /> */}
            </View>
          )}
        </View>
        <Pressable
          onPress={() => setScreen({ name: 'home' })}
          accessibilityRole="link"
          accessibilityLabel="miniarts, go to the shop home page"
        >
          <Text style={styles.brand}>miniarts</Text>
        </Pressable>
        <View style={[styles.side, styles.sideEnd]}>
          <AccountButton active={screen.name === 'admin'} onPress={() => setScreen({ name: 'admin' })} />
        </View>
      </View>
      )}

      <View style={[styles.main, !catalogue && { paddingBottom: navSpace }]}>
        {catalogue && (
          <ProductListScreen
            mode={catalogue}
            initialFilter={filter}
            onSelect={(productId) => setScreen({ name: 'detail', productId, from: catalogue })}
            favorites={favorites}
            onToggleFavorite={toggleFavorite}
            bottomSpace={navSpace}
            onCloseSearch={() => setScreen({ name: 'list' })}
            onOpenAccount={() => setScreen({ name: 'admin' })}
            onGoHome={() => setScreen({ name: 'home' })}
          />
        )}
        {screen.name === 'home' && (
          <HomeScreen onPickCategory={(category) => {
            setFilter(category)
            setScreen({ name: 'list', category })
        }} />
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
    paddingHorizontal: 16,
    backgroundColor: '#fff',
    zIndex: 2, // keeps the list header's shadow from showing over the top bar
  },
  side: { flex: 1, alignItems: 'flex-start' },
  sideEnd: { alignItems: 'flex-end' },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 16 },
  brand: { fontWeight: '500', fontSize: 22, letterSpacing: -0.22, color: colors.green },
  main: { flex: 1 },
})
