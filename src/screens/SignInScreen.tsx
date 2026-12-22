import { useState } from 'react'
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { supabase } from '../shared/supabase'
import { cardShadow, colors } from '../shared/theme'
import { useIsWide } from '../shared/useIsWide'
import { showAlert } from '../shared/alert' // Alert.alert does nothing on the web; showAlert works everywhere

type Props = { title?: string; subtitle?: string }

export default function SignInScreen({
  title = 'Sign in to place your order',
  subtitle = "Use your email and password.",//"We'll email you a code to check it's really you.",
}: Props) {
  const isWide = useIsWide()
  // Full-width buttons on phones; on wide web screens they shrink to fit their text.
  const fit = isWide && styles.fitButton
  // Phones fill the screen; wide web screens get a narrow centred panel.
  const panel = isWide && styles.panel
  const [email, onChangeEmail] = useState('')
  const [codeSent, setCodeSent] = useState(false)
  const [code, setCode] = useState('')
  const [mode, setMode] = useState<'signIn' | 'signUp'>('signIn')
  const [password, setPassword] = useState('')

  const handleSubmitEmail = async () => {
    const { error } = await supabase.auth.signInWithOtp({ email: email.trim().toLowerCase() })
    if (error) {
      showAlert('Error', error.message)
    } else {
      setCodeSent(true)
      showAlert('Success', 'Check your email for the login code.')
    }
  }

  const handleSignUp = async () => {
    const { error } = await supabase.auth.signUp({ email: email.trim().toLowerCase(), password })
    if (error) {
      showAlert('Error', error.message)
    } else {
      showAlert('Success', 'Check your email for your code.')
      // setMode('signIn')
      setCodeSent(true)
    }
  }

  const handleSignIn = async () => {
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password })
    if (error) {
      showAlert('Error', error.message)
    } else {
      showAlert('Success', 'You are now signed in.')
    }
  }

  const handleVerifyCode = async () => {
    const res = await supabase.auth.verifyOtp({ email: email.trim().toLowerCase(), token: code.trim(), type: 'email' })
    if (res.error) {
      showAlert('Error', res.error.message)
    } else {
      showAlert('Success', 'You are now signed in.')
    }
  }

  return (
    (codeSent) ? (
      <View style={[styles.container, panel]}>
        <Text style={styles.title}>We sent a code to {email}</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter code"
          keyboardType="number-pad"
          value={code}
          onChangeText={setCode}
        />
        <Pressable onPress={()=>handleVerifyCode()} style={[styles.orderButton, fit]}>
          <Text style={styles.orderText}>Verify</Text>
        </Pressable>
        <Pressable onPress={()=>{setCodeSent(false)}} style={{marginTop: 12}}>
          <Text style={styles.link}>Use a different email</Text>
        </Pressable>
      </View>
    ): 
    (
      <View style={[styles.container, panel]}>
        <Text style={styles.title}>{mode === 'signIn' ? title : 'Sign up'}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        <TextInput
          style={styles.input}
          onChangeText={onChangeEmail}
          value={email}
          placeholder="Email"
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <TextInput
          style={styles.input}
          onChangeText={setPassword}
          value={password}
          placeholder="Password"
          keyboardType="default"
          autoCapitalize="none"
          secureTextEntry
        />
        <Pressable onPress={()=>{mode=== 'signIn' ? handleSignIn() : handleSignUp()}} style={[styles.orderButton, fit]}>
          <Text style={styles.orderText}>{mode === 'signIn' ? 'Sign in' : 'Create account'}</Text>
        </Pressable>

        <View style={styles.divider} />

       {mode === 'signIn' && (
          <Pressable onPress={()=>{setMode('signUp')}} style={[styles.linkButton, fit]}>
            <Text style={styles.linkButtonText}>Create account</Text>
          </Pressable>
        )}

        {mode === 'signUp' && (
          <Pressable onPress={()=>{setMode('signIn')}} style={[styles.linkButton, fit]}>
            <Text style={styles.linkButtonText}>Sign in</Text>
          </Pressable>
        )}
      </View>
    )
  )
}

const styles = StyleSheet.create({
  container: { padding: 24, gap: 12 },
  panel: { width: '100%', maxWidth: 420, alignSelf: 'center', marginTop: 48, padding: 32, backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: colors.border, ...cardShadow },
  title: { fontSize: 20, fontWeight: '700' },
  subtitle: { fontSize: 15, color: '#555' },
  input: { height: 44, borderWidth: 1, borderColor: '#ccc', borderRadius: 8, paddingHorizontal: 12, backgroundColor: '#fff' },
  button: { backgroundColor: colors.green, borderRadius: 12, padding: 14, alignItems: 'center' },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  link: { color: '#0a66c2', textAlign: 'center' },
  orderText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  orderButton: { marginTop: 16, backgroundColor: colors.green, borderRadius: 12, padding: 14, alignItems: 'center' },
  linkButton: { marginTop: 16, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.green, borderRadius: 12, padding: 14, alignItems: 'center' },
  fitButton: { alignSelf: 'center', paddingHorizontal: 32 },
  linkButtonText: { color: colors.green, fontSize: 16, fontWeight: '700' },
  divider: { borderTopWidth: 1, borderColor: '#ccc', marginVertical: 16 },
})
