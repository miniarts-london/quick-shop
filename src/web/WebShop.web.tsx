// Standard web shop layout for desktop browsers (see useIsWide).
// Top bar with search, account and basket; a home page with a banner,
// category tiles, filters and a product grid; a two-column product page;
// and the basket and account pages in a centred panel.
// The mobile screens are unchanged: this is a second layout over the same
// data (useProducts, useCart) and the same Cart and Account screens.

import { useMemo, useRef, useState, type ComponentRef, type ReactNode } from 'react'
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
  type PressableStateCallbackType,
} from 'react-native'
import { ChevronLeft, Heart, Search, ShoppingCart, UserRound, X } from 'lucide-react-native'
import { formatPrice, type Category, type Product } from '../shared/data'
import { useProducts } from '../shared/ProductsContext'
import { useCart } from '../shared/CartContext'
import QuantityStepper from '../shared/components/QuantityStepper'
import CartScreen from '../screens/CartScreen'
import AccountScreen from '../screens/AccountScreen'
import { cardShadow, colors, serif } from '../shared/theme'

type Route =
  | { name: 'home' }
  | { name: 'favourites' }
  | { name: 'detail'; productId: number }
  | { name: 'cart' }
  | { name: 'account' }

type Filter = 'All' | Category
type Sort = 'featured' | 'a-z' | 'price'

const FILTERS: Filter[] = ['All', 'Drinks', 'Snacks', 'Gear']
const CATEGORIES: Category[] = ['Drinks', 'Snacks', 'Gear']
const SORTS: { value: Sort; label: string }[] = [
  { value: 'featured', label: 'Featured' },
  { value: 'a-z', label: 'A–Z' },
  { value: 'price', label: 'Price: low to high' },
]
const CATEGORY_BLURB: Record<Category, string> = {
  Drinks: 'Coffee, juice and everyday drinks',
  Snacks: 'Fruit, treats and pantry favourites',
  Gear: 'Tools and tableware for your kitchen',
}

// react-native-web adds `hovered` to Pressable's state; the React Native types don't know it.
const isHovered = (state: PressableStateCallbackType) => (state as { hovered?: boolean }).hovered === true

const MAX_WIDTH = 1200
const PAGE_PADDING = 32
const GAP = 24

type Props = {
  favorites: ReadonlySet<number>
  onToggleFavorite: (productId: number) => void
}

