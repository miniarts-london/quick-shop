import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Minus, Plus } from 'lucide-react-native'
import { colors } from '../theme'

type Props = {
  name: string
  quantity: number
  onAdd: () => void
  onRemove: () => void
}

// "+" button that becomes "− 2 +" once the product is in the cart.
export default function QuantityStepper({ name, quantity, onAdd, onRemove }: Props) {
  if (quantity === 0) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Add ${name} to cart`}
        onPress={onAdd}
        style={({ pressed }) => [styles.button, styles.add, pressed && { backgroundColor: colors.greenDark }]}
      >
        <Plus size={18} color="#fff" />
      </Pressable>
    )
  }

  return (
    <View style={styles.group} accessibilityLabel={`${name} quantity`}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Decrease quantity of ${name}`}
        onPress={onRemove}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      >
        <Minus size={18} color={colors.greenDark} />
      </Pressable>
      <Text style={styles.count}>{quantity}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Increase quantity of ${name}`}
        onPress={onAdd}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      >
        <Plus size={18} color={colors.greenDark} />
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  group: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: colors.greenTint,
    borderWidth: 1,
    borderColor: colors.greenTintBorder,
  },
  button: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 8 },
  add: { backgroundColor: colors.green },
  pressed: { backgroundColor: colors.greenPressed },
  count: { minWidth: 24, textAlign: 'center', fontSize: 14, fontWeight: '500', color: colors.greenDark, fontVariant: ['tabular-nums'] },
})
