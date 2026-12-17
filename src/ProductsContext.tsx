// TODO 10: load the products from Supabase instead of src/data.ts.
//
// Run supabase/products.sql first (README.md section 9).
//
// Same idea as CartContext: one provider loads the products ONCE, and every
// screen reads them with useProducts(). (If each screen fetched for itself,
// going list -> detail -> cart would download the same list three times.)
//
// The table columns are snake_case (price_in_pence) but the app's Product type
// is camelCase (priceInPence). PostgREST can rename columns for you in .select():
//   .select('id, name, priceInPence:price_in_pence, category, emoji, description')
// "newName:column_name" means "give me column_name, but call it newName".
// That way the rest of the app doesn't change at all.

import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import type { Product } from './data'
import { supabase } from './supabase'

type ProductsValue = {
  products: Product[]
  loading: boolean
  error: string | null
  // Handy for a "Try again" button when loading failed.
  reload: () => void
}

const ProductsContext = createContext<ProductsValue | null>(null)

export function ProductsProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // TODO 10a: write `const load = async () => { ... }` that:
  //   1. setLoading(true) and setError(null)
  //   2. const { data, error } = await supabase
  //        .from('products')
  //        .select(...)            <- with the renaming trick from the top of this file
  //        .order('id')
  //   3. If error: setError(error.message).
  //      Otherwise: setProducts(data). TypeScript doesn't know data's shape, so
  //      `data as Product[]` is fine here (or `.returns<Product[]>()` after .order).
  //   4. setLoading(false) at the end, whatever happened (try/finally, like TODO 8f).

  // TODO 10b: call load() once when the provider first appears.
  //   Same pattern as the getSession useEffect in CartScreen: an effect with [].

  const load = () => {} // <- delete this line once you've written TODO 10a

  return (
    <ProductsContext.Provider value={{ products, loading, error, reload: load }}>
      {children}
    </ProductsContext.Provider>
  )
}

// Done for you (copy of useCart's pattern).
export function useProducts(): ProductsValue {
  const value = useContext(ProductsContext)
  if (!value) throw new Error('useProducts must be used inside ProductsProvider')
  return value
}

// TODO 10c: wrap the app in <ProductsProvider> in App.tsx, next to <CartProvider>
//   (import { ProductsProvider } from './src/ProductsContext').
//
// TODO 10d: in each screen, stop importing `products` from './data' and use the hook:
//   const { products, loading, error, reload } = useProducts()
//   Keep importing formatPrice (and the Product type if you need it) from './data'.
//   - ProductListScreen: while loading, show <ActivityIndicator /> (from
//     'react-native'). If error, show the message and a "Try again" Pressable
//     that calls reload. Otherwise the list, as now.
//   - ProductDetailScreen: `products.find(...)` works the same. While loading,
//     show the spinner instead of "Product not found".
//   - CartScreen: just swap the import for the hook (the cart is only reachable
//     after the list has loaded, so no spinner needed). Hooks go at the TOP of
//     the component, before any `if (...) return`.
//
// TODO 10e: when it all works, delete the `products` array from src/data.ts.
//   Keep the Product and Category types and formatPrice: they're still used.
//   `npx tsc --noEmit` will point at anything still importing the old array.
//
// Test: change a price in Supabase Table Editor, reload the app (press r in
// the Expo terminal), and the new price shows up. No app update needed!
