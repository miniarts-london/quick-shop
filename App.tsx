import { useEffect, useState } from 'react'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { StatusBar } from 'expo-status-bar'
import { CartProvider } from './src/shared/CartContext'
import { StripeProvider } from './src/shared/payments'
import { ProductsProvider } from './src/shared/ProductsContext'
import { useIsWide } from './src/shared/useIsWide'
import MobileShop from './src/mobile/MobileShop'
import WebShop from './src/web/WebShop'
import { useSession } from './src/shared/useSession'
import { supabase } from './src/shared/supabase'

// Project layout:
//   src/shared   data, state (cart, products, session), Supabase, theme, helpers
//   src/screens  screens both layouts use (cart, account, admin, sign-in)
//   src/mobile   the phone layout (also used in narrow browser windows)
//   src/web      the desktop browser layout (WebShop.web.tsx; not in the phone app)

function Shop() {
  const { session } = useSession()
  const userId = session?.user?.id;
  const [favorites, setFavorites] = useState<ReadonlySet<number>>(new Set())
  const isWide = useIsWide()

  useEffect(() => {
    if (!userId) {
      setFavorites(new Set())
      return
    }
    const fetchFavorites = () => {
      supabase.from('favourites').select('product_id')
        .then(({data,error}) => {
          if (error) {
            console.error('Error fetching favorites:', error)
            return
          }
          setFavorites(new Set(data.map((row) => row.product_id)))
        })
    }
    fetchFavorites()
  }, [userId]);

  const toggleFavorite = (id: number) => {
    const adding = !favorites.has(id)

    // Update the screen straight away.
    setFavorites((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

    // Signed out: hearts work but aren't saved.
    if (!userId) return

    // Signed in: save to Supabase. user_id fills itself in, and the database
    // rules only let a user add or remove their own rows.
    const request = adding
      ? supabase.from('favourites').insert({ product_id: id })
      : supabase.from('favourites').delete().eq('product_id', id)
    request.then(({ error }) => {
      if (error) console.error('Error saving favourite:', error)
    })
  }

  // Desktop-sized browser window: the standard web shop layout.
  if (isWide) return <WebShop favorites={favorites} onToggleFavorite={toggleFavorite} />
  return <MobileShop favorites={favorites} onToggleFavorite={toggleFavorite} />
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