export default function WebShop({ favorites, onToggleFavorite }: Props) {
  const { products, loading, error, reload } = useProducts()
  const { itemCount } = useCart()
  const { width } = useWindowDimensions()
  const [route, setRoute] = useState<Route>({ name: 'home' })
  const [filter, setFilter] = useState<Filter>('All')
  const [sort, setSort] = useState<Sort>('featured')
  const [search, setSearch] = useState('')
  // The "All products" section, so the hero button can scroll to it.
  const productsRef = useRef<ComponentRef<typeof View>>(null)

  // 3 columns on smaller desktops, 4 on wide screens.
  const columns = width >= 1200 ? 4 : 3
  const contentWidth = Math.min(width, MAX_WIDTH) - PAGE_PADDING * 2
  const cardWidth = Math.floor((contentWidth - GAP * (columns - 1)) / columns)

  const query = search.trim().toLowerCase()
  const visible = useMemo(() => {
    const list = products
      .filter((p) => filter === 'All' || p.category === filter)
      .filter((p) => !query || `${p.name} ${p.category} ${p.description}`.toLowerCase().includes(query))
    if (sort === 'a-z') list.sort((a, b) => a.name.localeCompare(b.name))
    if (sort === 'price') list.sort((a, b) => a.priceInPence - b.priceInPence)
    return list
  }, [products, filter, query, sort])

  const goHome = () => setRoute({ name: 'home' })
  const openProduct = (productId: number) => setRoute({ name: 'detail', productId })
  const showCategory = (category: Filter) => {
    setFilter(category)
    setSearch('')
    setRoute({ name: 'home' })
  }
  // The hero button and the category tiles: pick the category, then scroll down to the products.
  const shopCategory = (category: Filter) => {
    setFilter(category)
    // This file only runs in the browser, where a View is a real page element.
    const section = productsRef.current as unknown as HTMLElement | null
    section?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const grid = (items: Product[]) => (
    <View style={styles.grid}>
      {items.map((p) => (
        <ShopCard
          key={p.id}
          product={p}
          width={cardWidth}
          isFavorite={favorites.has(p.id)}
          onOpen={() => openProduct(p.id)}
          onToggleFavorite={() => onToggleFavorite(p.id)}
        />
      ))}
    </View>
  )

  let body: ReactNode
  if (loading) {
    body = <Text style={styles.message}>Loading products...</Text>
  } else if (error) {
    body = (
      <View style={styles.messageBox}>
        <Text style={styles.message}>{error}</Text>
        <Pressable onPress={reload} style={styles.primaryButton} accessibilityRole="button">
          <Text style={styles.primaryButtonText}>Try again</Text>
        </Pressable>
      </View>
    )
  } else if (route.name === 'detail') {
    const product = products.find((p) => p.id === route.productId)
    body = product ? (
      <ProductPage
        product={product}
        related={products.filter((p) => p.category === product.category && p.id !== product.id).slice(0, columns)}
        renderGrid={grid}
        isFavorite={favorites.has(product.id)}
        onToggleFavorite={() => onToggleFavorite(product.id)}
        onBack={goHome}
        onGoToCart={() => setRoute({ name: 'cart' })}
      />
    ) : (
      <Text style={styles.message}>Product not found.</Text>
    )
  } else if (route.name === 'favourites') {
    const saved = products.filter((p) => favorites.has(p.id))
    body = (
      <>
        <Text style={styles.pageTitle}>Favourites</Text>
        {saved.length ? (
          grid(saved)
        ) : (
          <Text style={styles.empty}>No favourites yet. Click the heart on any product to save it here.</Text>
        )}
      </>
    )
  } else {
    // Banner and tiles stay put whatever chip is picked, so chips never shift the page. Hidden while searching.
    const showLanding = !query
    const heading = query ? `Results for “${search.trim()}”` : filter === 'All' ? 'All products' : filter
    body = (
      <>
        {showLanding && <Hero products={products} onShop={() => shopCategory('All')} />}
        {showLanding && <CategoryTiles products={products} onPick={shopCategory} />}

        <View ref={productsRef} style={styles.toolbar}>
          <View>
            <Text style={styles.sectionTitle}>{heading}</Text>
            <Text style={styles.count}>
              {visible.length} {visible.length === 1 ? 'product' : 'products'}
            </Text>
          </View>
          <View style={styles.toolbarControls}>
            <View style={styles.chipRow} accessibilityLabel="Category">
              {FILTERS.map((f) => (
                <Chip key={f} label={f} active={filter === f} onPress={() => setFilter(f)} />
              ))}
            </View>
            <View style={styles.chipDivider} />
            <View style={styles.chipRow} accessibilityLabel="Sort">
              {SORTS.map((s) => (
                <Chip key={s.value} label={s.label} active={sort === s.value} onPress={() => setSort(s.value)} subtle />
              ))}
            </View>
          </View>
        </View>

        {visible.length ? (
          grid(visible)
        ) : (
          <Text style={styles.empty}>No products match. Try a different word or category.</Text>
        )}
      </>
    )
  }

  // The basket and account screens scroll by themselves, so they sit in a
  // fixed panel instead of the page's ScrollView.
  const isPanel = route.name === 'cart' || route.name === 'account'

  return (
    <View style={styles.page}>
      <TopBar
        route={route}
        search={search}
        onSearch={(text) => {
          setSearch(text)
          if (route.name !== 'home') goHome()
        }}
        itemCount={itemCount}
        favouriteCount={favorites.size}
        onHome={() => showCategory('All')}
        onNavigate={setRoute}
      />

      {isPanel ? (
        <View style={styles.panelPage}>
          <View style={styles.panel}>
            <Pressable onPress={goHome} style={styles.backLink} accessibilityRole="link">
              <ChevronLeft size={18} color={colors.green} />
              <Text style={styles.backText}>Continue shopping</Text>
            </Pressable>
            <Text style={styles.panelTitle}>{route.name === 'cart' ? 'Your basket' : 'Your account'}</Text>
            <View style={styles.panelBody}>{route.name === 'cart' ? <CartScreen /> : <AccountScreen />}</View>
          </View>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.content}>{body}</View>
          <Footer />
        </ScrollView>
      )}
    </View>
  )
}

