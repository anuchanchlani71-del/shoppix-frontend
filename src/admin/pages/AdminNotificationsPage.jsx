import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertTriangle,
  Bell,
  BellRing,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Database,
  ExternalLink,
  Eye,
  MailOpen,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { useAdminUI } from '../context/adminContexts'
import StatCard from '../components/StatCard'
import ConfirmModal from '../components/ConfirmModal'
import { extractApiError } from '../services/adminApi'
import {
  deleteAdminNotification,
  fetchAdminNotifications,
  markAllAdminNotificationsRead,
  markAdminNotificationRead,
} from '../services/adminNotificationService'
import { formatDateShort } from '../utils/adminFormatters'

const CATEGORIES = [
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

const TYPES = ['INFO', 'SUCCESS', 'WARNING', 'CRITICAL']
const PAGE_SIZE = 12

const typeBadgeClass = (type) => {
  if (type === 'CRITICAL') return 'adm-badge--danger'
  if (type === 'WARNING') return 'adm-badge--warning'
  if (type === 'SUCCESS') return 'adm-badge--success'
  return 'adm-badge--blue'
}

function AdminNotificationsPage() {
  const navigate = useNavigate()
  const { refreshNotifications, notificationPrefs, toggleNotificationCategoryPref } = useAdminUI()

  const [notifications, setNotifications] = useState([])
  const [summary, setSummary] = useState({ total: 0, unread: 0, read: 0 })
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: PAGE_SIZE, totalPages: 1 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [activeTab, setActiveTab] = useState('ALL')
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('ALL')
  const [typeFilter, setTypeFilter] = useState('ALL')
  const [page, setPage] = useState(1)

  const [selectedNotification, setSelectedNotification] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [busyAction, setBusyAction] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim())
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [searchInput])

  const buildQuery = useCallback(
    () => ({
      page,
      limit: PAGE_SIZE,
      search,
      category: categoryFilter,
      type: typeFilter,
      isRead: activeTab === 'UNREAD' ? 'false' : activeTab === 'READ' ? 'true' : 'all',
    }),
    [page, search, categoryFilter, typeFilter, activeTab]
  )

  const loadList = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await fetchAdminNotifications(buildQuery())
      setNotifications(Array.isArray(data.notifications) ? data.notifications : [])
      if (data.summary) setSummary(data.summary)
      if (data.pagination) setPagination(data.pagination)
    } catch (err) {
      setError(extractApiError(err, 'Unable to load notifications from MongoDB.'))
    } finally {
      setLoading(false)
    }
  }, [buildQuery])

  useEffect(() => {
    let active = true
    fetchAdminNotifications(buildQuery())
      .then((data) => {
        if (!active) return
        setNotifications(Array.isArray(data.notifications) ? data.notifications : [])
        if (data.summary) setSummary(data.summary)
        if (data.pagination) setPagination(data.pagination)
        setError('')
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Unable to load notifications from MongoDB.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [buildQuery])

  const handleToggleRead = async (item, nextIsRead) => {
    setBusyAction(true)
    try {
      const data = await markAdminNotificationRead(item._id, nextIsRead)
      toast.success(data.message || 'Notification updated')
      if (selectedNotification?._id === item._id) {
        setSelectedNotification(data.notification)
      }
      loadList()
      refreshNotifications()
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to update notification'))
    } finally {
      setBusyAction(false)
    }
  }

  const handleMarkAllRead = async () => {
    setBusyAction(true)
    try {
      const data = await markAllAdminNotificationsRead()
      toast.success(data.message || 'Marked all notifications as read')
      loadList()
      refreshNotifications()
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to mark all as read'))
    } finally {
      setBusyAction(false)
    }
  }

  const handleOpenDetail = (item) => {
    setSelectedNotification(item)
    if (!item.isRead) {
      markAdminNotificationRead(item._id, true)
        .then((data) => {
          if (data.notification) setSelectedNotification(data.notification)
          loadList()
          refreshNotifications()
        })
        .catch(() => {})
    }
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    setBusyAction(true)
    try {
      const data = await deleteAdminNotification(deleteTarget._id)
      toast.success(data.message || 'Notification deleted')
      if (selectedNotification?._id === deleteTarget._id) setSelectedNotification(null)
      setDeleteTarget(null)
      loadList()
      refreshNotifications()
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to delete notification'))
    } finally {
      setBusyAction(false)
    }
  }

  const clearFilters = () => {
    setSearchInput('')
    setSearch('')
    setCategoryFilter('ALL')
    setTypeFilter('ALL')
    setActiveTab('ALL')
    setPage(1)
  }

  return (
    <div>
      <header className="adm-page-head">
        <div>
          <span className="adm-eyebrow">
            <Bell size={13} /> REAL-TIME SYSTEM ALERTS
          </span>
          <h1 className="adm-page-title">Notifications Center</h1>
          <p className="adm-page-subtitle">
            Monitor order placements, low-stock warnings, returns, reviews, and customer registrations.
          </p>
        </div>
        <div className="adm-head-actions">
          <span className="adm-badge adm-badge--success">
            <Database size={12} /> Live MongoDB Data
          </span>
          <button
            type="button"
            className="adm-btn adm-btn--secondary adm-btn--sm"
            onClick={loadList}
            disabled={loading}
          >
            <RefreshCw size={14} /> Refresh
          </button>
          <button
            type="button"
            className="adm-btn adm-btn--primary"
            disabled={busyAction || summary.unread === 0}
            onClick={handleMarkAllRead}
          >
            <CheckCheck size={16} /> Mark All Read
          </button>
        </div>
      </header>

      <section className="adm-kpi-grid adm-kpi-grid--3">
        <StatCard label="Total Alerts" value={summary.total} icon={Bell} subtitle="All accessible alerts" />
        <StatCard label="Unread Alerts" value={summary.unread} icon={BellRing} tone="warning" subtitle="Needs review" />
        <StatCard label="Read Alerts" value={summary.read} icon={MailOpen} tone="success" subtitle="Acknowledged" />
      </section>

      <div className="adm-tabs" role="tablist">
        {[
          { id: 'ALL', label: `All (${summary.total})` },
          { id: 'UNREAD', label: `Unread (${summary.unread})` },
          { id: 'READ', label: `Read (${summary.read})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            className={`adm-tab-btn ${activeTab === tab.id ? 'is-active' : ''}`}
            onClick={() => {
              setActiveTab(tab.id)
              setPage(1)
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <section className="adm-dash-grid">
        <div className="adm-card adm-card--glass">
          <div className="adm-toolbar">
            <div className="adm-toolbar-group" style={{ flexWrap: 'wrap' }}>
              <div className="adm-toolbar-search">
                <Search size={16} />
                <input
                  type="search"
                  className="adm-input"
                  placeholder="Search notification title or message..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                />
              </div>

              <select
                className="adm-select"
                style={{ width: 'auto', minWidth: 150 }}
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value)
                  setPage(1)
                }}
                aria-label="Filter by category"
              >
                <option value="ALL">All Categories</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <select
                className="adm-select"
                style={{ width: 'auto', minWidth: 135 }}
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value)
                  setPage(1)
                }}
                aria-label="Filter by severity"
              >
                <option value="ALL">All Types</option>
                {TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>

              {(search || categoryFilter !== 'ALL' || typeFilter !== 'ALL' || activeTab !== 'ALL') && (
                <button
                  type="button"
                  className="adm-btn adm-btn--secondary adm-btn--sm"
                  onClick={clearFilters}
                >
                  Clear Filters
                </button>
              )}
            </div>
          </div>

          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[0, 1, 2, 3].map((slot) => (
                <div key={slot} className="adm-skeleton" style={{ height: 58 }} />
              ))}
            </div>
          ) : error ? (
            <div className="adm-empty-state">
              <span className="adm-empty-icon">
                <AlertTriangle size={24} />
              </span>
              <h3>Failed to load notifications</h3>
              <p>{error}</p>
            </div>
          ) : notifications.length === 0 ? (
            <div className="adm-empty-state">
              <span className="adm-empty-icon">
                <Bell size={24} />
              </span>
              <h3>No notifications found</h3>
              <p>Business events like new orders, returns, and reviews generate alerts here.</p>
            </div>
          ) : (
            <>
              <div className="adm-mini-list">
                {notifications.map((item) => (
                  <div
                    key={item._id}
                    className="adm-mini-row"
                    style={{
                      background: item.isRead ? '#ffffff' : 'rgba(239, 246, 255, 0.85)',
                      borderLeft: item.isRead ? '3px solid transparent' : '3px solid #2563eb',
                    }}
                  >
                    <div
                      className="adm-mini-info"
                      style={{ cursor: 'pointer', flex: 1 }}
                      onClick={() => handleOpenDetail(item)}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                        <span className={`adm-badge ${typeBadgeClass(item.type)}`}>{item.type}</span>
                        <span className="adm-badge adm-badge--neutral">{item.category}</span>
                        {!item.isRead && <span className="adm-badge adm-badge--blue">Unread</span>}
                      </div>
                      <strong style={{ display: 'block', fontSize: 13.5 }}>{item.title}</strong>
                      <span style={{ display: 'block', fontSize: 12.5, color: '#475569' }}>
                        {item.message}
                      </span>
                      <span style={{ fontSize: 11.5, color: '#64748b' }}>
                        {formatDateShort(item.createdAt)}
                      </span>
                    </div>

                    <div className="adm-row-actions">
                      <button
                        type="button"
                        className="adm-icon-btn"
                        title="View notification"
                        onClick={() => handleOpenDetail(item)}
                      >
                        <Eye size={15} />
                      </button>
                      <button
                        type="button"
                        className="adm-icon-btn"
                        title={item.isRead ? 'Mark unread' : 'Mark read'}
                        disabled={busyAction}
                        onClick={() => handleToggleRead(item, !item.isRead)}
                      >
                        <MailOpen size={15} />
                      </button>
                      <button
                        type="button"
                        className="adm-icon-btn adm-icon-btn--danger"
                        title="Delete notification"
                        disabled={busyAction}
                        onClick={() => setDeleteTarget(item)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="adm-pagination" style={{ marginTop: 16 }}>
                <span className="adm-pagination-info">
                  Page {pagination.page} of {pagination.totalPages} • {pagination.total} alerts
                </span>
                <div className="adm-pagination-controls">
                  <button
                    type="button"
                    className="adm-btn adm-btn--secondary adm-btn--sm"
                    disabled={pagination.page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft size={15} /> Previous
                  </button>
                  <button
                    type="button"
                    className="adm-btn adm-btn--secondary adm-btn--sm"
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next <ChevronRight size={15} />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        <aside className="adm-card">
          <div className="adm-card-head">
            <div>
              <h2 className="adm-card-title">Bell Tray Filter Preferences</h2>
              <p className="adm-card-desc">Choose which alert categories display in the top bell menu</p>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {CATEGORIES.map((cat) => (
              <label
                key={cat}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: 13,
                  padding: '6px 4px',
                  borderBottom: '1px solid #f1f5f9',
                }}
              >
                <span>{cat}</span>
                <input
                  type="checkbox"
                  checked={notificationPrefs[cat] !== false}
                  onChange={() => toggleNotificationCategoryPref(cat)}
                />
              </label>
            ))}
          </div>
        </aside>
      </section>

      <AnimatePresence>
        {selectedNotification && (
          <motion.div
            className="adm-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedNotification(null)}
          >
            <motion.div
              className="adm-modal"
              role="dialog"
              aria-modal="true"
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="adm-modal-head">
                <h3>{selectedNotification.title}</h3>
                <button
                  type="button"
                  className="adm-icon-btn"
                  onClick={() => setSelectedNotification(null)}
                >
                  <X size={16} />
                </button>
              </div>
              <div className="adm-modal-body adm-form-stack">
                <div style={{ display: 'flex', gap: 8 }}>
                  <span className={`adm-badge ${typeBadgeClass(selectedNotification.type)}`}>
                    {selectedNotification.type}
                  </span>
                  <span className="adm-badge adm-badge--neutral">{selectedNotification.category}</span>
                </div>
                <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.6, color: '#334155' }}>
                  {selectedNotification.message}
                </p>
                <span style={{ fontSize: 12, color: '#64748b' }}>
                  Created {formatDateShort(selectedNotification.createdAt)}
                </span>
              </div>
              <div className="adm-modal-foot">
                {selectedNotification.actionUrl && (
                  <button
                    type="button"
                    className="adm-btn adm-btn--secondary"
                    onClick={() => {
                      const target = selectedNotification.actionUrl
                      setSelectedNotification(null)
                      navigate(target)
                    }}
                  >
                    <ExternalLink size={14} /> View Related Module
                  </button>
                )}
                <button
                  type="button"
                  className="adm-btn adm-btn--primary"
                  onClick={() => setSelectedNotification(null)}
                >
                  Done
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Notification"
        tone="danger"
        loading={busyAction}
        message={`Delete "${deleteTarget?.title || ''}"?`}
        confirmLabel="Delete"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}

export default AdminNotificationsPage
