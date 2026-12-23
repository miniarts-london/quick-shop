import { FlatList, Image, Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { ArrowUpDown, Search, X } from 'lucide-react-native'
import { formatPrice, type Product } from '../shared/data'
import { useEffect, useState } from 'react'
import { useProducts } from '../shared/ProductsContext'
import { useCart } from '../shared/CartContext'
import QuantityStepper from '../shared/components/QuantityStepper'
import AccountButton from './components/AccountButton'
import { HeartIcon } from './components/icons'
import { cardShadow, colors, serif } from '../shared/theme'

export type Filter = 'All' | 'Drinks' | 'Snacks' | 'Gear'
type Sort = 'default' | 'a-z' | 'price'

const SORTS: { value: Sort; label: string; a11y?: string }[] = [
  { value: 'default', label: 'Default' },
  { value: 'a-z', label: 'A-Z' },
  { value: 'price', label: '£ -> ££', a11y: 'Sort by price, low to high' },
]

type Props = {
  mode: 'list' | 'search' | 'favourites'
  initialFilter?: Filter // category chip selected when the screen opens
  onSelect: (productId: number) => void
  favorites: ReadonlySet<number>
  onToggleFavorite: (productId: number) => void
  bottomSpace: number // room under the list for the floating bottom nav
  onCloseSearch: () => void // the search box's cross button
  onOpenAccount: () => void // the Account button in the header
  onGoHome: () => void // the logo: back to the landing page
}

export default function ProductListScreen({ mode, initialFilter = 'All', onSelect, favorites, onToggleFavorite, bottomSpace, onCloseSearch, onOpenAccount, onGoHome }: Props) {
  const { products, loading, error, reload } = useProducts()
  const { lines, addToCart, removeFromCart } = useCart()
  const [filter, setFilter] = useState<Filter>(initialFilter)
  const [sort, setSort] = useState<Sort>('default')
  const [searchTerm, setSearchTerm] = useState('')

  const query = searchTerm.trim().toLowerCase()
  const visibleProducts = products
    .filter((p) => filter === 'All' || p.category === filter)
    .filter((p) => mode !== 'favourites' || favorites.has(p.id))
    .filter((p) => mode !== 'search' || `${p.name} ${p.category}`.toLowerCase().includes(query))
  if (sort === 'a-z') visibleProducts.sort((a, b) => a.name.localeCompare(b.name))
  if (sort === 'price') visibleProducts.sort((a, b) => a.priceInPence - b.priceInPence)

  const keyboardHeight = useKeyboardHeight()
  // The search box floats 8px above the bottom nav, or above the keyboard when it's open.
  const searchBottom = Math.max(bottomSpace - 8, keyboardHeight + 8)

  const quantityOf = (id: number) => lines.find((l) => l.productId === id)?.quantity ?? 0

  if (loading) return <Text style={styles.missing}>Loading...</Text>
  if (error) return (
    <View style={{ padding: 24, alignItems: 'center', gap: 12 }}>
      <Text>{error}</Text>
      <Pressable onPress={reload} style={[styles.chip, styles.chipActive]}>
        <Text style={[styles.chipText, styles.chipTextActive]}>Try again</Text>
      </Pressable>
    </View>
  )

  return (
    <>
      <View style={styles.subNav}>
        {/* Equal-width side slots keep the logo centred: Sort on the left, Account on the right. */}
        <View style={styles.topRow}>
          <View style={styles.side}>
            <SortMenu value={sort} onChange={setSort} />
          </View>
          <Pressable onPress={onGoHome} accessibilityRole="link" accessibilityLabel="miniarts, go to the shop home page">
            <Text style={styles.brand}>miniarts</Text>
          </Pressable>
          <View style={[styles.side, styles.sideEnd]}>
            <AccountButton onPress={onOpenAccount} />
          </View>
        </View>

        {/* {mode === 'favourites' && <Text style={styles.title}>Favourites</Text>} */}

        {/* Category filter: scrolls sideways when there are more chips than fit. */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {(['All', 'Drinks', 'Snacks', 'Gear'] as const).map((c) => (
            <Chip key={c} label={c} active={filter === c} onPress={() => setFilter(c)} />
          ))}
        </ScrollView>
      </View>

      <FlatList
        data={visibleProducts}
        keyExtractor={(p) => String(p.id)}
        contentContainerStyle={[styles.list, { paddingBottom: bottomSpace + (mode === 'search' ? SEARCH_SPACE : 0) }]}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => (
          <ProductCard
            product={item}
            quantity={quantityOf(item.id)}
            isFavorite={favorites.has(item.id)}
            onPress={() => onSelect(item.id)}
            onAdd={() => addToCart(item.id)}
            onRemove={() => removeFromCart(item.id)}
            onToggleFavorite={() => onToggleFavorite(item.id)}
          />
        )}
        ListEmptyComponent={
          <Text style={styles.empty}>
            {mode === 'favourites'
              ? 'No favourites yet. Tap the heart on any product to save it here.'
              : 'No products match. Try a different name or category.'}
          </Text>
        }
      />

      {mode === 'search' && (
        <View style={[styles.searchBar, { bottom: searchBottom }]}>
          <View style={styles.searchField}>
            <Search size={18} color={colors.green} style={styles.searchIcon} />
            <TextInput
              autoFocus
              value={searchTerm}
              onChangeText={setSearchTerm}
              placeholder="Search products"
              placeholderTextColor={colors.text600}
              accessibilityLabel="Search products"
              returnKeyType="search"
              style={styles.searchInput}
            />
          </View>
          <Pressable
            onPress={() => {
              setSearchTerm('')
              onCloseSearch()
            }}
            accessibilityRole="button"
            accessibilityLabel="Close search"
            style={({ pressed }) => [styles.closeButton, pressed && { backgroundColor: colors.greenPressed }]}
          >
            <X size={20} color={colors.text700} />
          </Pressable>
        </View>
      )}
    </>
  )
}

const SEARCH_SPACE = 44 + 8 // search box height + gap, so the last product isn't hidden behind it

// How tall the on-screen keyboard is right now (0 when it's closed, and always 0 on web).
function useKeyboardHeight() {
  const [height, setHeight] = useState(0)
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', (e) => setHeight(e.endCoordinates.height))
    const hide = Keyboard.addListener('keyboardDidHide', () => setHeight(0))
    return () => {
      show.remove()
      hide.remove()
    }
  }, [])
  return height
}