function TopBar({
  route,
  search,
  onSearch,
  itemCount,
  favouriteCount,
  onHome,
  onNavigate,
}: {
  route: Route
  search: string
  onSearch: (text: string) => void
  itemCount: number
  favouriteCount: number
  onHome: () => void
  onNavigate: (route: Route) => void
}) {
  return (
    <View style={styles.topBar}>
      <View style={styles.topBarInner}>
        <Pressable onPress={onHome} accessibilityRole="link" accessibilityLabel="Home">
          <Text style={styles.brand}>miniarts</Text>
        </Pressable>

        <View style={styles.navLinks}>
          <NavLink label="Shop" active={route.name === 'home' || route.name === 'detail'} onPress={onHome} />
          <NavLink
            label={favouriteCount ? `Favourites (${favouriteCount})` : 'Favourites'}
            active={route.name === 'favourites'}
            onPress={() => onNavigate({ name: 'favourites' })}
          />
        </View>

        <View style={styles.searchField}>
          <Search size={18} color={colors.green} style={styles.searchIcon} />
          <TextInput
            value={search}
            onChangeText={onSearch}
            placeholder="Search products"
            placeholderTextColor={colors.text600}
            accessibilityLabel="Search products"
            style={styles.searchInput}
          />
          {!!search && (
            <Pressable onPress={() => onSearch('')} accessibilityLabel="Clear search" style={styles.clearSearch}>
              <X size={16} color={colors.text600} />
            </Pressable>
          )}
        </View>

        <View style={styles.actions}>
          <IconLink
            label="Account"
            active={route.name === 'account'}
            onPress={() => onNavigate({ name: 'account' })}
            icon={<UserRound size={22} color={route.name === 'account' ? colors.greenDark : colors.text700} />}
          />
          <IconLink
            label="Basket"
            active={route.name === 'cart'}
            onPress={() => onNavigate({ name: 'cart' })}
            badge={itemCount}
            icon={<ShoppingCart size={22} color={route.name === 'cart' ? colors.greenDark : colors.text700} />}
          />
        </View>
      </View>
    </View>
  )
}

function NavLink({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      accessibilityState={{ selected: active }}
      style={(state) => {
        const hovered = isHovered(state)
        return [styles.navLink, (active || hovered) && styles.navLinkActive]
      }}
    >
      <Text style={[styles.navLinkText, active && styles.navLinkTextActive]}>{label}</Text>
    </Pressable>
  )
}

function IconLink({
  label,
  active,
  onPress,
  icon,
  badge = 0,
}: {
  label: string
  active: boolean
  onPress: () => void
  icon: ReactNode
  badge?: number
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      accessibilityLabel={badge ? `${label}, ${badge} items` : label}
      style={(state) => {
        const hovered = isHovered(state)
        return [styles.iconLink, (active || hovered) && styles.navLinkActive]
      }}
    >
      <View>
        {icon}
        {badge > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{badge}</Text>
          </View>
        )}
      </View>
      <Text style={[styles.iconLinkText, active && styles.navLinkTextActive]}>{label}</Text>
    </Pressable>
  )
}

