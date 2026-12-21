// The Account page.
//   Signed out  -> the sign-in form.
//   Customer    -> their email, and a form for their name and address (profiles table).
//   Shop owner  -> their email, and the product admin (AdminScreen).
// Needs supabase/profiles.sql for the customer details.

import { useEffect, useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { supabase } from '../shared/supabase'
import { useIsAdmin, useSession } from '../shared/useSession'
import SignInScreen from './SignInScreen'
import AdminScreen from './AdminScreen'
import { showAlert } from '../shared/alert'
import { cardShadow, colors, serif } from '../shared/theme'

export default function AccountScreen() {
  const { session, ready } = useSession()
  const { isAdmin, checked } = useIsAdmin(session)

  if (!ready) return <Loading />
  if (!session) {
    return <SignInScreen title="Sign in to your account" subtitle="We'll email you a code. No password needed." />
  }
  if (!checked) return <Loading />

  return (
    <View style={styles.page}>
      <View style={styles.accountBar}>
        <View style={styles.accountText}>
          <Text style={styles.accountLabel}>{isAdmin ? 'Signed in as shop owner' : 'Signed in as'}</Text>
          <Text style={styles.email}>{session.user.email}</Text>
        </View>
        <Pressable
          onPress={() => supabase.auth.signOut()}
          accessibilityRole="button"
          style={({ pressed }) => [styles.outlineButton, pressed && { backgroundColor: colors.greenTint }]}
        >
          <Text style={styles.outlineButtonText}>Sign out</Text>
        </Pressable>
      </View>
      {isAdmin ? <AdminScreen /> : <ProfileForm userId={session.user.id} />}
    </View>
  )
}

type Profile = {
  full_name: string
  address_line1: string
  address_line2: string
  city: string
  postcode: string
}

const EMPTY_PROFILE: Profile = { full_name: '', address_line1: '', address_line2: '', city: '', postcode: '' }

const FIELDS: { key: keyof Profile; label: string; placeholder: string; autoComplete?: 'name' | 'postal-code' }[] = [
  { key: 'full_name', label: 'Full name', placeholder: 'e.g. Alex Smith', autoComplete: 'name' },
  { key: 'address_line1', label: 'Address line 1', placeholder: 'House number and street' },
  { key: 'address_line2', label: 'Address line 2 (optional)', placeholder: 'Flat, building' },
  { key: 'city', label: 'Town or city', placeholder: 'e.g. London' },
  { key: 'postcode', label: 'Postcode', placeholder: 'e.g. N1 6NP', autoComplete: 'postal-code' },
]

function ProfileForm({ userId }: { userId: string }) {
  const [profile, setProfile] = useState<Profile>(EMPTY_PROFILE)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const load = async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('full_name, address_line1, address_line2, city, postcode')
        .eq('id', userId)
        .maybeSingle() // no row yet = a new customer, so keep the empty form
      if (error) setLoadError(error.message)
      else if (data) setProfile(data as Profile)
      setLoading(false)
    }
    load()
  }, [userId])

  const update = (key: keyof Profile, value: string) => setProfile((prev) => ({ ...prev, [key]: value }))

  const save = async () => {
    if (!profile.full_name.trim()) {
      showAlert('Missing info', 'Please add your name.')
      return
    }
    setSaving(true)
    try {
      // upsert = insert the row the first time, update it after that.
      const { error } = await supabase
        .from('profiles')
        .upsert({ id: userId, ...profile, updated_at: new Date().toISOString() })
      if (error) showAlert('Could not save', error.message)
      else showAlert('Saved', 'Your details have been updated.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <Loading />

  return (
    <ScrollView contentContainerStyle={styles.formContainer} keyboardShouldPersistTaps="handled">
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Your details</Text>
        <Text style={styles.cardSubtitle}>Used for delivery. Only you can see them.</Text>
        {loadError && (
          <Text style={styles.error}>
            Couldn't load your details: {loadError}. (Has supabase/profiles.sql been run?)
          </Text>
        )}
        {FIELDS.map(({ key, label, placeholder, autoComplete }) => (
          <View key={key} style={styles.field}>
            <Text style={styles.label}>{label}</Text>
            <TextInput
              value={profile[key]}
              onChangeText={(text) => update(key, text)}
              placeholder={placeholder}
              placeholderTextColor={colors.muted}
              autoComplete={autoComplete}
              autoCapitalize={key === 'postcode' ? 'characters' : 'words'}
              accessibilityLabel={label}
              style={styles.input}
            />
          </View>
        ))}
        <Pressable
          onPress={save}
          disabled={saving}
          accessibilityRole="button"
          style={({ pressed }) => [styles.primaryButton, (pressed || saving) && { backgroundColor: colors.greenDark }]}
        >
          <Text style={styles.primaryButtonText}>{saving ? 'Saving...' : 'Save details'}</Text>
        </Pressable>
      </View>
    </ScrollView>
  )
}

function Loading() {
  return (
    <View style={styles.loading}>
      <ActivityIndicator color={colors.green} />
    </View>
  )
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  loading: { padding: 32, alignItems: 'center' },
  accountBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  accountText: { flex: 1 },
  accountLabel: { fontSize: 12, color: colors.muted },
  email: { fontSize: 15, fontWeight: '600', color: colors.text700 },
  outlineButton: {
    minHeight: 40,
    paddingHorizontal: 14,
    justifyContent: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#fff',
  },
  outlineButtonText: { fontSize: 14, color: colors.text700, fontWeight: '500' },
  formContainer: { padding: 16, paddingBottom: 120, width: '100%', maxWidth: 560, alignSelf: 'center' },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 20, gap: 4, ...cardShadow },
  cardTitle: { fontFamily: serif, fontSize: 24, letterSpacing: -0.48, color: '#000' },
  cardSubtitle: { fontSize: 14, color: colors.text600, marginBottom: 8 },
  error: { color: '#b42318', fontSize: 14, marginBottom: 8 },
  field: { marginTop: 8, gap: 4 },
  label: { fontSize: 14, fontWeight: '500', color: colors.text700 },
  input: {
    height: 44,
    borderWidth: 1,
    borderColor: '#d4d4d4',
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 16,
    backgroundColor: '#fff',
  },
  primaryButton: {
    marginTop: 20,
    minHeight: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.green,
  },
  primaryButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
})
