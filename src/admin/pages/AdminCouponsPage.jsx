import { useCallback, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertTriangle,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Database,
  Edit3,
  Percent,
  Plus,
  RefreshCw,
  Search,
  Ticket,
  Trash2,
  X,
} from 'lucide-react'
import toast from 'react-hot-toast'
import StatCard from '../components/StatCard'
import ConfirmModal from '../components/ConfirmModal'
import { extractApiError } from '../services/adminApi'
import {
  createAdminCoupon,
  deleteAdminCoupon,
  fetchAdminCoupons,
  toggleAdminCouponStatus,
  updateAdminCoupon,
} from '../services/adminCouponService'
import { formatDateShort, formatINR } from '../utils/adminFormatters'

const PAGE_SIZE = 10

const toDateInputValue = (value) => {
  if (!value) return ''
  const dt = new Date(value)
  if (Number.isNaN(dt.getTime())) return ''
  return dt.toISOString().slice(0, 10)
}

const makeEmptyCouponForm = () => {
  const today = new Date()
  const nextMonth = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000)
  return {
    code: '',
    description: '',
    discountType: 'PERCENTAGE',
    discountValue: '10',
    minimumOrderAmount: '499',
    maximumDiscount: '500',
    startDate: today.toISOString().slice(0, 10),
    expiryDate: nextMonth.toISOString().slice(0, 10),
    usageLimit: '100',
    usagePerCustomer: '1',
    firstOrderOnly: false,
    isActive: true,
  }
}

const computeCouponDisplayState = (coupon) => {
  const now = new Date()
  if (!coupon.isActive) return { label: 'Inactive', cls: 'adm-badge--neutral' }
  if (new Date(coupon.expiryDate) < now) return { label: 'Expired', cls: 'adm-badge--danger' }
  if (new Date(coupon.startDate) > now) return { label: 'Upcoming', cls: 'adm-badge--warning' }
  return { label: 'Active', cls: 'adm-badge--success' }
}

