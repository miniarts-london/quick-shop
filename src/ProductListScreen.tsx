import { FlatList, Image, Pressable, StyleSheet, Text, View } from 'react-native'
import { formatPrice } from './data'
import { useState } from 'react'
import { useProducts } from './ProductsContext'

type Props = { onSelect: (productId: number) => void }

export default function ProductListScreen({ onSelect }: Props) {
  const { products, loading, error, reload } = useProducts()
  const [filter, setFilter] = useState<'All' | 'Drinks' | 'Snacks' | 'Gear'>('All')
  const visibleProducts = products.filter((p) => filter === 'All' || p.category === filter)

  if (loading) return <Text style={styles.missing}>Loading...</Text>
  if (error) return (
    <View style={{ padding: 24, alignItems: 'center' }}>
      <Text>{error}</Text>
      <Pressable onPress={reload}><Text>Try again</Text></Pressable>
    </View>
  )

  return (
    <>
    <View style={styles.filterRow}>
      {(['All', 'Drinks', 'Snacks', 'Gear'] as const).map((c) => (
        <Pressable key={c} onPress={() => setFilter(c)} style={[styles.filterButton, filter === c && styles.filterActive]}>
          <Text style={[ filter === c && styles.filterActive]}>{c}</Text>
        </Pressable>
      ))}
    </View>
    <FlatList
      data={visibleProducts}
      keyExtractor={(p) => String(p.id)}
      numColumns={2}
      contentContainerStyle={styles.list}
      columnWrapperStyle={styles.row}
      renderItem={({ item }) => (
        <Pressable style={styles.card} onPress={() => onSelect(item.id)}>
          {item.imageUrl ? (
            <Image source={{ uri: item.imageUrl }} style={styles.photo} resizeMode="cover" />
          ) : (
            <Text style={styles.emoji}>{item.emoji}</Text>
          )}
          <Text style={styles.name}>{item.name}</Text>
          <Text style={styles.price}>{formatPrice(item.priceInPence)}</Text>
        </Pressable>
      )}
      ListEmptyComponent={<View><Text>No products</Text></View>}
    />
    </>
  )
}

const styles = StyleSheet.create({
  list: { padding: 12 },
  row: { gap: 12, marginBottom: 12 },
  card: { flex: 1, backgroundColor: '#fff', borderRadius: 12, padding: 16, alignItems: 'center', borderWidth: 1, borderColor: '#e5e5e5' },
  emoji: { fontSize: 44, marginBottom: 8 },
  name: { fontSize: 15, fontWeight: '600', textAlign: 'center' },
  price: { fontSize: 14, color: '#555', marginTop: 4 },
  filterRow: { flexDirection: 'row', justifyContent: 'center', marginVertical: 8 },
  filterButton: { padding: 8, backgroundColor: '#ddd', borderRadius: 8, margin: 4, alignItems: 'center' },
  filterActive: { backgroundColor: '#222', color: '#fff' },
  photo: { width: '100%', aspectRatio: 1, borderRadius: 8, marginBottom: 8 },
  missing: { padding: 24, textAlign: 'center' },
})
