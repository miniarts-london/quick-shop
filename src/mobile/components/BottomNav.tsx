import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Heart, Search, ShoppingCart, Store, type LucideIcon } from 'lucide-react-native'
import { colors } from '../../shared/theme'

// 'home' and 'admin' (the Account screen) have no tab: home opens from the logo and at launch,
// admin from the Account button in the header.
export type Tab = 'home' | 'list' | 'search' | 'favourites' | 'cart' | 'admin'

const TABS: { tab: Tab; label: string; Icon: LucideIcon; flex: number }[] = [
  { tab: 'list', label: 'Shop', Icon: Store, flex: 1 },
  { tab: 'search', label: 'Search', Icon: Search, flex: 1 },
  { tab: 'favourites', label: 'Favourites', Icon: Heart, flex: 1.35 },
  { tab: 'cart', label: 'Cart', Icon: ShoppingCart, flex: 1 },
]

export const NAV_HEIGHT = 70 // 56 item + 2*6 padding + 2*1 border

type Props = {
  active: Tab
  cartCount: number
  bottomOffset: number
  onChange: (tab: Tab) => void
}

export default function BottomNav({ active, cartCount, bottomOffset, onChange }: Props) {
  return (
    <View style={[styles.nav, { bottom: bottomOffset }]} accessibilityRole="tablist" accessibilityLabel="Main navigation">
      {TABS.map(({ tab, label, Icon, flex }) => {
        const isActive = active === tab
        return (
          <Pressable
            key={tab}
            onPress={() => onChange(tab)}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            accessibilityLabel={tab === 'cart' ? `Cart, ${cartCount} ${cartCount === 1 ? 'item' : 'items'}` : label}
            style={[styles.item, { flex }]}
          >
            <View style={[styles.pill, isActive && styles.pillActive]}>
              <Icon size={20} strokeWidth={isActive ? 2.25 : 1.75} color={isActive ? colors.greenDark : colors.text700} />
              {tab === 'cart' && cartCount > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{cartCount > 99 ? '99+' : cartCount}</Text>
                </View>
              )}
            </View>
            <Text numberOfLines={1} style={[styles.label, isActive ? styles.labelActive : styles.labelIdle]}>
              {label}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  nav: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    padding: 6,
    borderRadius: 32,
    borderWidth: 1,
    borderColor: colors.navBorder,
    // The Make file uses a transparent bar with backdrop blur; a translucent fill reads the same without a native blur module.
    backgroundColor: 'rgba(255,255,255,0.9)',
    boxShadow: '0px 12px 26px -10px rgba(40,61,26,0.28), 0px 2px 8px rgba(40,61,26,0.08)',
  },
  item: { minHeight: 56, minWidth: 0, alignItems: 'center', justifyContent: 'center', gap: 4, borderRadius: 24 },
  pill: { width: 44, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  pillActive: { backgroundColor: colors.navActiveBg },
  badge: {
    position: 'absolute',
    right: -4,
    top: -4,
    minWidth: 16,
    borderRadius: 8,
    paddingHorizontal: 4,
    backgroundColor: colors.green,
    borderWidth: 2,
    borderColor: '#fff',
  },
  badgeText: { color: '#fff', fontSize: 12, lineHeight: 14, fontWeight: '600', textAlign: 'center' },
  label: { fontSize: 14, lineHeight: 14 },
  labelActive: { fontWeight: '600', color: colors.greenDark },
  labelIdle: { fontWeight: '500', color: colors.text700 },
})
