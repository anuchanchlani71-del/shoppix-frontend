import { useEffect } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Activity,
  BarChart3,
  Bell,
  Boxes,
  CreditCard,
  ExternalLink,
  FileBarChart2,
  FolderTree,
  Globe,
  KeyRound,
  LayoutDashboard,
  LogOut,
  MessageSquareText,
  Package,
  RotateCcw,
  Settings,
  ShoppingBag,
  Ticket,
  UserCog,
  Users,
  X,
} from 'lucide-react'
import { useAdminAuth, useAdminUI } from '../context/adminContexts'

const NAV_GROUPS = [
  {
    label: 'MAIN',
    items: [
      { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    ],
  },
  {
    label: 'CATALOG',
    items: [
      {
        to: '/admin/products',
        label: 'Products',
        icon: Package,
        matchPrefix: '/admin/products',
      },
      { to: '/admin/categories', label: 'Categories', icon: FolderTree },
      { to: '/admin/inventory', label: 'Inventory', icon: Boxes },
      { to: '/admin/reviews', label: 'Reviews & Ratings', icon: MessageSquareText, perm: 'reviews.moderate' },
      { to: '/admin/content', label: 'Website Content', icon: Globe, perm: 'cms.manage' },
    ],
  },
  {
    label: 'BUSINESS',
    items: [
      { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
      { to: '/admin/reports', label: 'Reports', icon: FileBarChart2, pill: 'Sample' },
    ],
  },
  {
    label: 'SALES',
    items: [
      { to: '/admin/orders', label: 'Orders', icon: ShoppingBag, perm: 'orders.view' },
      { to: '/admin/customers', label: 'Customers', icon: Users, perm: 'customers.view' },
      { to: '/admin/payments-shipping', label: 'Payments & Shipping', icon: CreditCard, pill: 'Sample', perm: 'orders.view' },
      { to: '/admin/returns', label: 'Returns & Refunds', icon: RotateCcw, perm: 'returns.view' },
      { to: '/admin/coupons', label: 'Coupons & Promos', icon: Ticket, perm: 'coupons.manage' },
    ],
  },
  {
    label: 'SYSTEM',
    items: [
      { to: '/admin/notifications', label: 'Notifications', icon: Bell, perm: 'notifications.manage' },
      { to: '/admin/activity-logs', label: 'Activity Logs', icon: Activity, perm: 'activityLogs.view' },
      { to: '/admin/roles', label: 'Roles & Permissions', icon: KeyRound, perm: 'roles.manage' },
      { to: '/admin/profile', label: 'Admin Profile', icon: UserCog },
      { to: '/admin/settings', label: 'Settings', icon: Settings, perm: 'settings.manage' },
    ],
  },
]

function AdminSidebar() {
  const { pathname } = useLocation()
  const { admin, logout } = useAdminAuth()
  const { mobileMenuOpen, setMobileMenuOpen } = useAdminUI()

  const canSeeNavItem = (item) => {
    if (!item.perm || admin?.isSuperAdmin) return true
    if (Array.isArray(admin?.permissions)) {
      return admin.permissions.includes(item.perm)
    }
    return true
  }

  useEffect(() => {
    if (!mobileMenuOpen) return undefined
    const handleEsc = (event) => {
      if (event.key === 'Escape') setMobileMenuOpen(false)
    }
    document.addEventListener('keydown', handleEsc)
    return () => document.removeEventListener('keydown', handleEsc)
  }, [mobileMenuOpen, setMobileMenuOpen])

  const isRouteActive = (item) => {
    if (item.matchPrefix) {
      return pathname === item.matchPrefix || pathname.startsWith(`${item.matchPrefix}/`)
    }
    return pathname === item.to
  }

  return (
    <>
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            className="adm-sidebar-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMobileMenuOpen(false)}
          />
        )}
      </AnimatePresence>

      <aside
        className={`adm-sidebar ${mobileMenuOpen ? 'is-mobile-open' : ''}`}
        aria-label="Admin sidebar navigation"
      >
        <div className="adm-sidebar-brand">
          <NavLink
            to="/admin/dashboard"
            className="adm-brand-link"
            onClick={() => setMobileMenuOpen(false)}
          >
            <span className="adm-brand-mark" aria-hidden="true">
              <svg viewBox="0 0 28 28">
                <path d="M7.5 10.5V8a6.5 6.5 0 0 1 13 0v2.5" />
                <path d="M5 10.5h18l-1.4 13a2 2 0 0 1-2 1.8H8.4a2 2 0 0 1-2-1.8L5 10.5Z" />
                <path d="M11 16.5c.8 1 2 1.5 3 1.5s2.2-.5 3-1.5" />
              </svg>
            </span>
            <span className="adm-brand-text">
              <span className="adm-brand-wordmark">
                SHOP<span>PIX.</span>
              </span>
              <span className="adm-brand-sub">Admin Suite</span>
            </span>
          </NavLink>

          <button
            type="button"
            className="adm-icon-btn adm-sidebar-close"
            aria-label="Close sidebar"
            onClick={() => setMobileMenuOpen(false)}
          >
            <X size={18} />
          </button>
        </div>

        <nav className="adm-sidebar-nav">
          {NAV_GROUPS.map((group) => {
            const visibleItems = group.items.filter(canSeeNavItem)
            if (visibleItems.length === 0) return null
            return (
              <div key={group.label}>
                <div className="adm-nav-group-label">{group.label}</div>
                <div className="adm-nav-list">
                  {visibleItems.map((item) => {
                    const Icon = item.icon
                    const active = isRouteActive(item)
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        title={item.label}
                        className={`adm-nav-item ${active ? 'is-active' : ''}`}
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        {active && (
                          <motion.span
                            layoutId="admSidebarActivePill"
                            className="adm-nav-active-bg"
                            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                          />
                        )}
                        <span className="adm-nav-icon">
                          <Icon size={18} strokeWidth={2.1} />
                        </span>
                        <span className="adm-nav-label">{item.label}</span>
                        {item.pill && <span className="adm-nav-pill">{item.pill}</span>}
                      </NavLink>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </nav>

        <div className="adm-sidebar-foot">
          <a
            href="/"
            className="adm-sidebar-foot-btn"
            title="Open Customer Storefront"
          >
            <ExternalLink size={17} />
            <span>View Storefront</span>
          </a>
          <button
            type="button"
            className="adm-sidebar-foot-btn adm-sidebar-foot-btn--danger"
            onClick={logout}
            title="Sign Out"
          >
            <LogOut size={17} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  )
}

export default AdminSidebar
