import 'react-native-url-polyfill/auto'
import { createClient } from '@supabase/supabase-js'
import AsyncStorage from '@react-native-async-storage/async-storage'

// These come from .env.local (see README). EXPO_PUBLIC_ means Expo puts them in
// the app bundle, so only ever use the publishable (public) key here, never a secret key.
const url = process.env.EXPO_PUBLIC_SUPABASE_URL
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY

if (!url || !key) {
  throw new Error('Missing Supabase settings: copy .env.example to .env.local and fill it in')
}

export const supabase = createClient(url, key, {
  auth: { 
    persistSession: true, 
    autoRefreshToken: true, 
    storage: AsyncStorage, 
    detectSessionInUrl: false 
  },
})
