import { useCallback, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertTriangle,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Database,
  Eye,
  IndianRupee,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  ShoppingBag,
  UserCheck,
  Users,
  X,
} from 'lucide-react'
import toast from 'react-hot-toast'
import StatCard from '../components/StatCard'
import ConfirmModal from '../components/ConfirmModal'
import { extractApiError } from '../services/adminApi'
import {
  fetchAdminCustomerById,
  fetchAdminCustomers,
  updateAdminCustomerStatus,
} from '../services/adminCustomerService'
import { formatDateShort, formatINR, getInitials } from '../utils/adminFormatters'

const PAGE_SIZE = 10

function AdminCustomersPage() {
  const [customers, setCustomers] = useState([])
  const [stats, setStats] = useState({
    totalCustomers: 0,
    activeCustomers: 0,
    inactiveCustomers: 0,
    newCustomersInRange: 0,
    customersWithOrders: 0,
    repeatCustomers: 0,
    totalQualifyingRevenue: 0,
    metricsDefinition: '',
  })
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: PAGE_SIZE,
    totalPages: 1,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [sortBy, setSortBy] = useState('newest')
  const [page, setPage] = useState(1)

  const [selectedDetail, setSelectedDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [toggleTarget, setToggleTarget] = useState(null)
  const [statusUpdating, setStatusUpdating] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim())
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [searchInput])

  const loadCustomers = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await fetchAdminCustomers({
        page,
        limit: PAGE_SIZE,
        search,
        status: statusFilter,
        startDate,
        endDate,
        sort: sortBy,
      })
      setCustomers(Array.isArray(data.customers) ? data.customers : [])
      if (data.stats) setStats(data.stats)
      if (data.pagination) setPagination(data.pagination)
    } catch (err) {
      setError(extractApiError(err, 'Unable to load customers from MongoDB.'))
    } finally {
      setLoading(false)
    }
  }, [page, search, statusFilter, startDate, endDate, sortBy])

  useEffect(() => {
    let active = true
    fetchAdminCustomers({
      page,
      limit: PAGE_SIZE,
      search,
      status: statusFilter,
      startDate,
      endDate,
      sort: sortBy,
    })
      .then((data) => {
        if (!active) return
        setCustomers(Array.isArray(data.customers) ? data.customers : [])
        if (data.stats) setStats(data.stats)
        if (data.pagination) setPagination(data.pagination)
        setError('')
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Unable to load customers from MongoDB.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [page, search, statusFilter, startDate, endDate, sortBy])

  const openCustomerDetail = async (cust) => {
    setSelectedDetail({
      customer: cust,
      addresses: [],
      recentOrders: [],
    })
    setDetailLoading(true)
    try {
      const data = await fetchAdminCustomerById(cust._id || cust.id)
      setSelectedDetail({
        customer: data.customer || cust,
        addresses: Array.isArray(data.addresses) ? data.addresses : [],
        recentOrders: Array.isArray(data.recentOrders) ? data.recentOrders : [],
      })
    } catch (err) {
      toast.error(extractApiError(err, 'Unable to load complete customer profile'))
    } finally {
      setDetailLoading(false)
    }
  }

  const confirmStatusToggle = async () => {
    if (!toggleTarget) return
    const targetId = toggleTarget._id || toggleTarget.id
    const nextIsActive = !toggleTarget.isActive
    setStatusUpdating(true)
    try {
      const data = await updateAdminCustomerStatus(targetId, nextIsActive)
      const nextStatusLabel = nextIsActive ? 'Active' : 'Inactive'
      setCustomers((prev) =>
        prev.map((c) =>
          (c._id || c.id) === targetId
            ? { ...c, isActive: nextIsActive, status: nextStatusLabel }
            : c
        )
      )
      if (selectedDetail?.customer && (selectedDetail.customer._id || selectedDetail.customer.id) === targetId) {
        setSelectedDetail((prev) =>
          prev
            ? {
                ...prev,
                customer: {
                  ...prev.customer,
                  isActive: nextIsActive,
                  status: nextStatusLabel,
                },
              }
            : null
        )
      }
      toast.success(data.message || `${toggleTarget.name} marked as ${nextStatusLabel}`)
      setToggleTarget(null)
      loadCustomers()
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to update customer status'))
    } finally {
      setStatusUpdating(false)
    }
  }

  const clearFilters = () => {
    setSearchInput('')
    setSearch('')
    setStatusFilter('all')
    setStartDate('')
    setEndDate('')
    setSortBy('newest')
    setPage(1)
  }

  const hasActiveFilters =
    Boolean(search) ||
    statusFilter !== 'all' ||
    Boolean(startDate) ||
    Boolean(endDate) ||
    sortBy !== 'newest'

  return (
    <div>
      <header className="adm-page-head">
        <div>
          <span className="adm-eyebrow">
            <Users size={13} /> CUSTOMER DIRECTORY
          </span>
          <h1 className="adm-page-title">Customers</h1>
          <p className="adm-page-subtitle">
            Manage registered customer accounts, lifetime qualifying spend, orders, and access status.
          </p>
        </div>
        <div className="adm-head-actions">
          <span className="adm-badge adm-badge--success">
            <Database size={12} /> Live MongoDB Data
          </span>
          <button
            type="button"
            className="adm-btn adm-btn--secondary adm-btn--sm"
            onClick={loadCustomers}
            disabled={loading}
          >
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </header>

      <section className="adm-kpi-grid adm-kpi-grid--4">
        <StatCard
          label="Total Customers"
          value={stats.totalCustomers}
          icon={Users}
          subtitle={`${stats.newCustomersInRange} new in range`}
        />
        <StatCard
          label="Active Accounts"
          value={stats.activeCustomers}
          icon={UserCheck}
          tone="success"
          subtitle={`${stats.inactiveCustomers} deactivated`}
        />
        <StatCard
          label="Repeat Customers"
          value={stats.repeatCustomers}
          icon={ShoppingBag}
          subtitle={`${stats.customersWithOrders} with orders`}
        />
        <StatCard
          label="Qualifying Revenue"
          value={stats.totalQualifyingRevenue}
          formatter={(v) => formatINR(v)}
          icon={IndianRupee}
          subtitle="Excludes cancelled & refunded"
        />
      </section>

      <section className="adm-card adm-card--glass">
        <div className="adm-toolbar">
          <div className="adm-toolbar-group" style={{ flexWrap: 'wrap' }}>
            <div className="adm-toolbar-search">
              <Search size={16} />
              <input
                type="search"
                className="adm-input"
                placeholder="Search customer name, email, or phone..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                aria-label="Search customers"
              />
            </div>

            <select
              className="adm-select"
              style={{ width: 'auto', minWidth: 145 }}
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value)
                setPage(1)
              }}
              aria-label="Filter by account status"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>

            <input
              type="date"
              className="adm-input"
              style={{ width: 'auto' }}
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value)
                setPage(1)
              }}
              aria-label="Registered from date"
            />
            <input
              type="date"
              className="adm-input"
              style={{ width: 'auto' }}
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value)
                setPage(1)
              }}
              aria-label="Registered to date"
            />

            <select
              className="adm-select"
              style={{ width: 'auto', minWidth: 140 }}
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value)
                setPage(1)
              }}
              aria-label="Sort customers"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
            </select>

            {hasActiveFilters && (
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
            {[0, 1, 2, 3, 4].map((slot) => (
              <div key={slot} className="adm-skeleton" style={{ height: 60 }} />
            ))}
          </div>
        ) : error ? (
          <div className="adm-empty-state">
            <span className="adm-empty-icon">
              <AlertTriangle size={24} />
            </span>
            <h3>Failed to load customers</h3>
            <p>{error}</p>
            <button type="button" className="adm-btn adm-btn--primary" onClick={loadCustomers}>
              Try Again
            </button>
          </div>
        ) : customers.length === 0 ? (
          <div className="adm-empty-state">
            <span className="adm-empty-icon">
              <Users size={24} />
            </span>
            <h3>No customers match your filters</h3>
            <p>
              {hasActiveFilters
                ? 'Clear your search or date/status filters to view customers.'
                : 'Registered customer accounts will appear here.'}
            </p>
            {hasActiveFilters && (
              <button type="button" className="adm-btn adm-btn--secondary" onClick={clearFilters}>
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Phone</th>
                    <th>Orders</th>
                    <th>Total Spend</th>
                    <th>Status</th>
                    <th>Registered</th>
                    <th>Last Order</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.map((cust) => (
                    <tr key={cust._id || cust.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                          <span className="adm-avatar">{getInitials(cust.name)}</span>
                          <div>
                            <strong style={{ display: 'block', fontSize: 13.5 }}>{cust.name}</strong>
                            <span style={{ fontSize: 11.5, color: '#64748b' }}>{cust.email}</span>
                          </div>
                        </div>
                      </td>
                      <td style={{ fontSize: 13 }}>{cust.phone || '—'}</td>
                      <td>{cust.ordersCount ?? 0}</td>
                      <td style={{ fontWeight: 750 }}>{formatINR(cust.totalSpend || 0)}</td>
                      <td>
                        <button
                          type="button"
                          className={`adm-badge ${
                            cust.isActive ? 'adm-badge--success' : 'adm-badge--danger'
                          }`}
                          style={{ cursor: 'pointer' }}
                          title="Click to activate or deactivate account"
                          onClick={() => setToggleTarget(cust)}
                        >
                          {cust.isActive ? 'Active' : 'Inactive'}
                        </button>
                      </td>
                      <td style={{ fontSize: 12.5, color: '#64748b' }}>
                        {formatDateShort(cust.createdAt)}
                      </td>
                      <td style={{ fontSize: 12.5, color: '#64748b' }}>
                        {cust.lastOrderDate ? formatDateShort(cust.lastOrderDate) : 'No orders'}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className="adm-icon-btn"
                          title="View customer details"
                          onClick={() => openCustomerDetail(cust)}
                        >
                          <Eye size={15} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {stats.metricsDefinition && (
              <div style={{ padding: '8px 18px 0', fontSize: 11.5, color: '#64748b' }}>
                {stats.metricsDefinition}
              </div>
            )}

            <div className="adm-pagination">
              <span className="adm-pagination-info">
                Page {pagination.page} of {pagination.totalPages} • {pagination.total} matching customers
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
      </section>

      {/* CUSTOMER DETAIL MODAL */}
      <AnimatePresence>
        {selectedDetail && (
          <motion.div
            className="adm-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedDetail(null)}
          >
            <motion.div
              className="adm-modal adm-modal--lg"
              role="dialog"
              aria-modal="true"
              aria-labelledby="adm-customer-modal-title"
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="adm-modal-head">
                <h3 id="adm-customer-modal-title">Customer Profile</h3>
                <button
                  type="button"
                  className="adm-icon-btn"
                  aria-label="Close customer details"
                  onClick={() => setSelectedDetail(null)}
                >
                  <X size={16} />
                </button>
              </div>

              <div className="adm-modal-body adm-form-stack">
                {detailLoading && (
                  <div style={{ fontSize: 12.5, color: '#2563eb' }}>Loading order history & addresses...</div>
                )}

                <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                  <div className="adm-avatar" style={{ width: 54, height: 54, fontSize: 18 }}>
                    {getInitials(selectedDetail.customer.name)}
                  </div>
                  <div style={{ flex: 1 }}>
                    <h4 style={{ fontSize: 17, fontWeight: 800, color: '#172554', margin: '0 0 4px' }}>
                      {selectedDetail.customer.name}
                    </h4>
                    <span
                      className={`adm-badge ${
                        selectedDetail.customer.isActive ? 'adm-badge--success' : 'adm-badge--danger'
                      }`}
                    >
                      {selectedDetail.customer.isActive ? 'Active Account' : 'Deactivated'}
                    </span>
                  </div>
                </div>

                <div className="adm-card" style={{ padding: 14, background: '#f8fafc' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, marginBottom: 8 }}>
                    <Mail size={14} color="#2563eb" /> {selectedDetail.customer.email}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, marginBottom: 8 }}>
                    <Phone size={14} color="#2563eb" /> {selectedDetail.customer.phone || 'Not provided'}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                    <Calendar size={14} color="#2563eb" /> Joined{' '}
                    {formatDateShort(selectedDetail.customer.createdAt)}
                  </div>
                </div>

                <div className="adm-form-grid-2">
                  <div className="adm-card" style={{ padding: 14 }}>
                    <div style={{ fontSize: 11.5, color: '#64748b' }}>Orders Summary</div>
                    <strong style={{ fontSize: 20, color: '#172554', display: 'block' }}>
                      {selectedDetail.customer.totalOrders ?? selectedDetail.customer.ordersCount ?? 0} total
                    </strong>
                    <span style={{ fontSize: 12, color: '#64748b' }}>
                      {selectedDetail.customer.completedOrders ?? 0} delivered •{' '}
                      {selectedDetail.customer.cancelledOrders ?? 0} cancelled
                    </span>
                  </div>
                  <div className="adm-card" style={{ padding: 14 }}>
                    <div style={{ fontSize: 11.5, color: '#64748b' }}>Qualifying Spend</div>
                    <strong style={{ fontSize: 20, color: '#2563eb', display: 'block' }}>
                      {formatINR(
                        selectedDetail.customer.totalSpending ?? selectedDetail.customer.totalSpend ?? 0
                      )}
                    </strong>
                    <span style={{ fontSize: 12, color: '#64748b' }}>
                      Last order:{' '}
                      {selectedDetail.customer.lastOrderDate
                        ? formatDateShort(selectedDetail.customer.lastOrderDate)
                        : 'Never'}
                    </span>
                  </div>
                </div>

                <div>
                  <h4 style={{ fontSize: 13.5, fontWeight: 750, marginBottom: 8 }}>Saved Addresses</h4>
                  {selectedDetail.addresses.length === 0 ? (
                    <div style={{ fontSize: 12.5, color: '#64748b' }}>
                      No saved shipping addresses for this customer.
                    </div>
                  ) : (
                    <div className="adm-mini-list">
                      {selectedDetail.addresses.map((addr) => (
                        <div key={addr._id} className="adm-mini-row">
                          <div className="adm-mini-info">
                            <strong>
                              <MapPin size={12} style={{ verticalAlign: 'middle' }} /> {addr.fullName} (
                              {addr.addressType || 'Home'})
                            </strong>
                            <span>
                              {[addr.addressLine1, addr.addressLine2, addr.city, addr.state, addr.postalCode]
                                .filter(Boolean)
                                .join(', ')}
                            </span>
                          </div>
                          {addr.isDefault && <span className="adm-badge adm-badge--blue">Default</span>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <h4 style={{ fontSize: 13.5, fontWeight: 750, marginBottom: 8 }}>Recent Orders</h4>
                  {selectedDetail.recentOrders.length === 0 ? (
                    <div style={{ fontSize: 12.5, color: '#64748b' }}>
                      This customer has not placed any orders yet.
                    </div>
                  ) : (
                    <div className="adm-mini-list">
                      {selectedDetail.recentOrders.map((ord) => (
                        <div key={ord._id} className="adm-mini-row">
                          <div className="adm-mini-info">
                            <strong>{ord.orderNumber || `#${String(ord._id).slice(-8)}`}</strong>
                            <span>
                              {formatDateShort(ord.createdAt)} • {ord.orderStatus} • {ord.paymentMethod} (
                              {ord.paymentStatus})
                            </span>
                          </div>
                          <strong>{formatINR(ord.totalAmount)}</strong>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="adm-modal-foot">
                <button
                  type="button"
                  className={`adm-btn ${
                    selectedDetail.customer.isActive ? 'adm-btn--danger' : 'adm-btn--secondary'
                  }`}
                  onClick={() => setToggleTarget(selectedDetail.customer)}
                >
                  {selectedDetail.customer.isActive ? 'Deactivate Account' : 'Activate Account'}
                </button>
                <button
                  type="button"
                  className="adm-btn adm-btn--primary"
                  onClick={() => setSelectedDetail(null)}
                >
                  Done
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmModal
        open={Boolean(toggleTarget)}
        title="Update customer account status"
        tone={toggleTarget?.isActive ? 'danger' : 'primary'}
        loading={statusUpdating}
        message={
          toggleTarget?.isActive
            ? `Deactivate ${toggleTarget?.name || ''}? They will be blocked from logging in or using authenticated customer APIs while retaining their order history.`
            : `Reactivate ${toggleTarget?.name || ''}'s customer account so they can sign in again?`
        }
        confirmLabel={toggleTarget?.isActive ? 'Deactivate' : 'Activate'}
        onConfirm={confirmStatusToggle}
        onCancel={() => setToggleTarget(null)}
      />
    </div>
  )
}

export default AdminCustomersPage
