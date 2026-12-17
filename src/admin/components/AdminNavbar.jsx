import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertTriangle,
  Bell,
  ChevronDown,
  ExternalLink,
  FolderTree,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  Search,
  Settings,
  UserCog,
  X,
} from 'lucide-react'
import { useAdminAuth, useAdminUI } from '../context/adminContexts'
import { formatDateShort, formatINR, getInitials } from '../utils/adminFormatters'

const dropdownMotion = {
  initial: { opacity: 0, y: 8, scale: 0.97 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: 6, scale: 0.97 },
  transition: { duration: 0.16, ease: [0.22, 1, 0.36, 1] },
}

function AdminNavbar() {
  const navigate = useNavigate()
  const { admin, logout } = useAdminAuth()
  const {
    sidebarCollapsed,
    toggleSidebar,
    setMobileMenuOpen,
    catalogSnapshot,
    refreshCatalogSnapshot,
    notifications,
    notificationPrefs,
    unreadNotificationCount,
    markNotificationReadState,
  } = useAdminUI()

  const visibleNotifications = useMemo(
    () =>
      notifications
        .filter((n) => notificationPrefs[n.category] !== false)
        .slice(0, 5),
    [notifications, notificationPrefs]
  )

  const [query, setQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [alertsOpen, setAlertsOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)

  const searchRef = useRef(null)
  const alertsRef = useRef(null)
  const profileRef = useRef(null)

  useEffect(() => {
    const handleOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) setSearchOpen(false)
      if (alertsRef.current && !alertsRef.current.contains(event.target)) setAlertsOpen(false)
      if (profileRef.current && !profileRef.current.contains(event.target)) setProfileOpen(false)
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setSearchOpen(false)
        setAlertsOpen(false)
        setProfileOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  const searchMatches = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return { products: [], categories: [] }
    const products = catalogSnapshot.products
      .filter(
        (p) =>
          p.name?.toLowerCase().includes(q) ||
          p.category?.toLowerCase().includes(q)
      )
      .slice(0, 5)
    const categories = catalogSnapshot.categories
      .filter((c) => c.name?.toLowerCase().includes(q))
      .slice(0, 3)
    return { products, categories }
  }, [query, catalogSnapshot.products, catalogSnapshot.categories])

  const hasMatches = searchMatches.products.length > 0 || searchMatches.categories.length > 0

  return (
    <header className="adm-navbar">
      <div className="adm-navbar-left">
        <button
          type="button"
          className="adm-icon-btn adm-mobile-menu-btn"
          aria-label="Open admin menu"
          onClick={() => setMobileMenuOpen(true)}
        >
          <Menu size={18} />
        </button>

        <button
          type="button"
          className="adm-icon-btn adm-desktop-collapse-btn"
          aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          onClick={toggleSidebar}
        >
          {sidebarCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
        </button>

        <div className="adm-search-wrap" ref={searchRef}>
          <div className="adm-search-box">
            <Search size={16} color="#64748b" />
            <input
              type="search"
              value={query}
              placeholder="Search products or categories..."
              aria-label="Search admin catalog"
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value)
                setSearchOpen(true)
              }}
            />
            {query && (
              <button
                type="button"
                className="adm-search-clear"
                aria-label="Clear search"
                onClick={() => setQuery('')}
              >
                <X size={15} />
              </button>
            )}
          </div>

          <AnimatePresence>
            {searchOpen && query.trim().length > 0 && (
              <motion.div className="adm-dropdown-menu" {...dropdownMotion}>
                {!hasMatches ? (
                  <div style={{ padding: '14px 12px', fontSize: 13, color: '#64748b' }}>
                    No catalog matches for “{query.trim()}”
                  </div>
                ) : (
                  <>
                    {searchMatches.categories.length > 0 && (
                      <div>
                        <span className="adm-dropdown-label">Categories</span>
                        {searchMatches.categories.map((cat) => (
                          <button
                            type="button"
                            key={cat._id}
                            className="adm-dropdown-item"
                            onClick={() => {
                              setSearchOpen(false)
                              setQuery('')
                              navigate('/admin/categories')
                            }}
                          >
                            <span
                              style={{
                                width: 34,
                                height: 34,
                                borderRadius: 8,
                                background: '#eff6ff',
                                color: '#2563eb',
                                display: 'grid',
                                placeItems: 'center',
                              }}
                            >
                              <FolderTree size={16} />
                            </span>
                            <span className="adm-dropdown-item-text">
                              <strong>{cat.name}</strong>
                              <small>{cat.isActive !== false ? 'Active category' : 'Inactive'}</small>
                            </span>
                          </button>
                        ))}
                      </div>
                    )}

                    {searchMatches.products.length > 0 && (
                      <div>
                        <span className="adm-dropdown-label">Products</span>
                        {searchMatches.products.map((product) => (
                          <button
                            type="button"
                            key={product._id}
                            className="adm-dropdown-item"
                            onClick={() => {
                              setSearchOpen(false)
                              setQuery('')
                              navigate(`/admin/products/edit/${product._id}`)
                            }}
                          >
                            <img src={product.image} alt={product.name} />
                            <span className="adm-dropdown-item-text">
                              <strong>{product.name}</strong>
                              <small>
                                {product.category} • {formatINR(product.price)} • Stock: {product.stock}
                              </small>
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="adm-navbar-right">
        <div
          className="adm-health-pill"
          title="Backend API status (/api/test)"
        >
          <span className={`adm-health-dot ${catalogSnapshot.apiOnline ? '' : 'is-offline'}`} />
          <span>
            {catalogSnapshot.apiOnline
              ? `API Online${catalogSnapshot.latencyMs ? ` • ${catalogSnapshot.latencyMs}ms` : ''}`
              : 'API Unreachable'}
          </span>
        </div>

        <button
          type="button"
          className="adm-icon-btn"
          title="Sync catalog data"
          aria-label="Sync catalog data"
          onClick={refreshCatalogSnapshot}
        >
          <RefreshCw
            size={16}
            style={
              catalogSnapshot.loading
                ? { animation: 'spin 0.9s linear infinite' }
                : undefined
            }
          />
        </button>

        {/* NOTIFICATIONS */}
        <div className="adm-nav-dropdown-wrap" ref={alertsRef}>
          <button
            type="button"
            className="adm-icon-btn adm-bell-btn"
            aria-label="Notifications center"
            aria-expanded={alertsOpen}
            onClick={() => {
              setAlertsOpen((prev) => !prev)
              setProfileOpen(false)
            }}
          >
            <Bell size={17} />
            {unreadNotificationCount > 0 && (
              <span className="adm-bell-count">{unreadNotificationCount}</span>
            )}
          </button>

          <AnimatePresence>
            {alertsOpen && (
              <motion.div className="adm-dropdown-menu" {...dropdownMotion}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '4px 10px 6px',
                  }}
                >
                  <span className="adm-dropdown-label" style={{ padding: 0 }}>
                    Notifications ({unreadNotificationCount} unread)
                  </span>
                  <span className="adm-badge adm-badge--success" style={{ fontSize: 9.5, padding: '2px 7px' }}>
                    Live
                  </span>
                </div>

                {visibleNotifications.length === 0 ? (
                  <div style={{ padding: '14px 12px', fontSize: 13, color: '#64748b' }}>
                    No recent notifications.
                  </div>
                ) : (
                  visibleNotifications.map((item) => (
                    <button
                      type="button"
                      key={item._id}
                      className="adm-dropdown-item"
                      onClick={() => {
                        if (!item.isRead) {
                          markNotificationReadState(item._id, true).catch(() => {})
                        }
                        setAlertsOpen(false)
                        navigate(item.actionUrl || '/admin/notifications')
                      }}
                    >
                      <span
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: 9,
                          display: 'grid',
                          placeItems: 'center',
                          flexShrink: 0,
                          background:
                            item.type === 'CRITICAL'
                              ? '#fef2f2'
                              : item.type === 'WARNING'
                                ? '#fffbeb'
                                : '#eff6ff',
                          color:
                            item.type === 'CRITICAL'
                              ? '#dc2626'
                              : item.type === 'WARNING'
                                ? '#d97706'
                                : '#2563eb',
                        }}
                      >
                        <AlertTriangle size={15} />
                      </span>
                      <span className="adm-dropdown-item-text">
                        <strong>{item.title}</strong>
                        <small>
                          {item.category} • {formatDateShort(item.createdAt)}
                        </small>
                      </span>
                    </button>
                  ))
                )}

                <div style={{ borderTop: '1px solid #f1f5f9', marginTop: 6, paddingTop: 6 }}>
                  <button
                    type="button"
                    className="adm-btn adm-btn--secondary adm-btn--sm"
                    style={{ width: '100%' }}
                    onClick={() => {
                      setAlertsOpen(false)
                      navigate('/admin/notifications')
                    }}
                  >
                    Open Notifications Center →
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* ADMIN PROFILE */}
        <div className="adm-nav-dropdown-wrap" ref={profileRef}>
          <button
            type="button"
            className="adm-profile-trigger"
            aria-expanded={profileOpen}
            onClick={() => {
              setProfileOpen((prev) => !prev)
              setAlertsOpen(false)
            }}
          >
            <span className="adm-avatar">{getInitials(admin?.name)}</span>
            <span className="adm-profile-meta">
              <strong>{admin?.name || 'Admin'}</strong>
              <span>Administrator</span>
            </span>
            <ChevronDown size={15} color="#64748b" />
          </button>

          <AnimatePresence>
            {profileOpen && (
              <motion.div
                className="adm-dropdown-menu"
                style={{ minWidth: 220 }}
                {...dropdownMotion}
              >
                <div style={{ padding: '8px 10px 10px', borderBottom: '1px solid #f1f5f9', marginBottom: 4 }}>
                  <div style={{ fontSize: 13, fontWeight: 750, color: '#172554' }}>{admin?.name}</div>
                  <div style={{ fontSize: 11.5, color: '#64748b' }}>{admin?.email}</div>
                </div>
                <button
                  type="button"
                  className="adm-dropdown-item"
                  onClick={() => {
                    setProfileOpen(false)
                    navigate('/admin/profile')
                  }}
                >
                  <UserCog size={16} color="#2563eb" />
                  <span className="adm-dropdown-item-text">
                    <strong>Admin Profile</strong>
                  </span>
                </button>
                <button
                  type="button"
                  className="adm-dropdown-item"
                  onClick={() => {
                    setProfileOpen(false)
                    navigate('/admin/settings')
                  }}
                >
                  <Settings size={16} color="#2563eb" />
                  <span className="adm-dropdown-item-text">
                    <strong>Workspace Settings</strong>
                  </span>
                </button>
                <a href="/" className="adm-dropdown-item" style={{ textDecoration: 'none' }}>
                  <ExternalLink size={16} color="#2563eb" />
                  <span className="adm-dropdown-item-text">
                    <strong>Customer Storefront</strong>
                  </span>
                </a>
                <button
                  type="button"
                  className="adm-dropdown-item"
                  style={{ color: '#dc2626' }}
                  onClick={() => {
                    setProfileOpen(false)
                    logout()
                  }}
                >
                  <LogOut size={16} />
                  <span className="adm-dropdown-item-text">
                    <strong>Sign Out</strong>
                  </span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  )
}

export default AdminNavbar
