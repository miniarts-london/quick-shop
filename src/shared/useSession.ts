import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'

// The signed-in user's session (null when signed out). `ready` is false until
// Supabase has checked for a saved session, so screens don't flash "Sign in".
export function useSession() {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setReady(true)
    })
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => setSession(newSession))
    return () => subscription.unsubscribe()
  }, [])

  return { session, ready }
}

// Asks the database whether this user is on the admins list (supabase/admin.sql).
// This only decides what the app SHOWS: the database rules are what stop
// non-admins from changing products.
export function useIsAdmin(session: Session | null) {
  const userId = session?.user.id
  const [isAdmin, setIsAdmin] = useState(false)
  const [checked, setChecked] = useState(false)

  useEffect(() => {
    if (!userId) {
      setIsAdmin(false)
      setChecked(true)
      return
    }
    let cancelled = false
    setChecked(false)
    supabase.rpc('is_admin').then(({ data }) => {
      if (cancelled) return
      setIsAdmin(data === true)
      setChecked(true)
    })
    return () => {
      cancelled = true
    }
  }, [userId])

  return { isAdmin, checked }
}
