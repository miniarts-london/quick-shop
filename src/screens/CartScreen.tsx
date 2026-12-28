// NOTE: Inserting into `orders` also sends the confirmation emails.
// A Supabase Database Webhook (Integrations > Database Webhooks, on INSERT)
// calls the Edge Function named `order-email` in the Supabase dashboard.
// Code: supabase/functions/order-email/index.ts (deployed via the dashboard editor)

import { Alert, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { formatPrice } from '../shared/data'
import { useCart } from '../shared/CartContext'
import { useEffect, useState } from 'react'
import { supabase } from '../shared/supabase'
import type { Session } from '@supabase/supabase-js'
import SignInScreen from './SignInScreen'
import { paymentsAvailable, useStripe } from '../shared/payments'
import { showAlert } from '../shared/alert'
import { useProducts } from '../shared/ProductsContext'
import { colors } from '../shared/theme'

export default function CartScreen() {
  const { clearCart, lines, removeFromCart } = useCart()
  const { initPaymentSheet, presentPaymentSheet } = useStripe()
  const { products, loading, error, reload } = useProducts()
  const [sending, setSending] = useState(false)
  const [session, setSession] = useState<Session | null>(null)

  const totalInPence = lines.reduce((sum, line) => {
    const product = products.find((p) => p.id === line.productId)
    return product ? sum + product.priceInPence * line.quantity : sum
  }, 0)

  useEffect(() => {
    const getSession = async () => {
      const { data } = await supabase.auth.getSession()
      setSession(data.session)
    }

    getSession()

    const { data: {subscription} } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })

    return () => {
      subscription.unsubscribe()
    }
  }, []);

  const payAndPlaceOrder = async () => {
    setSending(true)
    try {
      const { data, error } = await supabase.functions.invoke('payment-sheet', {
        body: { items: lines },
      })
      if (error) {
        Alert.alert('Error', error.message)
        return
      }
      

      const { error: initError } = await initPaymentSheet({
        merchantDisplayName: 'Quick Shop',
        paymentIntentClientSecret: data.clientSecret,
      })
      if (initError) {
        Alert.alert('Error', initError.message)
        return
      }

      const { error: payError } = await presentPaymentSheet()
      if (payError) {
        if (payError.code === 'Canceled') {
          return
        }
        Alert.alert('Error', payError.message)
        return
      }

      await placeOrder(data.paymentIntentId, data.totalInPence)
    } finally {
      setSending(false)
    }
  }

  const placeOrder = async(paymentIntentId: string | null, paidTotalInPence: number) => {
    setSending(true)
    const res = await supabase.from('orders').insert({
      customer_email: session?.user.email,
      items: lines,
      total_in_pence: paidTotalInPence,
      payment_intent_id: paymentIntentId,
    })
    
    setSending(false)

    if (res.error) {
      showAlert('Error', res.error.message, [{ text: 'OK' }])
    } else {
      clearCart() 
      showAlert('Order placed', 'Your order has been placed successfully.', [{ text: 'OK' }])
    }
  }

  const confirmPlaceOrder = () => {
    const itemCount = lines.reduce((sum, line) => sum + line.quantity, 0);
    const totalPrice = formatPrice(totalInPence);
    showAlert(
      'Confirm Order',
      `${itemCount} ${itemCount === 1 ? 'item' : 'items'}, ${totalPrice}`,
      [
        { text: 'Cancel', style: 'cancel' },
        // { text: 'Place order', onPress: payAndPlaceOrder },
        { text: 'Place order', onPress: paymentsAvailable ? payAndPlaceOrder : () => placeOrder(null, totalInPence) }
      ]
    );
  };

  if (lines.length === 0) {
    return <Text style={styles.empty}>Your cart is empty</Text>
  }

  if (!session) return <SignInScreen />

  return (
    <View style={styles.container}>
      <FlatList
        data={lines}
        keyExtractor={(l) => String(l.productId)}
        renderItem={({ item }) => {
          const product = products.find((p) => p.id === item.productId)
          if (!product) return null
          return (
            <View style={styles.line}>
              <Text style={styles.lineName}>{product.emoji} {product.name} x {item.quantity}</Text>
              <Text>{formatPrice(product.priceInPence * item.quantity)}</Text>
              <Pressable onPress={() => removeFromCart(product.id)} style={styles.remove}>
                <Text style={styles.removeText}>−</Text>
              </Pressable>
            </View>
          )
        }}
      />
     
      {/* <Pressable onPress={() => supabase.auth.signOut()} style={styles.orderButton} disabled={sending}>
        <Text style={styles.orderText}>Sign out</Text>
      </Pressable> */}

      <Text style={styles.total}>{!paymentsAvailable ? 'Demo checkout: no payment is taken and nothing will be delivered' : 'Total: '}</Text>
      <Text style={styles.total}>{formatPrice(totalInPence)}</Text>
      {/* TODO 7: call your confirm function here instead of placeOrder */}
      <Pressable onPress={confirmPlaceOrder} style={styles.orderButton} disabled={sending}>
        <Text style={styles.orderText}>{paymentsAvailable?'Place order':'Place demo order'}</Text>
      </Pressable>
      <Text style={styles.note}>Signed in as {session.user.email}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  input: {
    height: 40,
    margin: 12,
    borderWidth: 1,
    padding: 10,
  },
  container: { flex: 1, padding: 16 },
  empty: { padding: 24, fontSize: 16 },
  line: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderColor: '#e5e5e5', gap: 8 },
  lineName: { flex: 1, fontSize: 15 },
  remove: { width: 32, height: 32, borderRadius: 8, backgroundColor: colors.greenTint, alignItems: 'center', justifyContent: 'center' },
  removeText: { fontSize: 20, lineHeight: 22, color: colors.greenDark },
  orderButton: { marginTop: 16, backgroundColor: colors.green, borderRadius: 12, padding: 14, alignItems: 'center' },
  orderText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  total: { fontSize: 18, fontWeight: '700', textAlign: 'right', paddingTop: 16 },
  note: { fontSize: 12, color: '#666', textAlign: 'center', marginTop: 8 },
})
