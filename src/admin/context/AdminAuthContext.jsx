import { useCallback, useEffect, useMemo, useState } from 'react'
import { AdminAuthContext } from './adminContexts'
import {
  clearAdminSession,
  extractApiError,
  getAdminToken,
  getStoredAdminUser,
  setAdminSession,
} from '../services/adminApi'
import {
  adminLoginRequest,
  fetchAdminProfile,
  updateAdminProfile,
} from '../services/adminAuthService'

export function AdminAuthProvider({ children }) {
  const [token, setToken] = useState(() => getAdminToken())
  const [admin, setAdmin] = useState(() => {
    const stored = getStoredAdminUser()
    return stored?.role === 'admin' ? stored : null
  })
  const [initializing, setInitializing] = useState(() => Boolean(getAdminToken()))

  const logout = useCallback(() => {
    clearAdminSession()
    setToken('')
    setAdmin(null)
  }, [])

  const verifySession = useCallback(async () => {
    const activeToken = getAdminToken()
    if (!activeToken) {
      logout()
      setInitializing(false)
      return null
    }

    try {
      const response = await fetchAdminProfile()
      const user = response?.user
      if (!user || user.role !== 'admin') {
        logout()
        return null
      }
      setAdminSession(activeToken, user)
      setToken(activeToken)
      setAdmin(user)
      return user
    } catch {
      logout()
      return null
    } finally {
      setInitializing(false)
    }
  }, [logout])

  useEffect(() => {
    const activeToken = getAdminToken()
    if (!activeToken) return undefined

    let active = true
    fetchAdminProfile()
      .then((response) => {
        if (!active) return
        const user = response?.user
        if (!user || user.role !== 'admin') {
          logout()
          return
        }
        setAdminSession(activeToken, user)
        setToken(activeToken)
        setAdmin(user)
      })
      .catch(() => {
        if (active) logout()
      })
      .finally(() => {
        if (active) setInitializing(false)
      })

    return () => {
      active = false
    }
  }, [logout])

  const login = useCallback(async ({ email, password }) => {
    const data = await adminLoginRequest({ email, password })
    if (!data?.token || !data?.user) {
      throw new Error(data?.message || 'Invalid login response from server.')
    }
    if (data.user.role !== 'admin') {
      throw new Error(
        'Access denied. This account has customer role; administrator privileges are required.'
      )
    }
    setAdminSession(data.token, data.user)
    setToken(data.token)
    setAdmin(data.user)
    return data
  }, [])

  const saveProfile = useCallback(async ({ name, email, phone }) => {
    try {
      const data = await updateAdminProfile({ name, email, phone })
      if (data?.user) {
        setAdminSession(getAdminToken(), data.user)
        setAdmin(data.user)
      }
      return data
    } catch (error) {
      throw new Error(extractApiError(error, 'Unable to update admin profile.'), { cause: error })
    }
  }, [])

  const value = useMemo(
    () => ({
      admin,
      token,
      initializing,
      isAuthenticated: Boolean(token && admin && admin.role === 'admin'),
      login,
      logout,
      verifySession,
      saveProfile,
    }),
    [admin, token, initializing, login, logout, verifySession, saveProfile]
  )

  return (
    <AdminAuthContext.Provider value={value}>
      {children}
    </AdminAuthContext.Provider>
  )
}
