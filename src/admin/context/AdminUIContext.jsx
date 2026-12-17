import { useCallback, useEffect, useMemo, useState } from 'react'
import { AdminUIContext } from './adminContexts'
import { fetchAdminProducts } from '../services/adminProductService'
import { fetchAdminCategories } from '../services/adminCategoryService'
import { checkBackendHealth } from '../services/adminAuthService'
import { getAdminToken } from '../services/adminApi'
import {
  deleteAdminNotification,
  fetchAdminNotifications,
  markAllAdminNotificationsRead,
  markAdminNotificationRead,
} from '../services/adminNotificationService'

const PREFS_KEY = 'shoppix_admin_prefs'

const NOTIFICATION_CATEGORIES = [
  'ORDER',
  'PAYMENT',
  'RETURN',
  'REFUND',
  'CUSTOMER',
  'PRODUCT',
  'INVENTORY',
  'REVIEW',
  'SYSTEM',
]

const DEFAULT_NOTIFICATION_PREFS = Object.fromEntries(
  NOTIFICATION_CATEGORIES.map((cat) => [cat, true])
)

const DEFAULT_PREFS = {
  smoothScroll: true,
  enable3D: true,
  compactSidebar: false,
  dateFormat: 'DD MMM YYYY',
}

const loadPrefs = () => {
  try {
    const raw = localStorage.getItem(PREFS_KEY)
    if (!raw) return DEFAULT_PREFS
    const parsed = JSON.parse(raw)
    return {
      smoothScroll: parsed?.smoothScroll !== false,
      enable3D: parsed?.enable3D !== false,
      compactSidebar: Boolean(parsed?.compactSidebar),
      dateFormat: parsed?.dateFormat || 'DD MMM YYYY',
    }
  } catch {
    return DEFAULT_PREFS
  }
}

export function AdminUIProvider({ children }) {
  const [prefs, setPrefs] = useState(loadPrefs)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => loadPrefs().compactSidebar)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [catalogSnapshot, setCatalogSnapshot] = useState({
    products: [],
    categories: [],
    apiOnline: true,
    latencyMs: null,
    loading: false,
    lastSyncedAt: null,
  })

  const [notifications, setNotifications] = useState([])
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0)
  const [notificationPrefs, setNotificationPrefs] = useState(DEFAULT_NOTIFICATION_PREFS)

  useEffect(() => {
    try {
      localStorage.setItem(
        PREFS_KEY,
        JSON.stringify({ ...prefs, compactSidebar: sidebarCollapsed })
      )
    } catch {
      // ignore storage errors
    }
  }, [prefs, sidebarCollapsed])

  const refreshNotifications = useCallback(async () => {
    if (!getAdminToken()) return
    try {
      const data = await fetchAdminNotifications({ limit: 15, page: 1 })
      setNotifications(Array.isArray(data?.notifications) ? data.notifications : [])
      setUnreadNotificationCount(Number(data?.unreadCount || 0))
    } catch {
      // keep existing state cleanly if role lacks notifications.manage
    }
  }, [])

  useEffect(() => {
    if (!getAdminToken()) return undefined
    let active = true
    fetchAdminNotifications({ limit: 15, page: 1 })
      .then((data) => {
        if (!active) return
        setNotifications(Array.isArray(data?.notifications) ? data.notifications : [])
        setUnreadNotificationCount(Number(data?.unreadCount || 0))
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const updatePref = useCallback((key, value) => {
    setPrefs((prev) => ({ ...prev, [key]: value }))
    if (key === 'compactSidebar') {
      setSidebarCollapsed(Boolean(value))
    }
  }, [])

  const resetPrefs = useCallback(() => {
    setPrefs(DEFAULT_PREFS)
    setSidebarCollapsed(DEFAULT_PREFS.compactSidebar)
  }, [])

  const refreshCatalogSnapshot = useCallback(async () => {
    setCatalogSnapshot((prev) => ({ ...prev, loading: true }))
    try {
      const [productsRes, categoriesRes, healthRes] = await Promise.allSettled([
        fetchAdminProducts(),
        fetchAdminCategories({ includeInactive: true }),
        checkBackendHealth(),
      ])

      const products =
        productsRes.status === 'fulfilled' && Array.isArray(productsRes.value?.products)
          ? productsRes.value.products
          : []

      const categories =
        categoriesRes.status === 'fulfilled' && Array.isArray(categoriesRes.value?.data)
          ? categoriesRes.value.data
          : []

      const apiOnline = healthRes.status === 'fulfilled' && Boolean(healthRes.value?.success)
      const latencyMs = healthRes.status === 'fulfilled' ? healthRes.value?.latencyMs : null

      setCatalogSnapshot({
        products,
        categories,
        apiOnline,
        latencyMs,
        loading: false,
        lastSyncedAt: new Date().toISOString(),
      })
    } catch {
      setCatalogSnapshot((prev) => ({ ...prev, apiOnline: false, loading: false }))
    }
  }, [])

  const markNotificationReadState = useCallback(async (id, isRead = true) => {
    const data = await markAdminNotificationRead(id, isRead)
    setNotifications((prev) =>
      prev.map((n) => (n._id === id ? { ...n, isRead, readAt: data?.notification?.readAt } : n))
    )
    setUnreadNotificationCount((prev) => (isRead ? Math.max(0, prev - 1) : prev + 1))
    return data
  }, [])

  const markAllNotificationsRead = useCallback(async () => {
    const data = await markAllAdminNotificationsRead()
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
    setUnreadNotificationCount(0)
    return data
  }, [])

  const deleteNotificationItem = useCallback(async (id) => {
    await deleteAdminNotification(id)
    setNotifications((prev) => {
      const target = prev.find((n) => n._id === id)
      if (target && !target.isRead) {
        setUnreadNotificationCount((cnt) => Math.max(0, cnt - 1))
      }
      return prev.filter((n) => n._id !== id)
    })
  }, [])

  const toggleNotificationCategoryPref = useCallback((category) => {
    setNotificationPrefs((prev) => ({ ...prev, [category]: !prev[category] }))
  }, [])

  const resetNotificationPrefs = useCallback(() => {
    setNotificationPrefs(DEFAULT_NOTIFICATION_PREFS)
  }, [])

  const value = useMemo(
    () => ({
      prefs,
      updatePref,
      resetPrefs,
      sidebarCollapsed,
      setSidebarCollapsed,
      toggleSidebar: () => setSidebarCollapsed((prev) => !prev),
      mobileMenuOpen,
      setMobileMenuOpen,
      catalogSnapshot,
      refreshCatalogSnapshot,
      notifications,
      notificationPrefs,
      unreadNotificationCount,
      refreshNotifications,
      markNotificationReadState,
      markAllNotificationsRead,
      deleteNotificationItem,
      toggleNotificationCategoryPref,
      resetNotificationPrefs,
    }),
    [
      prefs,
      updatePref,
      resetPrefs,
      sidebarCollapsed,
      mobileMenuOpen,
      catalogSnapshot,
      refreshCatalogSnapshot,
      notifications,
      notificationPrefs,
      unreadNotificationCount,
      refreshNotifications,
      markNotificationReadState,
      markAllNotificationsRead,
      deleteNotificationItem,
      toggleNotificationCategoryPref,
      resetNotificationPrefs,
    ]
  )

  return <AdminUIContext.Provider value={value}>{children}</AdminUIContext.Provider>
}
