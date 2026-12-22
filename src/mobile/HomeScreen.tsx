import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import type { Category } from '../shared/data'
import { useProducts } from '../shared/ProductsContext'
import { cardShadow, colors, serif } from '../shared/theme'

const title = 'Miniarts'
const text = 'A tiny shop selling a few small things. Tap any product to see more.'

const CATEGORIES: { category: Category; blurb: string }[] = [
  { category: 'Drinks', blurb: 'Coffee, juice and everyday drinks' },
  { category: 'Snacks', blurb: 'Fruit, treats and pantry favourites' },
  { category: 'Gear', blurb: 'Tools and tableware for your kitchen' },
]

type Props = {
  onPickCategory: (category: Category) => void // opens the Shop list filtered to that category
}

export function HomeScreen({ onPickCategory }: Props) {
  const { products } = useProducts()

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Banner title={title} text={text} />

      <Text style={styles.sectionTitle} accessibilityRole="header">Shop by category</Text>
      <View style={styles.categoryList}>
        {CATEGORIES.map(({ category, blurb }) => {
          // Like the desktop tiles: show the first product in the category that has a photo.
          const inCategory = products.filter((p) => p.category === category)
          const picture = inCategory.find((p) => p.imageUrl)
          return (
            <Pressable
              key={category}
              onPress={() => onPickCategory(category)}
              accessibilityRole="link"
              accessibilityLabel={`Shop ${category}: ${blurb}`}
              style={({ pressed }) => [styles.categoryLink, pressed && styles.categoryLinkPressed]}
            >
              <View style={styles.categoryText}>
                <Text style={styles.categoryName}>{category}</Text>
                <Text style={styles.categoryBlurb}>{blurb}</Text>
                <Text style={styles.categoryCount}>Shop {inCategory.length} products →</Text>
              </View>
              {picture && (
                <Image source={{ uri: picture.imageUrl }} style={styles.categoryPicture} resizeMode="contain" />
              )}
            </Pressable>
          )
        })}
      </View>
    </ScrollView>
  )
}

function Banner({ title, text }: { title: string; text: string }) {
  return (
    <View style={styles.banner}>
      <Text style={styles.bannerTitle}>{title}</Text>
      <Text style={styles.bannerText}>{text}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 16 },
  banner: { backgroundColor: colors.green, borderRadius: 12, padding: 16, alignItems: 'center', gap: 8 },
  bannerText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  bannerTitle: { color: '#fff', fontSize: 26, fontWeight: '700' },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: colors.text700, marginTop: 8 },
  categoryList: { gap: 12 },
  categoryLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    backgroundColor: '#fff',
    borderRadius: 16,
    ...cardShadow,
  },
  categoryLinkPressed: { backgroundColor: colors.greenPressed },
  categoryText: { flex: 1, gap: 4 },
  categoryName: { fontFamily: serif, fontSize: 22, color: '#000' },
  categoryBlurb: { fontSize: 14, color: colors.text600 },
  categoryCount: { marginTop: 4, fontSize: 14, color: colors.green, fontWeight: '600' },
  categoryPicture: { width: 72, height: 72 },
})
