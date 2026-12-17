import { createContext, useContext } from 'react'

export const AdminAuthContext = createContext(null)
export const AdminUIContext = createContext(null)

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext)
  if (!ctx) {
    throw new Error('useAdminAuth must be used inside AdminAuthProvider')
  }
  return ctx
}

export function useAdminUI() {
  const ctx = useContext(AdminUIContext)
  if (!ctx) {
    throw new Error('useAdminUI must be used inside AdminUIProvider')
  }
  return ctx
}
