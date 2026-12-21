import { Image, Pressable, StyleSheet, Text, View } from 'react-native'
import { formatPrice } from '../shared/data'
import { useCart } from '../shared/CartContext'
import { useProducts } from '../shared/ProductsContext'
import { colors, serif } from '../shared/theme'

type Props = { productId: number }

export default function ProductDetailScreen({ productId }: Props) {
  const { addToCart } = useCart()
  const { products, loading, error, reload } = useProducts()
  const product = products.find((p) => p.id === productId)

  if (loading) return <Text style={styles.missing}>Loading...</Text>
  if (error) return (
    <View style={{ padding: 24, alignItems: 'center' }}>
      <Text>{error}</Text>
      <Pressable onPress={reload}><Text>Try again</Text></Pressable>
    </View>
  )
  if (!product) return <Text style={styles.missing}>Product not found</Text>

  return (
    <View style={styles.container}>
      {product.imageUrl ? (
        <Image source={{ uri: product.imageUrl }} style={styles.photo} resizeMode="cover" />
      ) : (
        <Text style={styles.emoji}>{product.emoji}</Text>
      )}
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
  name: { fontFamily: serif, fontSize: 28, letterSpacing: -0.48 },
  price: { fontSize: 20, color: colors.green, marginVertical: 8 },
  description: { fontSize: 16, textAlign: 'center', marginBottom: 24, color: colors.text700 },
  button: { backgroundColor: colors.green, minHeight: 44, justifyContent: 'center', paddingHorizontal: 32, borderRadius: 12 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  missing: { padding: 24 },
  photo: { width: 240, height: 240, borderRadius: 12, marginVertical: 16 },
  marginVertical: { marginVertical: 16 },
})
