import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { isAuthAndUserMocked } from '@/config/featureMocks'
import { AuthContext } from '@/context/authContextValue'
import {
  mockGetSession,
  mockResetPassword,
  mockSignIn,
  mockSignOut,
  mockSignUp,
} from '@/mocks/authFixtures'
import { registerAccessTokenGetter } from '@/services/api'
import { isSupabaseConfigured, supabase } from '@/services/supabaseClient'

function isMockAuthActive() {
  return isAuthAndUserMocked() || !isSupabaseConfigured || !supabase
}

export function AuthProvider({ children }) {
  const queryClient = useQueryClient()
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const sessionRef = useRef(null)

  const applySession = useCallback(
    (nextSession) => {
      sessionRef.current = nextSession
      setSession(nextSession)
      queryClient.invalidateQueries({ queryKey: ['product-analysis'] })
    },
    [queryClient],
  )

  useEffect(() => {
    registerAccessTokenGetter(() => sessionRef.current?.access_token ?? null)
    return () => {
      registerAccessTokenGetter(() => null)
    }
  }, [])

  useEffect(() => {
    let active = true

    if (isMockAuthActive()) {
      mockGetSession()
        .then((initialSession) => {
          if (!active) return
          sessionRef.current = initialSession
          setSession(initialSession)
        })
        .finally(() => {
          if (active) setLoading(false)
        })

      return () => {
        active = false
      }
    }

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return
        const nextSession = data?.session ?? null
        sessionRef.current = nextSession
        setSession(nextSession)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return
      applySession(nextSession ?? null)
      setLoading(false)
    })

    return () => {
      active = false
      subscription?.unsubscribe()
    }
  }, [applySession])

  const signIn = useCallback(
    async ({ email, password }) => {
      if (isMockAuthActive()) {
        const nextSession = await mockSignIn({ email, password })
        applySession(nextSession)
        return { session: nextSession, user: nextSession.user }
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: String(email || '').trim(),
        password,
      })
      if (error) {
        throw new Error(error.message || 'Sign in failed.')
      }
      applySession(data.session ?? null)
      return { session: data.session, user: data.user }
    },
    [applySession],
  )

  const signUp = useCallback(
    async ({ email, password, displayName }) => {
      if (isMockAuthActive()) {
        const result = await mockSignUp({ email, password, displayName })
        applySession(result.session)
        return result
      }

      const { data, error } = await supabase.auth.signUp({
        email: String(email || '').trim(),
        password,
        options: {
          data: displayName?.trim() ? { display_name: displayName.trim() } : undefined,
        },
      })
      if (error) {
        throw new Error(error.message || 'Sign up failed.')
      }
      if (data.session) {
        applySession(data.session)
      }
      return {
        session: data.session ?? null,
        user: data.user ?? null,
        requiresEmailConfirmation: Boolean(data.user && !data.session),
      }
    },
    [applySession],
  )

  const signOut = useCallback(async () => {
    if (isMockAuthActive()) {
      await mockSignOut()
    } else {
      const { error } = await supabase.auth.signOut()
      if (error) {
        throw new Error(error.message || 'Unable to sign out.')
      }
    }
    sessionRef.current = null
    setSession(null)
    queryClient.removeQueries({ queryKey: ['user'] })
    queryClient.invalidateQueries({ queryKey: ['product-analysis'] })
  }, [queryClient])

  const resetPassword = useCallback(async ({ email }) => {
    if (isMockAuthActive()) {
      return mockResetPassword({ email })
    }

    const { error } = await supabase.auth.resetPasswordForEmail(
      String(email || '').trim(),
      {
        redirectTo: `${window.location.origin}/login`,
      },
    )
    if (error) {
      throw new Error(error.message || 'Unable to send password reset email.')
    }
    return { ok: true }
  }, [])

  const user = session?.user ?? null
  const isAdmin = Boolean(
    user?.app_metadata?.role === 'admin' || user?.user_metadata?.role === 'admin',
  )

  const value = useMemo(
    () => ({
      session,
      user,
      loading,
      isAuthenticated: Boolean(session?.access_token),
      isAdmin,
      isMockAuth: isMockAuthActive(),
      signIn,
      signUp,
      signOut,
      resetPassword,
    }),
    [session, user, loading, isAdmin, signIn, signUp, signOut, resetPassword],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
