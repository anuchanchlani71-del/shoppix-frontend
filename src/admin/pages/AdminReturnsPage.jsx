import { useCallback, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  CreditCard,
  Database,
  Eye,
  IndianRupee,
  RefreshCw,
  RotateCcw,
  Search,
  X,
  XCircle,
} from 'lucide-react'
import toast from 'react-hot-toast'
import StatCard from '../components/StatCard'
import ConfirmModal from '../components/ConfirmModal'
import { extractApiError } from '../services/adminApi'
import {
  fetchAdminReturnById,
  fetchAdminReturns,
  inspectAdminReturn,
  recordAdminReturnRefund,
  updateAdminReturnStatus,
} from '../services/adminReturnService'
import { formatDateShort, formatINR } from '../utils/adminFormatters'

const RETURN_STATUSES = [
  'REQUESTED',
  'APPROVED',
  'REJECTED',
  'PICKUP_SCHEDULED',
  'RECEIVED',
  'INSPECTED',
  'REFUND_PENDING',
  'REFUNDED',
  'CLOSED',
]

const RETURN_REASONS = [
  'DAMAGED_PRODUCT',
  'WRONG_ITEM',
  'DEFECTIVE',
  'NOT_AS_DESCRIBED',
  'SIZE_FIT_ISSUE',
  'MISSING_PARTS',
  'QUALITY_ISSUE',
  'OTHER',
]

const INSPECTION_CONDITIONS = [
  'SEALED_NEW',
  'GOOD_RESELLABLE',
  'OPENED_USED',
  'DAMAGED',
  'DEFECTIVE',
  'WRONG_ITEM_RETURNED',
]

const NEXT_STATUS_STEPS = {
  REQUESTED: ['APPROVED'],
  APPROVED: ['PICKUP_SCHEDULED', 'RECEIVED', 'CLOSED'],
  PICKUP_SCHEDULED: ['RECEIVED'],
  RECEIVED: [],
  INSPECTED: ['REFUND_PENDING', 'CLOSED'],
  REFUND_PENDING: ['CLOSED'],
  REFUNDED: ['CLOSED'],
  REJECTED: ['CLOSED'],
  CLOSED: [],
}

const PAGE_SIZE = 10

const statusBadgeClass = (status) => {
  if (['APPROVED', 'INSPECTED', 'REFUNDED', 'CLOSED'].includes(status)) return 'adm-badge--success'
  if (status === 'REJECTED') return 'adm-badge--danger'
  if (['REQUESTED', 'REFUND_PENDING'].includes(status)) return 'adm-badge--warning'
  return 'adm-badge--blue'
}

const refundBadgeClass = (status) => {
  if (status === 'PROCESSED') return 'adm-badge--success'
  if (status === 'PENDING') return 'adm-badge--warning'
  return 'adm-badge--neutral'
}

