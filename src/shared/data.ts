export type Category = 'Drinks' | 'Snacks' | 'Gear'

export type Product = {
  id: number
  name: string
  priceInPence: number
  category: Category
  emoji: string
  description: string
  imageUrl?: string
  imagePath?: string
}

// TODO 10e: once the products load from Supabase (src/shared/ProductsContext.tsx),
// delete this array. The same 8 products are seeded by supabase/products.sql.
// export const products: Product[] = [
//   { id: 1, name: 'Flat white beans', priceInPence: 899, category: 'Drinks', emoji: '☕', description: 'Medium roast, 250g. Chocolate and hazelnut notes.' },
//   { id: 2, name: 'Green tea', priceInPence: 450, category: 'Drinks', emoji: '🍵', description: 'Loose leaf sencha, 100g.' },
//   { id: 3, name: 'Oat biscuits', priceInPence: 299, category: 'Snacks', emoji: '🍪', description: 'Crunchy oat biscuits, pack of 12.' },
//   { id: 4, name: 'Dark chocolate', priceInPence: 350, category: 'Snacks', emoji: '🍫', description: '70% cocoa, 100g bar.' },
//   { id: 5, name: 'Ceramic mug', priceInPence: 1200, category: 'Gear', emoji: '🫖', description: 'Handmade 350ml mug. Dishwasher safe.' },
//   { id: 6, name: 'Pour-over set', priceInPence: 2400, category: 'Gear', emoji: '⚗️', description: 'Glass dripper and 40 filters.' },
//   { id: 7, name: 'Sparkling water', priceInPence: 199, category: 'Drinks', emoji: '💧', description: 'Six bottles, 330ml each.' },
//   { id: 8, name: 'Salted almonds', priceInPence: 425, category: 'Snacks', emoji: '🥜', description: 'Roasted and lightly salted, 200g.' },
// ]

// image_path can be a file in the product-images bucket ('1712.jpg') or a full
// link to a photo elsewhere (the demo products in supabase/demo-products.sql).
export function isExternalImage(path: string): boolean {
  return /^https?:\/\//.test(path)
}

export function formatPrice(pence: number): string {
  return `£${(pence / 100).toFixed(2)}`
}