function Hero({ products, onShop }: { products: Product[]; onShop: () => void }) {
  const pictures = products.filter((p) => p.imageUrl).slice(0, 3)
  return (
    <View style={styles.hero}>
      <View style={styles.heroText}>
        <Text style={styles.heroEyebrow}>Fresh this week</Text>
        <Text style={styles.heroTitle}>Good food and kitchen kit, delivered to your door</Text>
        <Text style={styles.heroBody}>
          Drinks, snacks and everyday kitchen gear. Free delivery on orders over £30.
        </Text>
        <Pressable
          onPress={onShop}
          accessibilityRole="button"
          style={(state) => {
        const hovered = isHovered(state)
        return [styles.heroButton, hovered && { opacity: 0.9 }]
      }}
        >
          <Text style={styles.heroButtonText}>Shop all products</Text>
        </Pressable>
      </View>
      <View style={styles.heroPictures}>
        {pictures.map((p, i) => (
          <View key={p.id} style={[styles.heroPicture, i === 1 && styles.heroPictureRaised]}>
            <Image source={{ uri: p.imageUrl }} style={styles.fill} resizeMode="contain" />
          </View>
        ))}
      </View>
    </View>
  )
}

function CategoryTiles({ products, onPick }: { products: Product[]; onPick: (category: Category) => void }) {
  return (
    <View style={styles.tiles}>
      {CATEGORIES.map((c) => {
        const inCategory = products.filter((p) => p.category === c)
        const picture = inCategory.find((p) => p.imageUrl)
        return (
          <Pressable
            key={c}
            onPress={() => onPick(c)}
            accessibilityRole="button"
            accessibilityLabel={`Shop ${c}`}
            style={(state) => {
        const hovered = isHovered(state)
        return [styles.tile, hovered && styles.cardHover]
      }}
          >
            <View style={styles.tileText}>
              <Text style={styles.tileTitle}>{c}</Text>
              <Text style={styles.tileBlurb}>{CATEGORY_BLURB[c]}</Text>
              <Text style={styles.tileLink}>Shop {inCategory.length} products →</Text>
            </View>
            {picture && (
              <View style={styles.tilePicture}>
                <Image source={{ uri: picture.imageUrl }} style={styles.fill} resizeMode="contain" />
              </View>
            )}
          </Pressable>
        )
      })}
    </View>
  )
}

function Chip({
  label,
  active,
  onPress,
  subtle = false,
}: {
  label: string
  active: boolean
  onPress: () => void
  subtle?: boolean
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={(state) => {
        const hovered = isHovered(state)
        return [
        styles.chip,
        active ? (subtle ? styles.chipSubtleActive : styles.chipActive) : hovered ? styles.chipHover : null,
      ]
      }}
    >
      <Text style={[styles.chipText, active && (subtle ? styles.chipSubtleTextActive : styles.chipTextActive)]}>
        {label}
      </Text>
    </Pressable>
  )
}

function ProductImage({ product, emojiSize = 64 }: { product: Product; emojiSize?: number }) {
  return product.imageUrl ? (
    <Image source={{ uri: product.imageUrl }} style={styles.fill} resizeMode="contain" accessibilityLabel={product.name} />
  ) : (
    <Text style={{ fontSize: emojiSize }}>{product.emoji}</Text>
  )
}

function FavouriteButton({ product, isFavorite, onPress }: { product: Product; isFavorite: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={isFavorite ? `Remove ${product.name} from favourites` : `Save ${product.name} to favourites`}
      accessibilityState={{ selected: isFavorite }}
      style={(state) => {
        const hovered = isHovered(state)
        return [styles.heart, hovered && { backgroundColor: colors.greenTint }]
      }}
    >
      <Heart size={20} color={colors.green} fill={isFavorite ? colors.green : 'transparent'} />
    </Pressable>
  )
}

