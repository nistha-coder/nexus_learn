import { useState, useCallback } from 'react'
import { useNavigate,useSearchParams } from 'react-router-dom'
import useAuthStore from '@store/authStore'
import * as authService from '@services/authService'

/**
 * useAuth — UI-layer auth hook
 * Wraps the Zustand authStore actions with local loading + error state
 * for form feedback.
 */
export function useAuth() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const navigate = useNavigate()
const [searchParams] = useSearchParams()
  const storeLogin = useAuthStore((s) => s.login)
  const storeRegister = useAuthStore((s) => s.register)
  const storeLogout = useAuthStore((s) => s.logout)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const user = useAuthStore((s) => s.user)

  const clearError = useCallback(() => setError(null), [])

  // Resolve post-login destination (honours ?redirect= for contest join links)
  const getRedirect = useCallback(() => {
    const redirect = searchParams.get('redirect')
    if (redirect && redirect.startsWith('/')) return redirect
    return '/dashboard'
  }, [searchParams])

  // ── login ───────────────────────────────────────────────
  const login = useCallback(
    async (credentials) => {
      setLoading(true)
      setError(null)
      try {
        const result = await storeLogin(credentials)
        if (result.success) {
          // Get user from store after login to check role
          const loggedInUser = useAuthStore.getState().user
          if (loggedInUser?.role === 'admin') {
            navigate('/admin', { replace: true })
          } else {
            navigate('/dashboard', { replace: true })
          }
        } else {
          setError(result.message)
        }
      } catch {
        setError('Something went wrong. Please try again.')
      } finally {
        setLoading(false)
      }
    },
    [storeLogin, navigate,getRedirect]
  )

  // ── signup ──────────────────────────────────────────────
  const signup = useCallback(
    async (userData) => {
      setLoading(true)
      setError(null)
      try {
        const result = await storeRegister(userData)
        if (result.success) {
          navigate('/dashboard', { replace: true })
        } else {
          setError(result.message)
        }
      } catch {
        setError('Something went wrong. Please try again.')
      } finally {
        setLoading(false)
      }
    },
    [storeRegister, navigate,getRedirect]
  )

  // ── logout ──────────────────────────────────────────────
  const logout = useCallback(() => {
    storeLogout()
    authService.logout()
    navigate('/', { replace: true })
  }, [storeLogout, navigate])

  return { login, signup, logout, loading, error, clearError, isAuthenticated, user }
}
