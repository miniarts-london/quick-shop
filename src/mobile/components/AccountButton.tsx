import { Pressable, StyleSheet, Text } from 'react-native'
import { UserRound } from 'lucide-react-native'
import { colors } from '../../shared/theme'

type Props = {
  active?: boolean // true while the Account screen is open
  onPress: () => void
}

// Person icon with an "Account" label, shown at the top right of the header.
export default function AccountButton({ active = false, onPress }: Props) {
  const color = active ? colors.greenDark : colors.text700
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Account"
      accessibilityState={{ selected: active }}
      style={({ pressed }) => [styles.button, pressed && { backgroundColor: colors.greenTint }]}
    >
      <UserRound size={22} strokeWidth={active ? 2.25 : 1.75} color={color} />
      <Text style={[styles.label, { color }, active && { fontWeight: '600' }]}>Account</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  button: { minWidth: 56, minHeight: 48, alignItems: 'center', justifyContent: 'center', gap: 2, borderRadius: 12 },
  label: { fontSize: 12, lineHeight: 14, fontWeight: '500' },
})
