// Web version. Stripe's React Native library doesn't run in a browser (the web
// build fails if it's imported), so these stand-ins do nothing, and the payment
// functions return an error with a friendly message. Your TODO 8f code already
// shows payment errors in an alert, so on the web demo the shopper sees that.
// (A real web shop would use Stripe Checkout or Stripe Elements instead.)
//
// Why .web.ts and not .web.tsx? Metro checks payments.web.ts, then payments.ts,
// then payments.web.tsx, so a .web.tsx file would lose to payments.ts.
// Keep both files on the same extension.
import type { ReactNode } from 'react'
type UseStripeNative = typeof import('@stripe/stripe-react-native').useStripe

export const paymentsAvailable = false

const message = 'Card payments work in the mobile app. This web demo can’t take payments yet.'

export function StripeProvider({ children }: { publishableKey: string; children: ReactNode }) {
  return children
}

export function useStripe() {
  const notOnWeb = async () => ({ error: { code: 'Failed', message } })
  return {
    initPaymentSheet: notOnWeb,
    presentPaymentSheet: notOnWeb,
  } as unknown as ReturnType<UseStripeNative>
}
