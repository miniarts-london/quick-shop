// Phone version (iOS + Android). Metro uses payments.web.ts instead when it
// builds the web version, because Stripe's React Native library only works on phones.
// Import StripeProvider and useStripe from './payments' (not from
// '@stripe/stripe-react-native') so the web build doesn't break.
export { StripeProvider, useStripe } from '@stripe/stripe-react-native'

export const paymentsAvailable = true
