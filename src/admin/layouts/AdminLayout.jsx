import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import AdminSidebar from '../components/AdminSidebar'
import AdminNavbar from '../components/AdminNavbar'
import { useAdminUI } from '../context/adminContexts'
import { useAdminLenis } from '../hooks/useAdminLenis'
import { refreshAdminScrollTrigger } from '../utils/adminGsap'

const pageMotion = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -6 },
  transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] },
}

function AdminLayout() {
  const { pathname } = useLocation()
  const { sidebarCollapsed, prefs, refreshCatalogSnapshot } = useAdminUI()
  const { scrollToTop } = useAdminLenis(prefs.smoothScroll)

  useEffect(() => {
    refreshCatalogSnapshot()
  }, [refreshCatalogSnapshot])

  useEffect(() => {
    scrollToTop()
    refreshAdminScrollTrigger()
  }, [pathname, scrollToTop])

  return (
    <div className={`adm-shell ${sidebarCollapsed ? 'is-sidebar-collapsed' : ''}`}>
      <div className="adm-ambient-orb adm-ambient-orb--one" aria-hidden="true" />
      <div className="adm-ambient-orb adm-ambient-orb--two" aria-hidden="true" />

      <AdminSidebar />

      <div className="adm-main-area">
        <AdminNavbar />

        <main className="adm-content">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={pathname} {...pageMotion}>
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  )
}

export default AdminLayout