function ShopCard({
  product,
  width,
  isFavorite,
  onOpen,
  onToggleFavorite,
}: {
  product: Product
  width: number
  isFavorite: boolean
  onOpen: () => void
  onToggleFavorite: () => void
}) {
  const { lines, addToCart, removeFromCart } = useCart()
  const quantity = lines.find((l) => l.productId === product.id)?.quantity ?? 0
  const [hovered, setHovered] = useState(false)

  return (
    <View
      style={[styles.card, { width }, hovered && styles.cardHover]}
      // react-native-web passes mouse events through to the page.
      {...({ onMouseEnter: () => setHovered(true), onMouseLeave: () => setHovered(false) } as object)}
    >
      <Pressable onPress={onOpen} accessibilityRole="link" accessibilityLabel={`View ${product.name}`} style={styles.cardImage}>
        <ProductImage product={product} />
      </Pressable>
      <View style={styles.cardHeart}>
        <FavouriteButton product={product} isFavorite={isFavorite} onPress={onToggleFavorite} />
      </View>
      <View style={styles.cardBody}>
        <Text style={styles.cardCategory}>{product.category}</Text>
        <Pressable onPress={onOpen} accessibilityRole="link">
          <Text style={styles.cardName} numberOfLines={2}>
            {product.name}
          </Text>
        </Pressable>
        <View style={styles.cardFooter}>
          <Text style={styles.cardPrice}>{formatPrice(product.priceInPence)}</Text>
          <QuantityStepper
            name={product.name}
            quantity={quantity}
            onAdd={() => addToCart(product.id)}
            onRemove={() => removeFromCart(product.id)}
          />
        </View>
      </View>
    </View>
  )
}

function ProductPage({
  product,
  related,
  renderGrid,
  isFavorite,
  onToggleFavorite,
  onBack,
  onGoToCart,
}: {
  product: Product
  related: Product[]
  renderGrid: (items: Product[]) => ReactNode
  isFavorite: boolean
  onToggleFavorite: () => void
  onBack: () => void
  onGoToCart: () => void
}) {
  const { lines, addToCart, removeFromCart } = useCart()
  const quantity = lines.find((l) => l.productId === product.id)?.quantity ?? 0

  return (
    <>
      <Pressable onPress={onBack} style={styles.backLink} accessibilityRole="link">
        <ChevronLeft size={18} color={colors.green} />
        <Text style={styles.backText}>Back to shop</Text>
      </Pressable>

      <View style={styles.detail}>
        <View style={styles.detailImage}>
          <ProductImage product={product} emojiSize={140} />
        </View>
        <View style={styles.detailInfo}>
          <Text style={styles.cardCategory}>{product.category}</Text>
          <Text style={styles.detailName}>{product.name}</Text>
          <Text style={styles.detailPrice}>{formatPrice(product.priceInPence)}</Text>
          <Text style={styles.detailDescription}>{product.description}</Text>

          <View style={styles.detailActions}>
            {quantity === 0 ? (
              <Pressable onPress={() => addToCart(product.id)} style={styles.primaryButton} accessibilityRole="button">
                <Text style={styles.primaryButtonText}>Add to basket</Text>
              </Pressable>
            ) : (
              <>
                <QuantityStepper
                  name={product.name}
                  quantity={quantity}
                  onAdd={() => addToCart(product.id)}
                  onRemove={() => removeFromCart(product.id)}
                />
                <Pressable onPress={onGoToCart} style={styles.primaryButton} accessibilityRole="button">
                  <Text style={styles.primaryButtonText}>Go to basket</Text>
                </Pressable>
              </>
            )}
            <FavouriteButton product={product} isFavorite={isFavorite} onPress={onToggleFavorite} />
          </View>

          <View style={styles.perks}>
            <Text style={styles.perk}>✓ Free delivery on orders over £30</Text>
            <Text style={styles.perk}>✓ Easy 30-day returns</Text>
          </View>
        </View>
      </View>

      {related.length > 0 && (
        <>
          <Text style={[styles.sectionTitle, styles.relatedTitle]}>You might also like</Text>
          {renderGrid(related)}
        </>
      )}
    </>
  )
}

