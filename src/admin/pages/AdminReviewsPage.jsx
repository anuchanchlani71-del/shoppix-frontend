import { useCallback, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Database,
  Eye,
  MessageSquareText,
  RefreshCw,
  Search,
  Star,
  Trash2,
  X,
  XCircle,
} from 'lucide-react'
import toast from 'react-hot-toast'
import StatCard from '../components/StatCard'
import ConfirmModal from '../components/ConfirmModal'
import { extractApiError } from '../services/adminApi'
import {
  deleteAdminReview,
  fetchAdminReviewById,
  fetchAdminReviews,
  moderateAdminReview,
  respondToAdminReview,
} from '../services/adminReviewService'
import { formatDateShort } from '../utils/adminFormatters'

const PAGE_SIZE = 10

const statusBadgeClass = (status) => {
  if (status === 'APPROVED') return 'adm-badge--success'
  if (status === 'REJECTED') return 'adm-badge--danger'
  return 'adm-badge--warning'
}

const renderStars = (count) => '★'.repeat(Math.max(0, Math.min(5, count))) + '☆'.repeat(Math.max(0, 5 - count))

function AdminReviewsPage() {
  const [reviews, setReviews] = useState([])
  const [summary, setSummary] = useState({
    totalReviews: 0,
    pendingReviews: 0,
    approvedReviews: 0,
    rejectedReviews: 0,
    verifiedReviews: 0,
    averageApprovedRating: 0,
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
  const [ratingFilter, setRatingFilter] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [verifiedFilter, setVerifiedFilter] = useState('ALL')
  const [sortBy, setSortBy] = useState('newest')
  const [page, setPage] = useState(1)

  const [selectedReview, setSelectedReview] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [responseText, setResponseText] = useState('')
  const [busyAction, setBusyAction] = useState(false)

  const [rejectTarget, setRejectTarget] = useState(null)
  const [rejectReason, setRejectReason] = useState('')
  const [rejectError, setRejectError] = useState('')

  const [deleteTarget, setDeleteTarget] = useState(null)

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim())
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [searchInput])

  const loadReviews = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await fetchAdminReviews({
        page,
        limit: PAGE_SIZE,
        search,
        rating: ratingFilter,
        status: statusFilter,
        verified: verifiedFilter === 'ALL' ? '' : verifiedFilter,
        sort: sortBy,
      })
      setReviews(Array.isArray(data.reviews) ? data.reviews : [])
      if (data.summary) setSummary(data.summary)
      if (data.pagination) setPagination(data.pagination)
    } catch (err) {
      setError(extractApiError(err, 'Unable to load reviews from MongoDB.'))
    } finally {
      setLoading(false)
    }
  }, [page, search, ratingFilter, statusFilter, verifiedFilter, sortBy])

  useEffect(() => {
    let active = true
    fetchAdminReviews({
      page,
      limit: PAGE_SIZE,
      search,
      rating: ratingFilter,
      status: statusFilter,
      verified: verifiedFilter === 'ALL' ? '' : verifiedFilter,
      sort: sortBy,
    })
      .then((data) => {
        if (!active) return
        setReviews(Array.isArray(data.reviews) ? data.reviews : [])
        if (data.summary) setSummary(data.summary)
        if (data.pagination) setPagination(data.pagination)
        setError('')
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Unable to load reviews from MongoDB.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [page, search, ratingFilter, statusFilter, verifiedFilter, sortBy])

  const openDetailModal = async (rev) => {
    setSelectedReview(rev)
    setResponseText(rev.adminResponse?.text || '')
    setDetailLoading(true)
    try {
      const data = await fetchAdminReviewById(rev._id)
      if (data.review) {
        setSelectedReview(data.review)
        setResponseText(data.review.adminResponse?.text || '')
      }
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to load full review details'))
    } finally {
      setDetailLoading(false)
    }
  }

  const applyUpdatedReview = (updated) => {
    if (!updated) return
    setReviews((prev) => prev.map((r) => (r._id === updated._id ? updated : r)))
    if (selectedReview?._id === updated._id) {
      setSelectedReview(updated)
      setResponseText(updated.adminResponse?.text || '')
    }
  }

  const handleModerate = async (review, nextStatus, reason = '') => {
    setBusyAction(true)
    try {
      const data = await moderateAdminReview(review._id, {
        moderationStatus: nextStatus,
        moderationReason: reason,
      })
      applyUpdatedReview(data.review)
      toast.success(data.message || `Review ${nextStatus.toLowerCase()}`)
      loadReviews()
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to update review moderation status'))
    } finally {
      setBusyAction(false)
    }
  }

  const handleRejectSubmit = async (e) => {
    e.preventDefault()
    if (!rejectTarget) return
    const trimmed = rejectReason.trim()
    if (trimmed.length < 3) {
      setRejectError('Please enter a moderation reason (at least 3 characters).')
      return
    }
    setRejectError('')
    setBusyAction(true)
    try {
      const data = await moderateAdminReview(rejectTarget._id, {
        moderationStatus: 'REJECTED',
        moderationReason: trimmed,
      })
      applyUpdatedReview(data.review)
      toast.success(data.message || 'Review rejected')
      setRejectTarget(null)
      setRejectReason('')
      loadReviews()
    } catch (err) {
      setRejectError(extractApiError(err, 'Failed to reject review'))
    } finally {
      setBusyAction(false)
    }
  }

  const handleSaveResponse = async (e) => {
    e.preventDefault()
    if (!selectedReview) return
    const clean = responseText.trim()
    if (clean.length < 2) {
      toast.error('Please enter a response of at least 2 characters.')
      return
    }
    setBusyAction(true)
    try {
      const data = await respondToAdminReview(selectedReview._id, clean)
      applyUpdatedReview(data.review)
      toast.success(data.message || 'Admin response saved')
      loadReviews()
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to save admin response'))
    } finally {
      setBusyAction(false)
    }
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    setBusyAction(true)
    try {
      const data = await deleteAdminReview(deleteTarget._id)
      toast.success(data.message || 'Review deleted')
      if (selectedReview?._id === deleteTarget._id) {
        setSelectedReview(null)
      }
      setDeleteTarget(null)
      loadReviews()
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to delete review'))
    } finally {
      setBusyAction(false)
    }
  }

  const clearFilters = () => {
    setSearchInput('')
    setSearch('')
    setRatingFilter('ALL')
    setStatusFilter('ALL')
    setVerifiedFilter('ALL')
    setSortBy('newest')
    setPage(1)
  }

  const hasActiveFilters =
    Boolean(search) ||
    ratingFilter !== 'ALL' ||
    statusFilter !== 'ALL' ||
    verifiedFilter !== 'ALL' ||
    sortBy !== 'newest'

  return (
    <div>
      <header className="adm-page-head">
        <div>
          <span className="adm-eyebrow">
            <MessageSquareText size={13} /> CUSTOMER FEEDBACK
          </span>
          <h1 className="adm-page-title">Reviews & Ratings</h1>
          <p className="adm-page-subtitle">
            Moderate verified buyer reviews, publish official responses, and keep product averages accurate.
          </p>
        </div>
        <div className="adm-head-actions">
          <span className="adm-badge adm-badge--success">
            <Database size={12} /> Live MongoDB Data
          </span>
          <button
            type="button"
            className="adm-btn adm-btn--secondary adm-btn--sm"
            onClick={loadReviews}
            disabled={loading}
          >
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </header>

      <section className="adm-kpi-grid adm-kpi-grid--4">
        <StatCard
          label="Total Reviews"
          value={summary.totalReviews}
          icon={MessageSquareText}
          subtitle={`${summary.verifiedReviews} verified purchases`}
        />
        <StatCard
          label="Pending Queue"
          value={summary.pendingReviews}
          icon={Clock}
          tone="warning"
          subtitle="Awaiting moderation"
        />
        <StatCard
          label="Approved Live"
          value={summary.approvedReviews}
          icon={CheckCircle2}
          tone="success"
          subtitle={`${summary.rejectedReviews} rejected`}
        />
        <StatCard
          label="Avg Approved Rating"
          value={summary.averageApprovedRating}
          formatter={(v) => `${Number(v || 0).toFixed(1)} ★`}
          icon={Star}
          subtitle="Excludes pending & rejected"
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
                placeholder="Search product, customer, title, or comment..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                aria-label="Search reviews"
              />
            </div>

            <select
              className="adm-select"
              style={{ width: 'auto', minWidth: 135 }}
              value={ratingFilter}
              onChange={(e) => {
                setRatingFilter(e.target.value)
                setPage(1)
              }}
              aria-label="Filter by rating"
            >
              <option value="ALL">All Ratings</option>
              {[5, 4, 3, 2, 1].map((r) => (
                <option key={r} value={String(r)}>
                  {r} Star{r > 1 ? 's' : ''}
                </option>
              ))}
            </select>

            <select
              className="adm-select"
              style={{ width: 'auto', minWidth: 150 }}
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value)
                setPage(1)
              }}
              aria-label="Filter by moderation status"
            >
              <option value="ALL">All Statuses</option>
              <option value="PENDING">Pending</option>
              <option value="APPROVED">Approved</option>
              <option value="REJECTED">Rejected</option>
            </select>

            <select
              className="adm-select"
              style={{ width: 'auto', minWidth: 145 }}
              value={verifiedFilter}
              onChange={(e) => {
                setVerifiedFilter(e.target.value)
                setPage(1)
              }}
              aria-label="Filter by verified purchase"
            >
              <option value="ALL">All Purchases</option>
              <option value="true">Verified Only</option>
            </select>

            <select
              className="adm-select"
              style={{ width: 'auto', minWidth: 145 }}
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value)
                setPage(1)
              }}
              aria-label="Sort reviews"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="highest">Highest Rated</option>
              <option value="lowest">Lowest Rated</option>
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
            <h3>Failed to load reviews</h3>
            <p>{error}</p>
            <button type="button" className="adm-btn adm-btn--primary" onClick={loadReviews}>
              Try Again
            </button>
          </div>
        ) : reviews.length === 0 ? (
          <div className="adm-empty-state">
            <span className="adm-empty-icon">
              <MessageSquareText size={24} />
            </span>
            <h3>{hasActiveFilters ? 'No reviews match your filters' : 'No reviews submitted yet'}</h3>
            <p>
              {hasActiveFilters
                ? 'Clear filters to inspect other reviews.'
                : 'Verified customer product reviews will appear here for moderation.'}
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
                    <th>Product & Customer</th>
                    <th>Rating</th>
                    <th>Review</th>
                    <th>Status</th>
                    <th>Date</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {reviews.map((rev) => (
                    <tr key={rev._id}>
                      <td>
                        <strong style={{ display: 'block', fontSize: 13.5 }}>
                          {rev.product?.name || 'Product'}
                        </strong>
                        <span style={{ fontSize: 11.5, color: '#64748b' }}>
                          {rev.customer?.name || 'Customer'}
                          {rev.isVerifiedPurchase ? ' • Verified Buyer' : ''}
                        </span>
                      </td>
                      <td>
                        <span style={{ color: '#f59e0b', fontSize: 13, letterSpacing: '1px' }}>
                          {renderStars(rev.rating)}
                        </span>
                      </td>
                      <td style={{ maxWidth: 320 }}>
                        <strong style={{ display: 'block', fontSize: 13 }}>{rev.title}</strong>
                        <span
                          style={{
                            display: 'block',
                            fontSize: 12,
                            color: '#64748b',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {rev.comment}
                        </span>
                      </td>
                      <td>
                        <span className={`adm-badge ${statusBadgeClass(rev.moderationStatus)}`}>
                          {rev.moderationStatus}
                        </span>
                      </td>
                      <td style={{ fontSize: 12.5, color: '#64748b' }}>
                        {formatDateShort(rev.createdAt)}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div className="adm-row-actions">
                          <button
                            type="button"
                            className="adm-icon-btn"
                            title="View, moderate & respond"
                            onClick={() => openDetailModal(rev)}
                          >
                            <Eye size={15} />
                          </button>
                          {rev.moderationStatus !== 'APPROVED' && (
                            <button
                              type="button"
                              className="adm-icon-btn"
                              title="Approve review"
                              disabled={busyAction}
                              onClick={() => handleModerate(rev, 'APPROVED')}
                            >
                              <Check size={15} />
                            </button>
                          )}
                          {rev.moderationStatus !== 'REJECTED' && (
                            <button
                              type="button"
                              className="adm-icon-btn adm-icon-btn--danger"
                              title="Reject review"
                              disabled={busyAction}
                              onClick={() => {
                                setRejectTarget(rev)
                                setRejectReason('')
                                setRejectError('')
                              }}
                            >
                              <XCircle size={15} />
                            </button>
                          )}
                          <button
                            type="button"
                            className="adm-icon-btn adm-icon-btn--danger"
                            title="Delete review"
                            disabled={busyAction}
                            onClick={() => setDeleteTarget(rev)}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="adm-pagination">
              <span className="adm-pagination-info">
                Page {pagination.page} of {pagination.totalPages} • {pagination.total} matching reviews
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

      {/* REVIEW DETAIL, MODERATION & RESPONSE MODAL */}
      <AnimatePresence>
        {selectedReview && (
          <motion.div
            className="adm-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedReview(null)}
          >
            <motion.div
              className="adm-modal adm-modal--lg"
              role="dialog"
              aria-modal="true"
              aria-labelledby="adm-review-detail-title"
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="adm-modal-head">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <h3 id="adm-review-detail-title">Review Moderation</h3>
                  <span className={`adm-badge ${statusBadgeClass(selectedReview.moderationStatus)}`}>
                    {selectedReview.moderationStatus}
                  </span>
                </div>
                <button
                  type="button"
                  className="adm-icon-btn"
                  aria-label="Close review modal"
                  onClick={() => setSelectedReview(null)}
                >
                  <X size={16} />
                </button>
              </div>

              <div className="adm-modal-body adm-form-stack">
                {detailLoading && (
                  <div style={{ fontSize: 12.5, color: '#2563eb' }}>Refreshing review record...</div>
                )}

                <div className="adm-form-grid-2">
                  <div className="adm-card" style={{ padding: 14 }}>
                    <div style={{ fontSize: 11, fontWeight: 800, color: '#64748b', marginBottom: 4 }}>
                      PRODUCT
                    </div>
                    <strong style={{ display: 'block', fontSize: 14 }}>
                      {selectedReview.product?.name || 'Product'}
                    </strong>
                    <span style={{ fontSize: 12, color: '#64748b' }}>
                      Current Avg: {Number(selectedReview.product?.rating || 0).toFixed(1)} ★ (
                      {selectedReview.product?.reviewCount || 0} approved)
                    </span>
                  </div>

                  <div className="adm-card" style={{ padding: 14 }}>
                    <div style={{ fontSize: 11, fontWeight: 800, color: '#64748b', marginBottom: 4 }}>
                      CUSTOMER & ORDER
                    </div>
                    <strong style={{ display: 'block', fontSize: 14 }}>
                      {selectedReview.customer?.name || 'Customer'}
                    </strong>
                    <span style={{ display: 'block', fontSize: 12, color: '#64748b' }}>
                      {selectedReview.customer?.email || '—'}
                    </span>
                    <span style={{ fontSize: 12, color: '#059669' }}>
                      {selectedReview.isVerifiedPurchase ? 'Verified Purchase' : 'Unverified'} • Order{' '}
                      {selectedReview.order?.orderNumber || '—'}
                    </span>
                  </div>
                </div>

                <div className="adm-card" style={{ padding: 14, background: '#f8fafc' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <span style={{ color: '#f59e0b', fontSize: 15, letterSpacing: '1px' }}>
                      {renderStars(selectedReview.rating)}
                    </span>
                    <span style={{ fontSize: 12, color: '#64748b' }}>
                      Submitted {formatDateShort(selectedReview.createdAt)}
                    </span>
                  </div>
                  <strong style={{ display: 'block', fontSize: 15, color: '#172554', marginBottom: 6 }}>
                    {selectedReview.title}
                  </strong>
                  <p style={{ margin: 0, fontSize: 13.5, color: '#334155', lineHeight: 1.6 }}>
                    {selectedReview.comment}
                  </p>
                </div>

                {selectedReview.moderationReason && (
                  <div className="adm-card" style={{ padding: 12, borderColor: '#fecaca', background: '#fef2f2' }}>
                    <div style={{ fontSize: 11, fontWeight: 800, color: '#b91c1c' }}>MODERATION NOTE</div>
                    <p style={{ margin: '4px 0 0', fontSize: 13, color: '#7f1d1d' }}>
                      {selectedReview.moderationReason}
                    </p>
                  </div>
                )}

                <form className="adm-card" style={{ padding: 14 }} onSubmit={handleSaveResponse}>
                  <div style={{ fontSize: 12, fontWeight: 800, color: '#172554', marginBottom: 8 }}>
                    OFFICIAL ADMIN RESPONSE
                  </div>
                  <div className="adm-form-stack">
                    <textarea
                      className="adm-textarea"
                      rows={3}
                      placeholder="Write an official merchant response shown alongside this review..."
                      value={responseText}
                      onChange={(e) => setResponseText(e.target.value)}
                    />
                    <div>
                      <button
                        type="submit"
                        className="adm-btn adm-btn--secondary adm-btn--sm"
                        disabled={busyAction}
                      >
                        {selectedReview.adminResponse?.text ? 'Update Response' : 'Publish Response'}
                      </button>
                    </div>
                  </div>
                </form>
              </div>

              <div className="adm-modal-foot">
                <button
                  type="button"
                  className="adm-btn adm-btn--danger adm-btn--sm"
                  style={{ marginRight: 'auto' }}
                  disabled={busyAction}
                  onClick={() => setDeleteTarget(selectedReview)}
                >
                  Delete Review
                </button>
                {selectedReview.moderationStatus !== 'REJECTED' && (
                  <button
                    type="button"
                    className="adm-btn adm-btn--secondary"
                    disabled={busyAction}
                    onClick={() => {
                      setRejectTarget(selectedReview)
                      setRejectReason('')
                      setRejectError('')
                    }}
                  >
                    Reject
                  </button>
                )}
                {selectedReview.moderationStatus !== 'APPROVED' && (
                  <button
                    type="button"
                    className="adm-btn adm-btn--primary"
                    disabled={busyAction}
                    onClick={() => handleModerate(selectedReview, 'APPROVED')}
                  >
                    Approve Review
                  </button>
                )}
                <button
                  type="button"
                  className="adm-btn adm-btn--primary"
                  onClick={() => setSelectedReview(null)}
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* REJECT REASON MODAL */}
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
              aria-labelledby="adm-reject-review-title"
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="adm-modal-head">
                <h3 id="adm-reject-review-title">Reject Review</h3>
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
                    <span>Moderation Rejection Reason *</span>
                    <textarea
                      className="adm-textarea"
                      rows={3}
                      placeholder="Specify why this review violates guidelines..."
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
        open={Boolean(deleteTarget)}
        title="Delete Customer Review"
        tone="danger"
        loading={busyAction}
        message={`Remove "${deleteTarget?.title || 'this review'}" from public view and recalculate the product rating? Audit records are retained internally.`}
        confirmLabel="Delete Review"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}

export default AdminReviewsPage