// "Sort: Default ⌄" button that opens a small menu of the sort options.
function SortMenu({ value, onChange }: { value: Sort; onChange: (sort: Sort) => void }) {
  const [open, setOpen] = useState(false)
  const current = SORTS.find((s) => s.value === value) ?? SORTS[0]
  return (
    <View style={styles.sortWrap}>
      <Pressable
        onPress={() => setOpen((o) => !o)}
        accessibilityRole="button"
        accessibilityLabel={`Sort: ${current.a11y ?? current.label}`}
        accessibilityState={{ expanded: open }}
        style={({ pressed }) => [styles.sortButton, (pressed || open) && { backgroundColor: colors.greenTint }]}
      >
        <ArrowUpDown size={22} strokeWidth={open ? 2.25 : 1.75} color={open ? colors.greenDark : colors.text700} />
        <Text style={[styles.sortLabel, { color: open ? colors.greenDark : colors.text700 }]}>Sort</Text>
      </Pressable>
      {open && (
        <View style={styles.sortMenu}>
          {SORTS.map(({ value: v, label, a11y }) => (
            <Pressable
              key={v}
              onPress={() => {
                onChange(v)
                setOpen(false)
              }}
              accessibilityRole="button"
              accessibilityLabel={a11y ?? label}
              accessibilityState={{ selected: v === value }}
              style={({ pressed }) => [styles.sortOption, (pressed || v === value) && { backgroundColor: colors.greenTint }]}
            >
              <Text style={[styles.sortText, v === value && { color: colors.greenDark, fontWeight: '600' }]}>{label}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  )
}

function Chip({ label, a11y, active, onPress }: { label: string; a11y?: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      accessibilityState={{ selected: active }}
      style={[styles.chip, active ? styles.chipActive : styles.chipIdle]}
    >
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  )
}

type CardProps = {
  product: Product
  quantity: number
  isFavorite: boolean
  onPress: () => void
  onAdd: () => void
  onRemove: () => void
  onToggleFavorite: () => void
}

function ProductCard({ product, quantity, isFavorite, onPress, onAdd, onRemove, onToggleFavorite }: CardProps) {
  return (
    <View style={styles.card}>
      <Pressable style={styles.imageSlot} onPress={onPress} accessibilityLabel={`View ${product.name}`}>
        {product.imageUrl ? (
          <Image source={{ uri: product.imageUrl }} style={styles.photo} resizeMode="cover" />
        ) : (
          <Text style={styles.emoji}>{product.emoji}</Text>
        )}
      </Pressable>
      <View style={styles.cardBody}>
        <Pressable onPress={onPress} accessibilityRole="button" style={styles.nameBlock}>
          <Text style={styles.name}>{product.name}</Text>
          <Text style={styles.price}>{formatPrice(product.priceInPence)}</Text>
        </Pressable>
        <Text style={styles.category}>{product.category} →</Text>
        <View style={styles.stepperRow}>
          <QuantityStepper name={product.name} quantity={quantity} onAdd={onAdd} onRemove={onRemove} />
        </View>
        <Pressable
          onPress={onToggleFavorite}
          accessibilityRole="button"
          accessibilityLabel={`Favourite ${product.name}`}
          accessibilityState={{ selected: isFavorite }}
          style={styles.heartButton}
        >
          <HeartIcon filled={isFavorite} />
        </Pressable>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  subNav: {
    backgroundColor: '#fff',
    paddingHorizontal: 24,
    paddingVertical: 8,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
    zIndex: 1,
    ...cardShadow,
  },
  topRow: { minHeight: 48, flexDirection: 'row', alignItems: 'center', zIndex: 2 },
  side: { flex: 1, alignItems: 'flex-start' },
  sideEnd: { alignItems: 'flex-end' },
  brand: { fontSize: 22, fontWeight: '500', letterSpacing: -0.22, color: colors.green },
  sortWrap: { position: 'relative' },
  // Icon over a small label, matching the Account button on the other side.
  sortButton: { minWidth: 56, minHeight: 48, alignItems: 'center', justifyContent: 'center', gap: 2, borderRadius: 12 },
  sortLabel: { fontSize: 12, lineHeight: 14, fontWeight: '500' },
  sortText: { fontSize: 14, color: '#000' },
  sortMenu: {
    position: 'absolute',
    top: 52,
    left: 0,
    minWidth: 160,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    backgroundColor: '#fff',
    ...cardShadow,
  },
  sortOption: { minHeight: 44, paddingHorizontal: 12, justifyContent: 'center' },
  title: { fontFamily: serif, fontSize: 24, letterSpacing: -0.48, color: '#000' },
  // Fixed to the bottom of the screen, just above the floating nav (see searchBottom).
  searchBar: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', alignItems: 'center', gap: 8 },
  searchField: { flex: 1, justifyContent: 'center', borderRadius: 8, ...cardShadow },
  closeButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#d4d4d4',
    ...cardShadow,
  },
  searchIcon: { position: 'absolute', left: 12, zIndex: 1 },
  searchInput: {
    height: 44,
    borderWidth: 1,
    borderColor: '#d4d4d4',
    borderRadius: 8,
    backgroundColor: '#fff',
    paddingLeft: 40,
    paddingRight: 12,
    fontSize: 16,
  },
  chipRow: { gap: 12, paddingRight: 16, alignItems: 'center' },
  chipDivider: { width: 1, height: 24, backgroundColor: colors.border },
  chip: { minHeight: 36, borderRadius: 18, paddingHorizontal: 16, justifyContent: 'center' },
  chipActive: { backgroundColor: colors.green },
  chipIdle: { borderWidth: 1, borderColor: colors.border },
  chipText: { fontSize: 14, letterSpacing: -0.14, color: '#000' },
  chipTextActive: { color: '#fff' },
  list: { paddingHorizontal: 24, paddingTop: 12, gap: 16 },
  empty: { borderRadius: 12, backgroundColor: '#f3f6f0', paddingHorizontal: 16, paddingVertical: 20, fontSize: 14, color: colors.text700 },
  card: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 12, ...cardShadow },
  imageSlot: {
    width: 93,
    borderTopLeftRadius: 12,
    borderBottomLeftRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Explicit size so the photo fills the slot instead of using its own pixel size.
  photo: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  emoji: { fontSize: 40 },
  cardBody: { flex: 1, paddingHorizontal: 12, paddingVertical: 8 },
  nameBlock: { minHeight: 44, paddingRight: 36, justifyContent: 'center' },
  name: { fontSize: 14, fontWeight: '500', lineHeight: 19 },
  price: { fontSize: 14, lineHeight: 19, color: colors.green },
  category: { fontSize: 14, color: colors.text600 },
  stepperRow: { marginTop: 4, flexDirection: 'row', justifyContent: 'flex-end' },
  heartButton: { position: 'absolute', right: 4, top: 4, width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 8 },
  missing: { padding: 24, textAlign: 'center' },
})
