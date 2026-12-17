import { createContext, useContext, useState, ReactNode } from 'react'

export type CartLine = { productId: number; quantity: number }

type CartValue = {
  lines: CartLine[]
  addToCart: (productId: number) => void
  removeFromCart: (productId: number) => void
  clearCart: () => void
  itemCount: number
}

const CartContext = createContext<CartValue | null>(null)

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([])

  const addToCart = (productId: number) => {
    setLines((current) => {
      const existing = current.find((l) => l.productId === productId)
      if (existing) {
        // Make a new array and a new object: never change state in place.
        return current.map((l) =>
          l.productId === productId ? { ...l, quantity: l.quantity + 1 } : l
        )
      }
      return [...current, { productId, quantity: 1 }]
    })
  }

  const removeFromCart = (productId: number) => {
    setLines((current) => {
      return current.map((l) =>
        l.productId === productId ? { ...l, quantity: l.quantity - 1 } : l
      ).filter((l) => l.quantity > 0)
    })
  }

  const itemCount = lines.reduce((sum, l) => sum + l.quantity, 0)

  const clearCart = () => {
    setLines([])
  }

  return (
    <CartContext.Provider value={{ lines, addToCart, removeFromCart, clearCart, itemCount }}>
      {children}
    </CartContext.Provider>
  )
}

export function useCart(): CartValue {
  const value = useContext(CartContext)
  if (!value) throw new Error('useCart must be used inside CartProvider')
  return value
}