function AdminReturnsPage() {
  const [returnsList, setReturnsList] = useState([])
  const [summary, setSummary] = useState({
    totalReturns: 0,
    requestedCount: 0,
    inProgressCount: 0,
    refundedCount: 0,
    rejectedCount: 0,
    totalRefundedAmount: 0,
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
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [reasonFilter, setReasonFilter] = useState('ALL')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [sortBy, setSortBy] = useState('newest')
  const [page, setPage] = useState(1)

  const [selectedReturn, setSelectedReturn] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [busyAction, setBusyAction] = useState(false)

  const [inspectionForm, setInspectionForm] = useState({
    condition: 'GOOD_RESELLABLE',
    restockEligible: true,
    notes: '',
  })

  const [refundForm, setRefundForm] = useState({
    amount: '',
    method: 'ONLINE_MANUAL',
    reference: '',
    note: '',
  })

  const [rejectTarget, setRejectTarget] = useState(null)
  const [rejectReason, setRejectReason] = useState('')
  const [rejectError, setRejectError] = useState('')

  const [confirmPrompt, setConfirmPrompt] = useState(null)

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim())
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [searchInput])

  const loadReturns = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await fetchAdminReturns({
        page,
        limit: PAGE_SIZE,
        search,
        status: statusFilter,
        reason: reasonFilter,
        startDate,
        endDate,
        sort: sortBy,
      })
      setReturnsList(Array.isArray(data.returns) ? data.returns : [])
      if (data.summary) setSummary(data.summary)
      if (data.pagination) setPagination(data.pagination)
    } catch (err) {
      setError(extractApiError(err, 'Unable to load returns from MongoDB.'))
    } finally {
      setLoading(false)
    }
  }, [page, search, statusFilter, reasonFilter, startDate, endDate, sortBy])

  useEffect(() => {
    let active = true
    fetchAdminReturns({
      page,
      limit: PAGE_SIZE,
      search,
      status: statusFilter,
      reason: reasonFilter,
      startDate,
      endDate,
      sort: sortBy,
    })
      .then((data) => {
        if (!active) return
        setReturnsList(Array.isArray(data.returns) ? data.returns : [])
        if (data.summary) setSummary(data.summary)
        if (data.pagination) setPagination(data.pagination)
        setError('')
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Unable to load returns from MongoDB.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [page, search, statusFilter, reasonFilter, startDate, endDate, sortBy])

  const syncDraftForms = (ret) => {
    const isCod = ret?.order?.paymentMethod === 'COD'
    setInspectionForm({
      condition:
        ret?.inspection?.condition && ret.inspection.condition !== 'UNINSPECTED'
          ? ret.inspection.condition
          : 'GOOD_RESELLABLE',
      restockEligible: Boolean(ret?.inspection?.restockEligible),
      notes: ret?.inspection?.notes || '',
    })
    setRefundForm({
      amount: String(ret?.eligibleRefundAmount ?? ''),
      method:
        ret?.refund?.method && ret.refund.method !== 'NONE'
          ? ret.refund.method
          : isCod
          ? 'COD_BANK_TRANSFER'
          : 'ONLINE_MANUAL',
      reference: ret?.refund?.reference || '',
      note: ret?.refund?.note || '',
    })
  }

  const openDetailModal = async (ret) => {
    setSelectedReturn(ret)
    syncDraftForms(ret)
    setDetailLoading(true)
    try {
      const data = await fetchAdminReturnById(ret._id)
      if (data.returnRequest) {
        setSelectedReturn(data.returnRequest)
        syncDraftForms(data.returnRequest)
      }
    } catch (err) {
      toast.error(extractApiError(err, 'Unable to load complete return details'))
    } finally {
      setDetailLoading(false)
    }
  }

  const applyReturnUpdate = (updated) => {
    if (!updated) return
    setReturnsList((prev) => prev.map((r) => (r._id === updated._id ? updated : r)))
    if (selectedReturn?._id === updated._id) {
      setSelectedReturn(updated)
      syncDraftForms(updated)
    }
  }

  const performStatusTransition = async (ret, nextStatus) => {
    setBusyAction(true)
    try {
      const data = await updateAdminReturnStatus(ret._id, { returnStatus: nextStatus })
      applyReturnUpdate(data.returnRequest)
      toast.success(data.message || `Return moved to ${nextStatus}`)
      loadReturns()
    } catch (err) {
      toast.error(extractApiError(err, 'Could not update return status'))
    } finally {
      setBusyAction(false)
      setConfirmPrompt(null)
    }
  }

  const handleRejectSubmit = async (e) => {
    e.preventDefault()
    if (!rejectTarget) return
    const trimmed = rejectReason.trim()
    if (trimmed.length < 3) {
      setRejectError('Please enter a rejection reason (at least 3 characters).')
      return
    }
    setRejectError('')
    setBusyAction(true)
    try {
      const data = await updateAdminReturnStatus(rejectTarget._id, {
        returnStatus: 'REJECTED',
        rejectionReason: trimmed,
      })
      applyReturnUpdate(data.returnRequest)
      toast.success(data.message || 'Return request rejected')
      setRejectTarget(null)
      setRejectReason('')
      loadReturns()
    } catch (err) {
      setRejectError(extractApiError(err, 'Failed to reject return'))
    } finally {
      setBusyAction(false)
    }
  }

  const submitInspection = async () => {
    if (!selectedReturn) return
    setBusyAction(true)
    try {
      const data = await inspectAdminReturn(selectedReturn._id, inspectionForm)
      applyReturnUpdate(data.returnRequest)
      toast.success(data.message || 'Inspection recorded')
      loadReturns()
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to save inspection'))
    } finally {
      setBusyAction(false)
      setConfirmPrompt(null)
    }
  }

  const submitRefund = async () => {
    if (!selectedReturn) return
    setBusyAction(true)
    try {
      const data = await recordAdminReturnRefund(selectedReturn._id, {
        amount: refundForm.amount ? Number(refundForm.amount) : undefined,
        method: refundForm.method,
        reference: refundForm.reference.trim(),
        note: refundForm.note.trim(),
      })
      applyReturnUpdate(data.returnRequest)
      toast.success(data.message || 'Manual refund record saved')
      loadReturns()
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to record refund'))
    } finally {
      setBusyAction(false)
      setConfirmPrompt(null)
    }
  }

  const handleInspectionFormSubmit = (e) => {
    e.preventDefault()
    if (!selectedReturn) return
    if (inspectionForm.restockEligible && !selectedReturn.inspection?.restocked) {
      setConfirmPrompt({
        title: 'Confirm Inspection & Restock Inventory',
        tone: 'primary',
        message: `Saving this inspection with restock eligibility enabled will increment product inventory for ${selectedReturn.returnNumber}. This restock cannot be undone automatically.`,
        confirmLabel: 'Inspect & Restock',
        onConfirm: submitInspection,
      })
    } else {
      submitInspection()
    }
  }

  const handleRefundFormSubmit = (e) => {
    e.preventDefault()
    if (!selectedReturn) return
    if (!refundForm.reference.trim() || refundForm.reference.trim().length < 3) {
      toast.error('Manual refund reference ID (3+ characters) is required.')
      return
    }
    setConfirmPrompt({
      title: 'Confirm Manual Refund Record',
      tone: 'danger',
      message: `Record a manual ${refundForm.method} refund of ${formatINR(
        Number(refundForm.amount || selectedReturn.eligibleRefundAmount)
      )} for ${selectedReturn.returnNumber} (Ref: ${refundForm.reference.trim()})? No automatic payment gateway transfer is executed.`,
      confirmLabel: 'Record Refund',
      onConfirm: submitRefund,
    })
  }

  const clearFilters = () => {
    setSearchInput('')
    setSearch('')
    setStatusFilter('ALL')
    setReasonFilter('ALL')
    setStartDate('')
    setEndDate('')
    setSortBy('newest')
    setPage(1)
  }

  const hasActiveFilters =
    Boolean(search) ||
    statusFilter !== 'ALL' ||
    reasonFilter !== 'ALL' ||
    Boolean(startDate) ||
    Boolean(endDate) ||
    sortBy !== 'newest'

  return (
    <div>
      <header className="adm-page-head">
        <div>
          <span className="adm-eyebrow">
            <RotateCcw size={13} /> POST-DELIVERY OPERATIONS
          </span>
          <h1 className="adm-page-title">Returns & Refunds</h1>
          <p className="adm-page-subtitle">
            Review return authorizations, verify received item inspections, restock inventory, and record verified refunds.
          </p>
        </div>
        <div className="adm-head-actions">
          <span className="adm-badge adm-badge--success">
            <Database size={12} /> Live MongoDB Data
          </span>
          <button
            type="button"
            className="adm-btn adm-btn--secondary adm-btn--sm"
            onClick={loadReturns}
            disabled={loading}
          >
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </header>

      <section className="adm-kpi-grid adm-kpi-grid--4">
        <StatCard
          label="Total Return Requests"
          value={summary.totalReturns}
          icon={RotateCcw}
          subtitle={`${summary.rejectedCount} rejected`}
        />
        <StatCard
          label="Pending Review"
          value={summary.requestedCount}
          icon={Clock}
          tone="warning"
          subtitle="Awaiting approval"
        />
        <StatCard
          label="Active / Inspected"
          value={summary.inProgressCount}
          icon={CheckCircle2}
          tone="blue"
          subtitle="Pickup through refund pending"
        />
        <StatCard
          label="Refunds Recorded"
          value={summary.totalRefundedAmount}
          formatter={(v) => formatINR(v)}
          icon={IndianRupee}
          tone="success"
          subtitle={`${summary.refundedCount} settled records`}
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
                placeholder="Search return #, order #, customer, product..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                aria-label="Search returns"
              />
            </div>

            <select
              className="adm-select"
              style={{ width: 'auto', minWidth: 165 }}
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value)
                setPage(1)
              }}
              aria-label="Filter by return status"
            >
              <option value="ALL">All Statuses</option>
              {RETURN_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <select
              className="adm-select"
              style={{ width: 'auto', minWidth: 165 }}
              value={reasonFilter}
              onChange={(e) => {
                setReasonFilter(e.target.value)
                setPage(1)
              }}
              aria-label="Filter by return reason"
            >
              <option value="ALL">All Reasons</option>
              {RETURN_REASONS.map((rs) => (
                <option key={rs} value={rs}>
                  {rs.replace(/_/g, ' ')}
                </option>
              ))}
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
              aria-label="From date"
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
              aria-label="To date"
            />

            <select
              className="adm-select"
              style={{ width: 'auto', minWidth: 145 }}
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value)
                setPage(1)
              }}
              aria-label="Sort returns"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="amount_desc">Highest Eligible Refund</option>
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
            <h3>Failed to load return requests</h3>
            <p>{error}</p>
            <button type="button" className="adm-btn adm-btn--primary" onClick={loadReturns}>
              Try Again
            </button>
          </div>
        ) : returnsList.length === 0 ? (
          <div className="adm-empty-state">
            <span className="adm-empty-icon">
              <RotateCcw size={24} />
            </span>
            <h3>{hasActiveFilters ? 'No return requests match your filters' : 'No return requests yet'}</h3>
            <p>
              {hasActiveFilters
                ? 'Reset search or status/reason filters to browse return authorizations.'
                : 'Customer return requests for delivered orders will appear here.'}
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
                    <th>Return # / Order #</th>
                    <th>Customer</th>
                    <th>Items & Reason</th>
                    <th>Eligible Refund</th>
                    <th>Return Status</th>
                    <th>Refund Status</th>
                    <th>Requested</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {returnsList.map((item) => {
                    const firstItem = item.items?.[0]
                    const totalQty = (item.items || []).reduce((s, i) => s + Number(i.quantity || 0), 0)
                    return (
                      <tr key={item._id}>
                        <td>
                          <strong style={{ display: 'block', fontSize: 13.5 }}>
                            {item.returnNumber || String(item._id).slice(-8)}
                          </strong>
                          <span style={{ fontSize: 11.5, color: '#64748b' }}>
                            Order: {item.orderNumber || item.order?.orderNumber || '—'}
                          </span>
                        </td>
                        <td>
                          <strong style={{ display: 'block', fontSize: 13.5 }}>
                            {item.customerSnapshot?.name || item.customer?.name || 'Customer'}
                          </strong>
                          <span style={{ fontSize: 11.5, color: '#64748b' }}>
                            {item.customerSnapshot?.email || item.customer?.email || '—'}
                          </span>
                        </td>
                        <td>
                          <strong style={{ display: 'block', fontSize: 13 }}>
                            {firstItem?.name || 'Product'}
                            {item.items?.length > 1 ? ` +${item.items.length - 1} more` : ''} ({totalQty})
                          </strong>
                          <span style={{ fontSize: 11.5, color: '#64748b' }}>
                            {item.reason?.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td style={{ fontWeight: 750 }}>
                          {formatINR(item.eligibleRefundAmount)}
                          {item.refund?.status === 'PROCESSED' && (
                            <span style={{ display: 'block', fontSize: 11, color: '#059669' }}>
                              Paid: {formatINR(item.refund.amount)}
                            </span>
                          )}
                        </td>
                        <td>
                          <span className={`adm-badge ${statusBadgeClass(item.returnStatus)}`}>
                            {item.returnStatus}
                          </span>
                        </td>
                        <td>
                          <span className={`adm-badge ${refundBadgeClass(item.refund?.status || 'NONE')}`}>
                            {item.refund?.status || 'NONE'}
                          </span>
                        </td>
                        <td style={{ fontSize: 12.5, color: '#64748b' }}>
                          {formatDateShort(item.createdAt)}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <div className="adm-row-actions">
                            <button
                              type="button"
                              className="adm-icon-btn"
                              title="Inspect & manage return"
                              onClick={() => openDetailModal(item)}
                            >
                              <Eye size={15} />
                            </button>
                            {item.returnStatus === 'REQUESTED' && (
                              <>
                                <button
                                  type="button"
                                  className="adm-icon-btn"
                                  title="Approve return"
                                  onClick={() =>
                                    setConfirmPrompt({
                                      title: 'Approve Return Request',
                                      tone: 'primary',
                                      message: `Approve return ${item.returnNumber} for ${formatINR(
                                        item.eligibleRefundAmount
                                      )} eligible refund?`,
                                      confirmLabel: 'Approve Return',
                                      onConfirm: () => performStatusTransition(item, 'APPROVED'),
                                    })
                                  }
                                >
                                  <Check size={15} />
                                </button>
                                <button
                                  type="button"
                                  className="adm-icon-btn adm-icon-btn--danger"
                                  title="Reject return"
                                  onClick={() => {
                                    setRejectTarget(item)
                                    setRejectReason('')
                                    setRejectError('')
                                  }}
                                >
                                  <XCircle size={15} />
                                </button>
                              </>
                            )}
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
                Page {pagination.page} of {pagination.totalPages} • {pagination.total} matching returns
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

      {/* RETURN DETAIL, INSPECTION & REFUND MODAL */}
      <AnimatePresence>
        {selectedReturn && (
          <motion.div
            className="adm-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedReturn(null)}
          >
            <motion.div
              className="adm-modal adm-modal--lg"
              role="dialog"
              aria-modal="true"
              aria-labelledby="adm-return-detail-title"
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="adm-modal-head">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <h3 id="adm-return-detail-title">Return {selectedReturn.returnNumber}</h3>
                  <span className={`adm-badge ${statusBadgeClass(selectedReturn.returnStatus)}`}>
                    {selectedReturn.returnStatus}
                  </span>
                  <span className={`adm-badge ${refundBadgeClass(selectedReturn.refund?.status || 'NONE')}`}>
                    Refund: {selectedReturn.refund?.status || 'NONE'}
                  </span>
                </div>
                <button
                  type="button"
                  className="adm-icon-btn"
                  aria-label="Close return modal"
                  onClick={() => setSelectedReturn(null)}
                >
                  <X size={16} />
                </button>
              </div>

              <div className="adm-modal-body adm-form-stack">
                {detailLoading && (
                  <div style={{ fontSize: 12.5, color: '#2563eb' }}>Refreshing latest return record...</div>
                )}

                <div className="adm-form-grid-2">
                  <div className="adm-card" style={{ padding: 14 }}>
                    <div style={{ fontSize: 11, fontWeight: 800, color: '#64748b', marginBottom: 6 }}>
                      CUSTOMER & ORDER
                    </div>
                    <strong style={{ display: 'block', fontSize: 14 }}>
                      {selectedReturn.customerSnapshot?.name || selectedReturn.customer?.name}
                    </strong>
                    <span style={{ display: 'block', fontSize: 12.5, color: '#64748b' }}>
                      {selectedReturn.customerSnapshot?.email || selectedReturn.customer?.email}
                    </span>
                    <span style={{ display: 'block', fontSize: 12.5, color: '#172554', marginTop: 6 }}>
                      Order: <strong>{selectedReturn.orderNumber}</strong> •{' '}
                      {selectedReturn.order?.paymentMethod || '—'} ({selectedReturn.order?.paymentStatus || '—'})
                    </span>
                  </div>

                  <div className="adm-card" style={{ padding: 14 }}>
                    <div style={{ fontSize: 11, fontWeight: 800, color: '#64748b', marginBottom: 6 }}>
                      REASON & REFUND CAP
                    </div>
                    <strong style={{ display: 'block', fontSize: 13.5, color: '#172554' }}>
                      {selectedReturn.reason?.replace(/_/g, ' ')}
                    </strong>
                    <span style={{ display: 'block', fontSize: 12.5, color: '#475569', marginTop: 4 }}>
                      {selectedReturn.description || 'No additional description provided.'}
                    </span>
                    <strong style={{ display: 'block', fontSize: 14, color: '#2563eb', marginTop: 6 }}>
                      Max Eligible Refund: {formatINR(selectedReturn.eligibleRefundAmount)}
                    </strong>
                  </div>
                </div>

                <div>
                  <h4 style={{ fontSize: 13.5, fontWeight: 750, marginBottom: 8 }}>Returned Items</h4>
                  <div className="adm-mini-list">
                    {(selectedReturn.items || []).map((it, idx) => (
                      <div key={idx} className="adm-mini-row">
                        <div className="adm-mini-info">
                          <strong>{it.name}</strong>
                          <span>
                            Qty: {it.quantity} × {formatINR(it.unitPrice)}
                          </span>
                        </div>
                        <strong>{formatINR(it.itemSubtotal)}</strong>
                      </div>
                    ))}
                  </div>
                </div>

                {selectedReturn.rejectionReason && (
                  <div className="adm-card" style={{ padding: 12, borderColor: '#fecaca', background: '#fef2f2' }}>
                    <div style={{ fontSize: 11, fontWeight: 800, color: '#b91c1c' }}>REJECTION REASON</div>
                    <p style={{ margin: '4px 0 0', fontSize: 13, color: '#7f1d1d' }}>
                      {selectedReturn.rejectionReason}
                    </p>
                  </div>
                )}

                {/* Workflow progression actions */}
                {(NEXT_STATUS_STEPS[selectedReturn.returnStatus]?.length > 0 ||
                  selectedReturn.returnStatus === 'REQUESTED') && (
                  <div className="adm-card" style={{ padding: 14, background: '#f8fafc' }}>
                    <div style={{ fontSize: 12, fontWeight: 800, color: '#172554', marginBottom: 8 }}>
                      WORKFLOW TRANSITIONS
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {(NEXT_STATUS_STEPS[selectedReturn.returnStatus] || []).map((nextSt) => (
                        <button
                          key={nextSt}
                          type="button"
                          className="adm-btn adm-btn--secondary adm-btn--sm"
                          disabled={busyAction}
                          onClick={() =>
                            setConfirmPrompt({
                              title: `Move Return to ${nextSt}`,
                              tone: 'primary',
                              message: `Transition ${selectedReturn.returnNumber} from ${selectedReturn.returnStatus} to ${nextSt}?`,
                              confirmLabel: `Mark ${nextSt}`,
                              onConfirm: () => performStatusTransition(selectedReturn, nextSt),
                            })
                          }
                        >
                          Mark {nextSt.replace(/_/g, ' ')}
                        </button>
                      ))}
                      {selectedReturn.returnStatus === 'REQUESTED' && (
                        <button
                          type="button"
                          className="adm-btn adm-btn--danger adm-btn--sm"
                          disabled={busyAction}
                          onClick={() => {
                            setRejectTarget(selectedReturn)
                            setRejectReason('')
                            setRejectError('')
                          }}
                        >
                          Reject Request
                        </button>
                      )}
                    </div>
                  </div>
                )}

                <div className="adm-form-grid-2">
                  {/* Inspection Form */}
                  <form className="adm-card" style={{ padding: 14 }} onSubmit={handleInspectionFormSubmit}>
                    <div
                      style={{
                        fontSize: 12,
                        fontWeight: 800,
                        color: '#172554',
                        marginBottom: 10,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <ClipboardCheck size={14} /> Received Item Inspection
                    </div>
                    <div className="adm-form-stack">
                      <label className="adm-field">
                        <span>Item Condition</span>
                        <select
                          className="adm-select"
                          value={inspectionForm.condition}
                          onChange={(e) =>
                            setInspectionForm((prev) => ({ ...prev, condition: e.target.value }))
                          }
                          disabled={!['RECEIVED', 'INSPECTED'].includes(selectedReturn.returnStatus)}
                        >
                          {INSPECTION_CONDITIONS.map((c) => (
                            <option key={c} value={c}>
                              {c.replace(/_/g, ' ')}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5 }}>
                        <input
                          type="checkbox"
                          checked={inspectionForm.restockEligible}
                          disabled={
                            !['RECEIVED', 'INSPECTED'].includes(selectedReturn.returnStatus) ||
                            Boolean(selectedReturn.inspection?.restocked)
                          }
                          onChange={(e) =>
                            setInspectionForm((prev) => ({
                              ...prev,
                              restockEligible: e.target.checked,
                            }))
                          }
                        />
                        {selectedReturn.inspection?.restocked
                          ? 'Items already restored to stock'
                          : 'Eligible to restock into product inventory'}
                      </label>

                      <label className="adm-field">
                        <span>Inspection Notes</span>
                        <textarea
                          className="adm-textarea"
                          rows={2}
                          placeholder="Physical condition & packaging notes..."
                          value={inspectionForm.notes}
                          disabled={!['RECEIVED', 'INSPECTED'].includes(selectedReturn.returnStatus)}
                          onChange={(e) =>
                            setInspectionForm((prev) => ({ ...prev, notes: e.target.value }))
                          }
                        />
                      </label>

                      <button
                        type="submit"
                        className="adm-btn adm-btn--secondary adm-btn--sm"
                        disabled={
                          busyAction || !['RECEIVED', 'INSPECTED'].includes(selectedReturn.returnStatus)
                        }
                      >
                        Save Inspection
                      </button>
                      {!['RECEIVED', 'INSPECTED'].includes(selectedReturn.returnStatus) && (
                        <span style={{ fontSize: 11, color: '#64748b' }}>
                          Inspection unlocks once status reaches RECEIVED.
                        </span>
                      )}
                    </div>
                  </form>

                  {/* Manual Refund Record Form */}
                  <form className="adm-card" style={{ padding: 14 }} onSubmit={handleRefundFormSubmit}>
                    <div
                      style={{
                        fontSize: 12,
                        fontWeight: 800,
                        color: '#172554',
                        marginBottom: 10,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <CreditCard size={14} /> Manual Refund Record
                    </div>
                    <div className="adm-form-stack">
                      <label className="adm-field">
                        <span>Refund Amount (INR)</span>
                        <input
                          type="number"
                          step="0.01"
                          min="1"
                          max={selectedReturn.eligibleRefundAmount}
                          className="adm-input"
                          value={refundForm.amount}
                          disabled={
                            selectedReturn.refund?.status === 'PROCESSED' ||
                            !['INSPECTED', 'REFUND_PENDING'].includes(selectedReturn.returnStatus)
                          }
                          onChange={(e) =>
                            setRefundForm((prev) => ({ ...prev, amount: e.target.value }))
                          }
                        />
                      </label>

                      <label className="adm-field">
                        <span>Refund Method</span>
                        <select
                          className="adm-select"
                          value={refundForm.method}
                          disabled={
                            selectedReturn.refund?.status === 'PROCESSED' ||
                            !['INSPECTED', 'REFUND_PENDING'].includes(selectedReturn.returnStatus)
                          }
                          onChange={(e) =>
                            setRefundForm((prev) => ({ ...prev, method: e.target.value }))
                          }
                        >
                          {selectedReturn.order?.paymentMethod === 'COD' ? (
                            <>
                              <option value="COD_BANK_TRANSFER">COD Bank Transfer</option>
                              <option value="COD_UPI">COD UPI Transfer</option>
                              <option value="STORE_CREDIT">Store Credit</option>
                            </>
                          ) : (
                            <>
                              <option value="ONLINE_MANUAL">Online Manual Settlement</option>
                              <option value="STORE_CREDIT">Store Credit</option>
                            </>
                          )}
                        </select>
                      </label>

                      <label className="adm-field">
                        <span>Settlement Reference *</span>
                        <input
                          type="text"
                          className="adm-input"
                          placeholder="e.g. UTR-8829104 or REF-MANUAL-01"
                          value={refundForm.reference}
                          disabled={
                            selectedReturn.refund?.status === 'PROCESSED' ||
                            !['INSPECTED', 'REFUND_PENDING'].includes(selectedReturn.returnStatus)
                          }
                          onChange={(e) =>
                            setRefundForm((prev) => ({ ...prev, reference: e.target.value }))
                          }
                        />
                      </label>

                      <label className="adm-field">
                        <span>Refund Note</span>
                        <input
                          type="text"
                          className="adm-input"
                          placeholder="Optional audit note"
                          value={refundForm.note}
                          disabled={
                            selectedReturn.refund?.status === 'PROCESSED' ||
                            !['INSPECTED', 'REFUND_PENDING'].includes(selectedReturn.returnStatus)
                          }
                          onChange={(e) =>
                            setRefundForm((prev) => ({ ...prev, note: e.target.value }))
                          }
                        />
                      </label>

                      <button
                        type="submit"
                        className="adm-btn adm-btn--primary adm-btn--sm"
                        disabled={
                          busyAction ||
                          selectedReturn.refund?.status === 'PROCESSED' ||
                          !['INSPECTED', 'REFUND_PENDING'].includes(selectedReturn.returnStatus)
                        }
                      >
                        {selectedReturn.refund?.status === 'PROCESSED'
                          ? 'Refund Recorded'
                          : 'Record Manual Refund'}
                      </button>
                      <span style={{ fontSize: 11, color: '#64748b' }}>
                        Records manual payout proof only (no external gateway API).
                      </span>
                    </div>
                  </form>
                </div>
              </div>

              <div className="adm-modal-foot">
                <button
                  type="button"
                  className="adm-btn adm-btn--primary"
                  onClick={() => setSelectedReturn(null)}
                >
                  Done
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* REJECTION REASON MODAL */}
      <AnimatePresence>
        {rejectTarget && (
          <motion.div
            className="adm-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setRejectTarget(null)}
          >
            <motion.div
              className="adm-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="adm-reject-return-title"
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="adm-modal-head">
                <h3 id="adm-reject-return-title">Reject Return {rejectTarget.returnNumber}</h3>
                <button
                  type="button"
                  className="adm-icon-btn"
                  aria-label="Close rejection modal"
                  onClick={() => setRejectTarget(null)}
                >
                  <X size={16} />
                </button>
              </div>
              <form onSubmit={handleRejectSubmit}>
                <div className="adm-modal-body adm-form-stack">
                  <label className="adm-field">
                    <span>Rejection Reason *</span>
                    <textarea
                      className="adm-textarea"
                      rows={3}
                      placeholder="Explain why this return request is rejected..."
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      required
                    />
                  </label>
                  {rejectError && <div className="adm-login-error">{rejectError}</div>}
                </div>
                <div className="adm-modal-foot">
                  <button
                    type="button"
                    className="adm-btn adm-btn--secondary"
                    onClick={() => setRejectTarget(null)}
                    disabled={busyAction}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="adm-btn adm-btn--danger" disabled={busyAction}>
                    {busyAction ? 'Rejecting...' : 'Confirm Reject'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmModal
        open={Boolean(confirmPrompt)}
        title={confirmPrompt?.title || 'Confirm action'}
        tone={confirmPrompt?.tone || 'primary'}
        loading={busyAction}
        message={confirmPrompt?.message || ''}
        confirmLabel={confirmPrompt?.confirmLabel || 'Confirm'}
        onConfirm={() => confirmPrompt?.onConfirm?.()}
        onCancel={() => setConfirmPrompt(null)}
      />
    </div>
  )
}

export default AdminReturnsPage