function Footer() {
  return (
    <View style={styles.footer}>
      <View style={styles.footerInner}>
        <Text style={styles.footerBrand}>miniarts</Text>
        <Text style={styles.footerText}>
          A demo shop built with React Native (Expo), Supabase and Stripe. No real orders are delivered.
        </Text>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.appBg },
  fill: { width: '100%', height: '100%' },

  // Top bar
  topBar: { backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: colors.divider, zIndex: 2, ...cardShadow },
  topBarInner: {
    width: '100%',
    maxWidth: MAX_WIDTH,
    alignSelf: 'center',
    paddingHorizontal: PAGE_PADDING,
    height: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 24,
  },
  brand: { fontSize: 26, fontWeight: '500', letterSpacing: -0.26, color: colors.green },
  navLinks: { flexDirection: 'row', gap: 4 },
  navLink: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  navLinkActive: { backgroundColor: colors.navActiveBg },
  navLinkText: { fontSize: 15, color: colors.text700, fontWeight: '500' },
  navLinkTextActive: { color: colors.greenDark, fontWeight: '600' },
  searchField: { flex: 1, maxWidth: 440, justifyContent: 'center', marginLeft: 'auto' },
  searchIcon: { position: 'absolute', left: 12, zIndex: 1 },
  searchInput: {
    height: 42,
    borderWidth: 1,
    borderColor: '#d4d4d4',
    borderRadius: 21,
    backgroundColor: colors.appBg,
    paddingLeft: 40,
    paddingRight: 36,
    fontSize: 15,
  },
  clearSearch: { position: 'absolute', right: 8, padding: 6 },
  actions: { flexDirection: 'row', gap: 4 },
  iconLink: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  iconLinkText: { fontSize: 15, color: colors.text700, fontWeight: '500' },
  badge: {
    position: 'absolute',
    top: -6,
    right: -10,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: colors.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: '#fff', fontSize: 11, fontWeight: '700' },

  // Page
  scroll: { flexGrow: 1 },
  content: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', padding: PAGE_PADDING, gap: 32, flexGrow: 1 },
  pageTitle: { fontFamily: serif, fontSize: 36, letterSpacing: -0.72, color: '#000' },
  sectionTitle: { fontFamily: serif, fontSize: 28, letterSpacing: -0.56, color: '#000' },
  count: { fontSize: 14, color: colors.text600, marginTop: 2 },
  message: { fontSize: 16, color: colors.text700, textAlign: 'center' },
  messageBox: { alignItems: 'center', gap: 16, padding: 32 },
  empty: {
    borderRadius: 12,
    backgroundColor: '#fff',
    padding: 24,
    fontSize: 15,
    color: colors.text700,
    textAlign: 'center',
    ...cardShadow,
  },

  // Hero
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 32,
    borderRadius: 24,
    backgroundColor: colors.green,
    paddingHorizontal: 48,
    paddingVertical: 40,
    overflow: 'hidden',
  },
  heroText: { flex: 1, gap: 12 },
  heroEyebrow: { color: '#d7e3ce', fontSize: 14, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 1 },
  heroTitle: { fontFamily: serif, color: '#fff', fontSize: 42, lineHeight: 48, letterSpacing: -0.84 },
  heroBody: { color: '#edf3e7', fontSize: 17, lineHeight: 25 },
  heroButton: {
    alignSelf: 'flex-start',
    marginTop: 8,
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 24,
    minHeight: 48,
    justifyContent: 'center',
  },
  heroButtonText: { color: colors.greenDark, fontSize: 16, fontWeight: '600' },
  heroPictures: { flex: 1, flexDirection: 'row', gap: 16, justifyContent: 'center', alignItems: 'center' },
  heroPicture: { width: 150, height: 150, borderRadius: 20, backgroundColor: '#fff', padding: 12 },
  heroPictureRaised: { transform: [{ translateY: -20 }] },

  // Category tiles
  tiles: { flexDirection: 'row', gap: GAP },
  tile: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    ...cardShadow,
  },
  tileText: { flex: 1, gap: 4 },
  tileTitle: { fontFamily: serif, fontSize: 22, color: '#000' },
  tileBlurb: { fontSize: 14, color: colors.text600 },
  tileLink: { marginTop: 4, fontSize: 14, color: colors.green, fontWeight: '600' },
  tilePicture: { width: 88, height: 88 },

  // Toolbar
  toolbar: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' },
  toolbarControls: { flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
  chipRow: { flexDirection: 'row', gap: 8 },
  chipDivider: { width: 1, height: 24, backgroundColor: colors.border },
  chip: {
    minHeight: 38,
    paddingHorizontal: 14,
    borderRadius: 19,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#fff',
  },
  chipHover: { borderColor: colors.greenTintBorder, backgroundColor: colors.greenTint },
  chipActive: { backgroundColor: colors.green, borderColor: colors.green },
  chipSubtleActive: { backgroundColor: colors.greenTint, borderColor: colors.greenTintBorder },
  chipText: { fontSize: 14, color: colors.text700 },
  chipTextActive: { color: '#fff', fontWeight: '600' },
  chipSubtleTextActive: { color: colors.greenDark, fontWeight: '600' },

  // Product grid
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  card: { backgroundColor: '#fff', borderRadius: 16, overflow: 'hidden', ...cardShadow },
  cardHover: { boxShadow: '0px 8px 28px 0px rgba(0,0,0,0.14)' },
  cardImage: {
    width: '100%',
    aspectRatio: 1,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  cardHeart: { position: 'absolute', top: 8, right: 8 },
  heart: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },
  cardBody: { padding: 16, gap: 4, flexGrow: 1 },
  cardCategory: { fontSize: 13, color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.6 },
  cardName: { fontSize: 16, fontWeight: '500', color: '#000', lineHeight: 22, minHeight: 44 },
  cardFooter: { marginTop: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardPrice: { fontSize: 18, fontWeight: '600', color: colors.green },

  // Product page
  backLink: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start' },
  backText: { fontSize: 15, color: colors.green, fontWeight: '500' },
  detail: { flexDirection: 'row', gap: 48, alignItems: 'flex-start' },
  detailImage: {
    flex: 1,
    aspectRatio: 1,
    maxWidth: 520,
    padding: 40,
    borderRadius: 24,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    ...cardShadow,
  },
  detailInfo: { flex: 1, gap: 12, paddingTop: 16 },
  detailName: { fontFamily: serif, fontSize: 40, lineHeight: 46, letterSpacing: -0.8, color: '#000' },
  detailPrice: { fontSize: 26, fontWeight: '600', color: colors.green },
  detailDescription: { fontSize: 17, lineHeight: 26, color: colors.text700 },
  detailActions: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 12 },
  perks: { marginTop: 16, gap: 6, paddingTop: 16, borderTopWidth: 1, borderTopColor: colors.divider },
  perk: { fontSize: 14, color: colors.text600 },
  relatedTitle: { marginTop: 16 },
  primaryButton: {
    minHeight: 48,
    paddingHorizontal: 28,
    borderRadius: 12,
    backgroundColor: colors.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },

  // Basket and account panel
  panelPage: { flex: 1, padding: PAGE_PADDING },
  panel: {
    flex: 1,
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 24,
    gap: 8,
    overflow: 'hidden',
    ...cardShadow,
  },
  panelTitle: { fontFamily: serif, fontSize: 32, letterSpacing: -0.64, color: '#000' },
  panelBody: { flex: 1 },

  // Footer
  footer: { backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: colors.divider, marginTop: 32 },
  footerInner: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', padding: PAGE_PADDING, gap: 6 },
  footerBrand: { fontSize: 20, fontWeight: '500', color: colors.green },
  footerText: { fontSize: 14, color: colors.text600 },
})
