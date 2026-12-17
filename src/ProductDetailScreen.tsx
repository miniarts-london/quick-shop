import { Pressable, StyleSheet, Text, View } from 'react-native'
import { products, formatPrice } from './data'
import { useCart } from './CartContext'

type Props = { productId: number }

export default function ProductDetailScreen({ productId }: Props) {
  const { addToCart } = useCart()
  const product = products.find((p) => p.id === productId)

  if (!product) return <Text style={styles.missing}>Product not found</Text>

  return (
    <View style={styles.container}>
      <Text style={styles.emoji}>{product.emoji}</Text>
      <Text style={styles.name}>{product.name}</Text>
      <Text style={styles.price}>{formatPrice(product.priceInPence)}</Text>
      <Text style={styles.description}>{product.description}</Text>
      <Pressable style={styles.button} onPress={() => addToCart(product.id)}>
        <Text style={styles.buttonText}>Add to cart</Text>
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { padding: 24, alignItems: 'center' },
  emoji: { fontSize: 96, marginVertical: 16 },
  name: { fontSize: 24, fontWeight: '700' },
  price: { fontSize: 20, color: '#555', marginVertical: 8 },
  description: { fontSize: 16, textAlign: 'center', marginBottom: 24 },
  button: { backgroundColor: '#1a1a1a', paddingVertical: 14, paddingHorizontal: 32, borderRadius: 10 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  missing: { padding: 24 },
})