function AdminCouponsPage() {
  const [coupons, setCoupons] = useState([])
  const [summary, setSummary] = useState({
    totalCoupons: 0,
    activeCoupons: 0,
    expiredCoupons: 0,
    totalRedemptions: 0,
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
  const [typeFilter, setTypeFilter] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [sortBy, setSortBy] = useState('newest')
  const [page, setPage] = useState(1)

  const [modalOpen, setModalOpen] = useState(false)
  const [editingCoupon, setEditingCoupon] = useState(null)
  const [form, setForm] = useState(makeEmptyCouponForm)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim())
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [searchInput])

  const loadCoupons = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await fetchAdminCoupons({
        page,
        limit: PAGE_SIZE,
        search,
        status: statusFilter,
        discountType: typeFilter,
        sort: sortBy,
      })
      setCoupons(Array.isArray(data.coupons) ? data.coupons : [])
      if (data.summary) setSummary(data.summary)
      if (data.pagination) setPagination(data.pagination)
    } catch (err) {
      setError(extractApiError(err, 'Unable to load coupons from MongoDB.'))
    } finally {
      setLoading(false)
    }
  }, [page, search, statusFilter, typeFilter, sortBy])

  useEffect(() => {
    let active = true
    fetchAdminCoupons({
      page,
      limit: PAGE_SIZE,
      search,
      status: statusFilter,
      discountType: typeFilter,
      sort: sortBy,
    })
      .then((data) => {
        if (!active) return
        setCoupons(Array.isArray(data.coupons) ? data.coupons : [])
        if (data.summary) setSummary(data.summary)
        if (data.pagination) setPagination(data.pagination)
        setError('')
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Unable to load coupons from MongoDB.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [page, search, statusFilter, typeFilter, sortBy])

  const openCreateModal = () => {
    setEditingCoupon(null)
    setForm(makeEmptyCouponForm())
    setFormError('')
    setModalOpen(true)
  }

  const openEditModal = (coupon) => {
    setEditingCoupon(coupon)
    setForm({
      code: coupon.code || '',
      description: coupon.description || '',
      discountType: coupon.discountType || 'PERCENTAGE',
      discountValue: String(coupon.discountValue ?? ''),
      minimumOrderAmount: String(coupon.minimumOrderAmount ?? 0),
      maximumDiscount:
        coupon.maximumDiscount !== null && coupon.maximumDiscount !== undefined
          ? String(coupon.maximumDiscount)
          : '',
      startDate: toDateInputValue(coupon.startDate),
      expiryDate: toDateInputValue(coupon.expiryDate),
      usageLimit:
        coupon.usageLimit !== null && coupon.usageLimit !== undefined
          ? String(coupon.usageLimit)
          : '',
      usagePerCustomer: String(coupon.usagePerCustomer ?? 1),
      firstOrderOnly: Boolean(coupon.firstOrderOnly),
      isActive: Boolean(coupon.isActive),
    })
    setFormError('')
    setModalOpen(true)
  }

  const handleSaveCoupon = async (e) => {
    e.preventDefault()
    const cleanCode = form.code.trim().toUpperCase()
    if (!/^[A-Z0-9_-]{3,40}$/.test(cleanCode)) {
      setFormError('Coupon code must be 3–40 characters (letters, numbers, -, _).')
      return
    }
    const discountValue = Number(form.discountValue)
    if (!Number.isFinite(discountValue) || discountValue <= 0) {
      setFormError('Discount value must be greater than 0.')
      return
    }
    if (form.discountType === 'PERCENTAGE' && (discountValue < 1 || discountValue > 100)) {
      setFormError('Percentage discount must be between 1% and 100%.')
      return
    }
    if (!form.startDate || !form.expiryDate || new Date(form.expiryDate) <= new Date(form.startDate)) {
      setFormError('Expiry date must be later than start date.')
      return
    }

    setFormError('')
    setSaving(true)
    try {
      const payload = {
        code: cleanCode,
        description: form.description.trim(),
        discountType: form.discountType,
        discountValue,
        minimumOrderAmount: form.minimumOrderAmount === '' ? 0 : Number(form.minimumOrderAmount),
        maximumDiscount: form.maximumDiscount === '' ? null : Number(form.maximumDiscount),
        startDate: form.startDate,
        expiryDate: `${form.expiryDate}T23:59:59.999Z`,
        usageLimit: form.usageLimit === '' ? null : Number(form.usageLimit),
        usagePerCustomer: form.usagePerCustomer === '' ? 1 : Number(form.usagePerCustomer),
        firstOrderOnly: Boolean(form.firstOrderOnly),
        isActive: Boolean(form.isActive),
      }

      if (editingCoupon) {
        const data = await updateAdminCoupon(editingCoupon._id, payload)
        toast.success(data.message || `Coupon ${cleanCode} updated`)
      } else {
        const data = await createAdminCoupon(payload)
        toast.success(data.message || `Coupon ${cleanCode} created`)
      }
      setModalOpen(false)
      loadCoupons()
    } catch (err) {
      setFormError(extractApiError(err, 'Failed to save coupon'))
    } finally {
      setSaving(false)
    }
  }

  const handleToggleStatus = async (coupon) => {
    try {
      const data = await toggleAdminCouponStatus(coupon._id, !coupon.isActive)
      toast.success(data.message || 'Coupon status updated')
      loadCoupons()
    } catch (err) {
      toast.error(extractApiError(err, 'Unable to update coupon status'))
    }
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      const data = await deleteAdminCoupon(deleteTarget._id)
      toast.success(data.message || `Coupon ${deleteTarget.code} removed`)
      setDeleteTarget(null)
      loadCoupons()
    } catch (err) {
      toast.error(extractApiError(err, 'Unable to delete coupon'))
    } finally {
      setDeleting(false)
    }
  }

  const clearFilters = () => {
    setSearchInput('')
    setSearch('')
    setTypeFilter('ALL')
    setStatusFilter('ALL')
    setSortBy('newest')
    setPage(1)
  }

  const hasActiveFilters =
    Boolean(search) || typeFilter !== 'ALL' || statusFilter !== 'ALL' || sortBy !== 'newest'

  return (
    <div>
      <header className="adm-page-head">
        <div>
          <span className="adm-eyebrow">
            <Ticket size={13} /> PROMOTIONAL CAMPAIGNS
          </span>
          <h1 className="adm-page-title">Coupons & Promotions</h1>
          <p className="adm-page-subtitle">
            Create server-validated discount codes, enforce usage caps, and monitor checkout redemptions.
          </p>
        </div>
        <div className="adm-head-actions">
          <span className="adm-badge adm-badge--success">
            <Database size={12} /> Live MongoDB Data
          </span>
          <button
            type="button"
            className="adm-btn adm-btn--secondary adm-btn--sm"
            onClick={loadCoupons}
            disabled={loading}
          >
            <RefreshCw size={14} /> Refresh
          </button>
          <button type="button" className="adm-btn adm-btn--primary" onClick={openCreateModal}>
            <Plus size={16} /> Create Coupon
          </button>
        </div>
      </header>

      <section className="adm-kpi-grid adm-kpi-grid--4">
        <StatCard
          label="Total Coupons"
          value={summary.totalCoupons}
          icon={Ticket}
          subtitle="All promotional rules"
        />
        <StatCard
          label="Live Active"
          value={summary.activeCoupons}
          icon={Percent}
          tone="success"
          subtitle="Currently redeemable"
        />
        <StatCard
          label="Expired"
          value={summary.expiredCoupons}
          icon={Calendar}
          tone="warning"
          subtitle="Past expiry window"
        />
        <StatCard
          label="Total Redemptions"
          value={summary.totalRedemptions}
          icon={Ticket}
          subtitle="Verified checkout uses"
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
                placeholder="Search coupon code or description..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                aria-label="Search coupons"
              />
            </div>

            <select
              className="adm-select"
              style={{ width: 'auto', minWidth: 150 }}
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value)
                setPage(1)
              }}
              aria-label="Filter by coupon status"
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active Now</option>
              <option value="INACTIVE">Inactive</option>
              <option value="EXPIRED">Expired</option>
              <option value="UPCOMING">Upcoming</option>
            </select>

            <select
              className="adm-select"
              style={{ width: 'auto', minWidth: 150 }}
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value)
                setPage(1)
              }}
              aria-label="Filter by discount type"
            >
              <option value="ALL">All Types</option>
              <option value="PERCENTAGE">Percentage (%)</option>
              <option value="FIXED">Fixed Amount (₹)</option>
            </select>

            <select
              className="adm-select"
              style={{ width: 'auto', minWidth: 150 }}
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value)
                setPage(1)
              }}
              aria-label="Sort coupons"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="most_used">Most Used</option>
              <option value="expiring_soon">Expiring Soon</option>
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
            <h3>Failed to load coupons</h3>
            <p>{error}</p>
            <button type="button" className="adm-btn adm-btn--primary" onClick={loadCoupons}>
              Try Again
            </button>
          </div>
        ) : coupons.length === 0 ? (
          <div className="adm-empty-state">
            <span className="adm-empty-icon">
              <Ticket size={24} />
            </span>
            <h3>{hasActiveFilters ? 'No coupons match your filters' : 'No coupons created yet'}</h3>
            <p>
              {hasActiveFilters
                ? 'Clear your filters to browse coupons.'
                : 'Create your first promotional code for storefront checkout.'}
            </p>
            {hasActiveFilters ? (
              <button type="button" className="adm-btn adm-btn--secondary" onClick={clearFilters}>
                Reset Filters
              </button>
            ) : (
              <button type="button" className="adm-btn adm-btn--primary" onClick={openCreateModal}>
                <Plus size={16} /> Create Coupon
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Discount</th>
                    <th>Min Order</th>
                    <th>Usage</th>
                    <th>Validity</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {coupons.map((c) => {
                    const state = computeCouponDisplayState(c)
                    return (
                      <tr key={c._id}>
                        <td>
                          <strong style={{ display: 'block', fontSize: 13.5, letterSpacing: '0.03em' }}>
                            {c.code}
                          </strong>
                          <span style={{ fontSize: 11.5, color: '#64748b' }}>
                            {c.description || (c.firstOrderOnly ? 'First order only' : 'Storewide promo')}
                          </span>
                        </td>
                        <td style={{ fontWeight: 750, color: '#2563eb' }}>
                          {c.discountType === 'PERCENTAGE'
                            ? `${c.discountValue}%${
                                c.maximumDiscount ? ` (Max ${formatINR(c.maximumDiscount)})` : ''
                              }`
                            : `${formatINR(c.discountValue)} Flat`}
                        </td>
                        <td>{c.minimumOrderAmount > 0 ? formatINR(c.minimumOrderAmount) : 'None'}</td>
                        <td>
                          {c.totalUsed} / {c.usageLimit ?? '∞'}
                          <span style={{ display: 'block', fontSize: 11, color: '#64748b' }}>
                            {c.usagePerCustomer} per user
                          </span>
                        </td>
                        <td style={{ fontSize: 12, color: '#64748b' }}>
                          {formatDateShort(c.startDate)} – {formatDateShort(c.expiryDate)}
                        </td>
                        <td>
                          <button
                            type="button"
                            className={`adm-badge ${state.cls}`}
                            style={{ cursor: 'pointer' }}
                            title="Toggle active status"
                            onClick={() => handleToggleStatus(c)}
                          >
                            {state.label}
                          </button>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <div className="adm-row-actions">
                            <button
                              type="button"
                              className="adm-icon-btn"
                              title="Edit coupon"
                              onClick={() => openEditModal(c)}
                            >
                              <Edit3 size={15} />
                            </button>
                            <button
                              type="button"
                              className="adm-icon-btn adm-icon-btn--danger"
                              title={c.totalUsed > 0 ? 'Deactivate coupon' : 'Delete coupon'}
                              onClick={() => setDeleteTarget(c)}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            <div className="adm-pagination">
              <span className="adm-pagination-info">
                Page {pagination.page} of {pagination.totalPages} • {pagination.total} matching coupons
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

      {/* CREATE / EDIT COUPON MODAL */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            className="adm-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setModalOpen(false)}
          >
            <motion.div
              className="adm-modal adm-modal--lg"
              role="dialog"
              aria-modal="true"
              aria-labelledby="adm-coupon-modal-title"
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="adm-modal-head">
                <h3 id="adm-coupon-modal-title">
                  {editingCoupon ? `Edit Coupon ${editingCoupon.code}` : 'Create Coupon'}
                </h3>
                <button
                  type="button"
                  className="adm-icon-btn"
                  aria-label="Close coupon modal"
                  onClick={() => setModalOpen(false)}
                >
                  <X size={16} />
                </button>
              </div>

              <form onSubmit={handleSaveCoupon}>
                <div className="adm-modal-body adm-form-stack">
                  <div className="adm-form-grid-2">
                    <label className="adm-field">
                      <span>Coupon Code *</span>
                      <input
                        type="text"
                        className="adm-input"
                        placeholder="e.g. SAVE20"
                        value={form.code}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, code: e.target.value.toUpperCase() }))
                        }
                        required
                      />
                    </label>

                    <label className="adm-field">
                      <span>Description</span>
                      <input
                        type="text"
                        className="adm-input"
                        placeholder="Festival Sale 20% Off"
                        value={form.description}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, description: e.target.value }))
                        }
                      />
                    </label>
                  </div>

                  <div className="adm-form-grid-2">
                    <label className="adm-field">
                      <span>Discount Type *</span>
                      <select
                        className="adm-select"
                        value={form.discountType}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, discountType: e.target.value }))
                        }
                      >
                        <option value="PERCENTAGE">Percentage (%)</option>
                        <option value="FIXED">Fixed Amount (INR)</option>
                      </select>
                    </label>

                    <label className="adm-field">
                      <span>
                        {form.discountType === 'PERCENTAGE'
                          ? 'Discount Percentage (1–100) *'
                          : 'Fixed Discount Amount (INR) *'}
                      </span>
                      <input
                        type="number"
                        step="0.01"
                        min="1"
                        max={form.discountType === 'PERCENTAGE' ? '100' : undefined}
                        className="adm-input"
                        value={form.discountValue}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, discountValue: e.target.value }))
                        }
                        required
                      />
                    </label>
                  </div>

                  <div className="adm-form-grid-2">
                    <label className="adm-field">
                      <span>Minimum Order Amount (INR)</span>
                      <input
                        type="number"
                        min="0"
                        className="adm-input"
                        value={form.minimumOrderAmount}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, minimumOrderAmount: e.target.value }))
                        }
                      />
                    </label>

                    <label className="adm-field">
                      <span>Maximum Discount Cap (Optional)</span>
                      <input
                        type="number"
                        min="0"
                        className="adm-input"
                        placeholder="Leave blank for no cap"
                        value={form.maximumDiscount}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, maximumDiscount: e.target.value }))
                        }
                      />
                    </label>
                  </div>

                  <div className="adm-form-grid-2">
                    <label className="adm-field">
                      <span>Start Date *</span>
                      <input
                        type="date"
                        className="adm-input"
                        value={form.startDate}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, startDate: e.target.value }))
                        }
                        required
                      />
                    </label>

                    <label className="adm-field">
                      <span>Expiry Date *</span>
                      <input
                        type="date"
                        className="adm-input"
                        value={form.expiryDate}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, expiryDate: e.target.value }))
                        }
                        required
                      />
                    </label>
                  </div>

                  <div className="adm-form-grid-2">
                    <label className="adm-field">
                      <span>Global Usage Limit (Blank = Unlimited)</span>
                      <input
                        type="number"
                        min="1"
                        className="adm-input"
                        value={form.usageLimit}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, usageLimit: e.target.value }))
                        }
                      />
                    </label>

                    <label className="adm-field">
                      <span>Max Uses Per Customer *</span>
                      <input
                        type="number"
                        min="1"
                        className="adm-input"
                        value={form.usagePerCustomer}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, usagePerCustomer: e.target.value }))
                        }
                        required
                      />
                    </label>
                  </div>

                  <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                      <input
                        type="checkbox"
                        checked={form.firstOrderOnly}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, firstOrderOnly: e.target.checked }))
                        }
                      />
                      Valid for first customer order only
                    </label>

                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                      <input
                        type="checkbox"
                        checked={form.isActive}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, isActive: e.target.checked }))
                        }
                      />
                      Active immediately
                    </label>
                  </div>

                  {formError && <div className="adm-login-error">{formError}</div>}
                </div>

                <div className="adm-modal-foot">
                  <button
                    type="button"
                    className="adm-btn adm-btn--secondary"
                    onClick={() => setModalOpen(false)}
                    disabled={saving}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="adm-btn adm-btn--primary" disabled={saving}>
                    {saving ? 'Saving...' : editingCoupon ? 'Save Changes' : 'Create Coupon'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={deleteTarget?.totalUsed > 0 ? 'Deactivate Used Coupon' : 'Delete Coupon'}
        tone="danger"
        loading={deleting}
        message={
          deleteTarget?.totalUsed > 0
            ? `Coupon ${deleteTarget?.code} has already been redeemed ${deleteTarget?.totalUsed} time(s). Deleting it will deactivate it instead so past order snapshots remain intact.`
            : `Permanently delete coupon ${deleteTarget?.code || ''}?`
        }
        confirmLabel={deleteTarget?.totalUsed > 0 ? 'Deactivate Coupon' : 'Delete Coupon'}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}

export default AdminCouponsPage
