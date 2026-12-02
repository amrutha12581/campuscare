import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { api, AuthUser, SESSION_EXPIRED_EVENT, setStoredToken } from '../api/client'

type AuthContextValue = {
  user: AuthUser | null
  token: string | null
  loginIdentifier: string | null
  isRestoring: boolean
  login: (loginId: string, password: string) => Promise<AuthUser>
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>
  logout: () => void
}
const AuthContext = createContext<AuthContextValue | null>(null)
const TOKEN_KEY = 'campuscare.access_token'
const LOGIN_ID_KEY = 'campuscare.login_id'

function saveLoginIdentifier(loginId: string | null): void {
  try {
    if (loginId) sessionStorage.setItem(LOGIN_ID_KEY, loginId)
    else sessionStorage.removeItem(LOGIN_ID_KEY)
  } catch { /* Login still works when browser storage is unavailable. */ }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [loginIdentifier, setLoginIdentifier] = useState<string | null>(null)
  const [isRestoring, setIsRestoring] = useState(true)
  const queryClient = useQueryClient()

  useEffect(() => {
    const onSessionExpired = () => {
      setStoredToken(null)
      saveLoginIdentifier(null)
      setToken(null)
      setLoginIdentifier(null)
      setUser(null)
      queryClient.clear()
    }
    window.addEventListener(SESSION_EXPIRED_EVENT, onSessionExpired)
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onSessionExpired)
  }, [queryClient])

  useEffect(() => {
    let active = true
    let saved: string | null = null
    try { saved = sessionStorage.getItem(TOKEN_KEY) } catch { /* In-memory login still works without storage. */ }
    try { setLoginIdentifier(sessionStorage.getItem(LOGIN_ID_KEY)) } catch { /* Login ID is shown when session storage is available. */ }
    if (!saved) {
      setIsRestoring(false)
      return () => { active = false }
    }
    setToken(saved)
    api.auth.me(saved).then((current) => {
      if (active) setUser(current)
    }).catch(() => {
      if (active) {
        setStoredToken(null)
        setToken(null)
      }
    }).finally(() => {
      if (active) setIsRestoring(false)
    })
    return () => { active = false }
  }, [])

  const login = useCallback(async (loginId: string, password: string) => {
    const normalizedLoginId = loginId.trim().toUpperCase()
    const result = await api.auth.login(normalizedLoginId, password)
    setStoredToken(result.access_token)
    setToken(result.access_token)
    saveLoginIdentifier(normalizedLoginId)
    setLoginIdentifier(normalizedLoginId)
    setUser(result.user)
    return result.user
  }, [])

  const logout = useCallback(() => {
    setStoredToken(null)
    saveLoginIdentifier(null)
    setToken(null)
    setLoginIdentifier(null)
    setUser(null)
    queryClient.clear()
  }, [queryClient])

  const changePassword = useCallback(async (currentPassword: string, newPassword: string) => {
    if (!token) throw new Error('Your session has expired. Please sign in again.')
    await api.auth.changePassword(currentPassword, newPassword, token)
    logout()
  }, [token, logout])

  const value = useMemo(() => ({ user, token, loginIdentifier, isRestoring, login, changePassword, logout }), [user, token, loginIdentifier, isRestoring, login, changePassword, logout])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
