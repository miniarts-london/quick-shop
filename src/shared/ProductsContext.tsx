// TODO 10: load the products from Supabase instead of src/shared/data.ts.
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
import { isExternalImage, type Product } from './data'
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

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const { data, error } = await supabase
        .from('products')
        .select('id, name, priceInPence:price_in_pence, category, emoji, description, imagePath:image_path')
        .order('id')

      if (error) {
        setError(error.message)
      } else if(data === null) {
        throw new Error('No data returned from Supabase')
      } else {
        const withImages = data.map((row) => ({
          ...row,   // keep id, name, price, imagePath...
          imageUrl: !row.imagePath
            ? undefined // no photo, so the emoji is used
            : isExternalImage(row.imagePath)
              ? row.imagePath // a full link (demo products): use it as it is
              : supabase.storage.from('product-images').getPublicUrl(row.imagePath).data.publicUrl,
        }))
        setProducts(withImages as Product[])
      }
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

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
