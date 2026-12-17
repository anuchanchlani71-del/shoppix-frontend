import { useCallback, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  Database,
  Eye,
  IndianRupee,
  MapPin,
  RefreshCw,
  Search,
  ShoppingBag,
  Truck,
  X,
  XCircle,
} from 'lucide-react'
import toast from 'react-hot-toast'
import StatCard from '../components/StatCard'
import { extractApiError } from '../services/adminApi'
import {
  cancelAdminOrder,
  fetchAdminOrderById,
  fetchAdminOrders,
  updateAdminOrderShipping,
  updateAdminOrderStatus,
  updateAdminPaymentStatus,
} from '../services/adminOrderService'
import { formatDateShort, formatINR } from '../utils/adminFormatters'

const ORDER_STATUSES = [
  'PLACED',
  'PENDING',
  'CONFIRMED',
  'PROCESSING',
  'PACKED',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
]

const PAYMENT_STATUSES = ['PENDING', 'PAID', 'FAILED', 'REFUNDED']
const SHIPPING_STATUSES = ['PENDING', 'PACKED', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED']
const PAGE_SIZE = 10

const ALLOWED_NEXT_STATUSES = {
  PLACED: ['CONFIRMED', 'PROCESSING', 'PACKED', 'SHIPPED'],
  PENDING: ['CONFIRMED', 'PROCESSING', 'PACKED', 'SHIPPED'],
  CONFIRMED: ['PROCESSING', 'PACKED', 'SHIPPED'],
  PROCESSING: ['PACKED', 'SHIPPED'],
  PACKED: ['SHIPPED'],
  SHIPPED: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
}

const statusBadgeClass = (status) => {
  if (status === 'DELIVERED') return 'adm-badge--success'
  if (status === 'CANCELLED') return 'adm-badge--danger'
  if (status === 'PENDING' || status === 'PLACED') return 'adm-badge--warning'
  return 'adm-badge--blue'
}

const paymentBadgeClass = (status) => {
  if (status === 'PAID') return 'adm-badge--success'
  if (status === 'FAILED') return 'adm-badge--danger'
  if (status === 'REFUNDED') return 'adm-badge--neutral'
  return 'adm-badge--warning'
}

const getOrderCode = (order) =>
  order?.orderNumber || (order?._id ? `#${String(order._id).slice(-8).toUpperCase()}` : '—')

const getCustomerName = (order) =>
  order?.customerSnapshot?.name || order?.user?.name || order?.shippingAddress?.fullName || 'Customer'

const getCustomerEmail = (order) =>
  order?.customerSnapshot?.email || order?.user?.email || '—'

const getCustomerPhone = (order) =>
  order?.customerSnapshot?.phone || order?.user?.phone || order?.shippingAddress?.phone || '—'

function AdminOrdersPage() {
  const [orders, setOrders] = useState([])
  const [summary, setSummary] = useState({
    totalOrders: 0,
    pendingOrPlaced: 0,
    shippedOrders: 0,
    deliveredOrders: 0,
    cancelledOrders: 0,
    totalRevenue: 0,
    paidRevenue: 0,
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
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('ALL')
  const [paymentMethodFilter, setPaymentMethodFilter] = useState('ALL')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [sortBy, setSortBy] = useState('newest')
  const [page, setPage] = useState(1)

  const [selectedOrder, setSelectedOrder] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [busyAction, setBusyAction] = useState(false)

  const [paymentDraft, setPaymentDraft] = useState({
    paymentStatus: 'PENDING',
    transactionId: '',
    note: '',
    collectionConfirmed: false,
  })

  const [shippingDraft, setShippingDraft] = useState({
    carrier: '',
    trackingId: '',
    shippingStatus: 'PENDING',
  })

  const [cancelTarget, setCancelTarget] = useState(null)
  const [cancelReason, setCancelReason] = useState('')
  const [cancelError, setCancelError] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim())
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [searchInput])

  const loadOrders = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await fetchAdminOrders({
        page,
        limit: PAGE_SIZE,
        search,
        orderStatus: statusFilter,
        paymentStatus: paymentStatusFilter,
        paymentMethod: paymentMethodFilter,
        startDate,
        endDate,
        sort: sortBy,
      })
      setOrders(Array.isArray(data.orders) ? data.orders : [])
      if (data.summary) setSummary(data.summary)
      if (data.pagination) setPagination(data.pagination)
    } catch (err) {
      setError(extractApiError(err, 'Unable to load orders from MongoDB.'))
    } finally {
      setLoading(false)
    }
  }, [page, search, statusFilter, paymentStatusFilter, paymentMethodFilter, startDate, endDate, sortBy])

  useEffect(() => {
    let active = true
    fetchAdminOrders({
      page,
      limit: PAGE_SIZE,
      search,
      orderStatus: statusFilter,
      paymentStatus: paymentStatusFilter,
      paymentMethod: paymentMethodFilter,
      startDate,
      endDate,
      sort: sortBy,
    })
      .then((data) => {
        if (!active) return
        setOrders(Array.isArray(data.orders) ? data.orders : [])
        if (data.summary) setSummary(data.summary)
        if (data.pagination) setPagination(data.pagination)
        setError('')
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Unable to load orders from MongoDB.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [page, search, statusFilter, paymentStatusFilter, paymentMethodFilter, startDate, endDate, sortBy])

  const syncOrderDrafts = (order) => {
    setPaymentDraft({
      paymentStatus: order?.paymentStatus || 'PENDING',
      transactionId: order?.paymentDetails?.transactionId || '',
      note: order?.paymentDetails?.note || '',
      collectionConfirmed: false,
    })
    setShippingDraft({
      carrier: order?.shippingDetails?.carrier || '',
      trackingId: order?.shippingDetails?.trackingId || '',
      shippingStatus: order?.shippingDetails?.shippingStatus || 'PENDING',
    })
  }

  const openOrderDetail = async (order) => {
    setSelectedOrder(order)
    syncOrderDrafts(order)
    setDetailLoading(true)
    try {
      const data = await fetchAdminOrderById(order._id)
      if (data.order) {
        setSelectedOrder(data.order)
        syncOrderDrafts(data.order)
      }
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to refresh order details'))
    } finally {
      setDetailLoading(false)
    }
  }

  const applyUpdatedOrder = (updated) => {
    if (!updated) return
    setOrders((prev) => prev.map((item) => (item._id === updated._id ? updated : item)))
    if (selectedOrder?._id === updated._id) {
      setSelectedOrder(updated)
      syncOrderDrafts(updated)
    }
  }

  const handleStatusChange = async (order, nextStatus) => {
    if (!nextStatus || nextStatus === order.orderStatus) return
    if (nextStatus === 'CANCELLED') {
      setCancelTarget(order)
      setCancelReason('')
      setCancelError('')
      return
    }
    setBusyAction(true)
    try {
      const data = await updateAdminOrderStatus(order._id, nextStatus)
      applyUpdatedOrder(data.order)
      toast.success(data.message || `Order ${getOrderCode(order)} moved to ${nextStatus}`)
      loadOrders()
    } catch (err) {
      toast.error(extractApiError(err, 'Could not update order status'))
    } finally {
      setBusyAction(false)
    }
  }

  const handleSavePayment = async (e) => {
    e.preventDefault()
    if (!selectedOrder) return
    setBusyAction(true)
    try {
      const data = await updateAdminPaymentStatus(selectedOrder._id, paymentDraft)
      applyUpdatedOrder(data.order)
      toast.success(data.message || 'Payment status updated')
      loadOrders()
    } catch (err) {
      toast.error(extractApiError(err, 'Could not update payment status'))
    } finally {
      setBusyAction(false)
    }
  }

  const handleSaveShipping = async (e) => {
    e.preventDefault()
    if (!selectedOrder) return
    setBusyAction(true)
    try {
      const data = await updateAdminOrderShipping(selectedOrder._id, shippingDraft)
      applyUpdatedOrder(data.order)
      toast.success(data.message || 'Shipping details saved')
      loadOrders()
    } catch (err) {
      toast.error(extractApiError(err, 'Could not update shipping details'))
    } finally {
      setBusyAction(false)
    }
  }

  const handleConfirmCancel = async (e) => {
    e.preventDefault()
    if (!cancelTarget) return
    const trimmed = cancelReason.trim()
    if (trimmed.length < 3) {
      setCancelError('Please enter a cancellation reason (at least 3 characters).')
      return
    }
    setCancelError('')
    setBusyAction(true)
    try {
      const data = await cancelAdminOrder(cancelTarget._id, trimmed)
      applyUpdatedOrder(data.order)
      toast.success(data.message || `Order ${getOrderCode(cancelTarget)} cancelled`)
      setCancelTarget(null)
      setCancelReason('')
      loadOrders()
    } catch (err) {
      setCancelError(extractApiError(err, 'Failed to cancel order'))
    } finally {
      setBusyAction(false)
    }
  }

  const clearFilters = () => {
    setSearchInput('')
    setSearch('')
    setStatusFilter('ALL')
    setPaymentStatusFilter('ALL')
    setPaymentMethodFilter('ALL')
    setStartDate('')
    setEndDate('')
    setSortBy('newest')
    setPage(1)
  }

  const hasActiveFilters =
    Boolean(search) ||
    statusFilter !== 'ALL' ||
    paymentStatusFilter !== 'ALL' ||
    paymentMethodFilter !== 'ALL' ||
    Boolean(startDate) ||
    Boolean(endDate) ||
    sortBy !== 'newest'

  return (
    <div>
      <header className="adm-page-head">
        <div>
          <span className="adm-eyebrow">
            <ShoppingBag size={13} /> SALES & FULFILLMENT
          </span>
          <h1 className="adm-page-title">Order Management</h1>
          <p className="adm-page-subtitle">
            Manage live customer orders, payment verification, tracking details, and fulfillment lifecycle.
          </p>
        </div>
        <div className="adm-head-actions">
          <span className="adm-badge adm-badge--success">
            <Database size={12} /> Live MongoDB Data
          </span>
          <button
            type="button"
            className="adm-btn adm-btn--secondary adm-btn--sm"
            onClick={loadOrders}
            disabled={loading}
          >
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </header>

      <section className="adm-kpi-grid adm-kpi-grid--4">
        <StatCard
          label="Total Orders"
          value={summary.totalOrders}
          icon={ShoppingBag}
          subtitle={`${summary.shippedOrders} in transit`}
        />
        <StatCard
          label="Active Pipeline"
          value={summary.pendingOrPlaced}
          icon={Clock}
          tone="warning"
          subtitle="Placed through packed"
        />
        <StatCard
          label="Delivered"
          value={summary.deliveredOrders}
          icon={CheckCircle2}
          tone="success"
          subtitle={`${summary.cancelledOrders} cancelled`}
        />
        <StatCard
          label="Order Revenue"
          value={summary.totalRevenue}
          formatter={(v) => formatINR(v)}
          icon={IndianRupee}
          subtitle={`${formatINR(summary.paidRevenue)} collected`}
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
                placeholder="Search order #, customer, phone, tracking..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                aria-label="Search orders"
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
              aria-label="Filter by order status"
            >
              <option value="ALL">All Statuses</option>
              {ORDER_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <select
              className="adm-select"
              style={{ width: 'auto', minWidth: 150 }}
              value={paymentStatusFilter}
              onChange={(e) => {
                setPaymentStatusFilter(e.target.value)
                setPage(1)
              }}
              aria-label="Filter by payment status"
            >
              <option value="ALL">All Payment Statuses</option>
              {PAYMENT_STATUSES.map((ps) => (
                <option key={ps} value={ps}>
                  {ps}
                </option>
              ))}
            </select>

            <select
              className="adm-select"
              style={{ width: 'auto', minWidth: 140 }}
              value={paymentMethodFilter}
              onChange={(e) => {
                setPaymentMethodFilter(e.target.value)
                setPage(1)
              }}
              aria-label="Filter by payment method"
            >
              <option value="ALL">All Methods</option>
              <option value="ONLINE">Online</option>
              <option value="COD">Cash on Delivery</option>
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
              style={{ width: 'auto', minWidth: 150 }}
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value)
                setPage(1)
              }}
              aria-label="Sort orders"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="total_desc">Highest Amount</option>
              <option value="total_asc">Lowest Amount</option>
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
            <h3>Failed to load orders</h3>
            <p>{error}</p>
            <button type="button" className="adm-btn adm-btn--primary" onClick={loadOrders}>
              Try Again
            </button>
          </div>
        ) : orders.length === 0 ? (
          <div className="adm-empty-state">
            <span className="adm-empty-icon">
              <ShoppingBag size={24} />
            </span>
            <h3>{hasActiveFilters ? 'No orders match your filters' : 'No orders found yet'}</h3>
            <p>
              {hasActiveFilters
                ? 'Adjust or reset your search query and filters to view matching orders.'
                : 'Customer checkout orders persisted in MongoDB will appear here.'}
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
                    <th>Order #</th>
                    <th>Customer</th>
                    <th>Items</th>
                    <th>Total</th>
                    <th>Payment</th>
                    <th>Fulfillment</th>
                    <th>Date</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => {
                    const nextOptions = ALLOWED_NEXT_STATUSES[order.orderStatus] || []
                    const canCancel =
                      order.orderStatus !== 'CANCELLED' && order.orderStatus !== 'DELIVERED'

                    return (
                      <tr key={order._id}>
                        <td>
                          <strong style={{ display: 'block', fontSize: 13.5 }}>
                            {getOrderCode(order)}
                          </strong>
                          {order.shippingDetails?.trackingId && (
                            <span style={{ fontSize: 11.5, color: '#64748b' }}>
                              Track: {order.shippingDetails.trackingId}
                            </span>
                          )}
                        </td>
                        <td>
                          <strong style={{ display: 'block', fontSize: 13.5 }}>
                            {getCustomerName(order)}
                          </strong>
                          <span style={{ fontSize: 11.5, color: '#64748b' }}>
                            {getCustomerEmail(order)}
                          </span>
                        </td>
                        <td>
                          {(order.items || []).reduce((sum, item) => sum + Number(item.quantity || 0), 0)}{' '}
                          item(s)
                        </td>
                        <td style={{ fontWeight: 750 }}>{formatINR(order.totalAmount)}</td>
                        <td>
                          <span className={`adm-badge ${paymentBadgeClass(order.paymentStatus)}`}>
                            {order.paymentMethod} • {order.paymentStatus}
                          </span>
                        </td>
                        <td>
                          {nextOptions.length > 0 ? (
                            <select
                              className="adm-select"
                              style={{
                                minHeight: 34,
                                padding: '4px 10px',
                                fontSize: 12,
                                fontWeight: 700,
                                width: 148,
                              }}
                              value={order.orderStatus}
                              disabled={busyAction}
                              onChange={(e) => handleStatusChange(order, e.target.value)}
                              aria-label={`Change status for ${getOrderCode(order)}`}
                            >
                              <option value={order.orderStatus}>{order.orderStatus}</option>
                              {nextOptions.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span className={`adm-badge ${statusBadgeClass(order.orderStatus)}`}>
                              {order.orderStatus}
                            </span>
                          )}
                        </td>
                        <td style={{ fontSize: 12.5, color: '#64748b' }}>
                          {formatDateShort(order.createdAt)}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <div className="adm-row-actions">
                            <button
                              type="button"
                              className="adm-icon-btn"
                              title="View order details"
                              onClick={() => openOrderDetail(order)}
                            >
                              <Eye size={15} />
                            </button>
                            {canCancel && (
                              <button
                                type="button"
                                className="adm-icon-btn adm-icon-btn--danger"
                                title="Cancel order"
                                onClick={() => {
                                  setCancelTarget(order)
                                  setCancelReason('')
                                  setCancelError('')
                                }}
                              >
                                <XCircle size={15} />
                              </button>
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
                Page {pagination.page} of {pagination.totalPages} • {pagination.total} matching orders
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

      {/* ORDER DETAIL MODAL */}
      <AnimatePresence>
        {selectedOrder && (
          <motion.div
            className="adm-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedOrder(null)}
          >
            <motion.div
              className="adm-modal adm-modal--lg"
              role="dialog"
              aria-modal="true"
              aria-labelledby="adm-order-modal-title"
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="adm-modal-head">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <h3 id="adm-order-modal-title">Order {getOrderCode(selectedOrder)}</h3>
                  <span className={`adm-badge ${statusBadgeClass(selectedOrder.orderStatus)}`}>
                    {selectedOrder.orderStatus}
                  </span>
                  <span className={`adm-badge ${paymentBadgeClass(selectedOrder.paymentStatus)}`}>
                    {selectedOrder.paymentMethod} • {selectedOrder.paymentStatus}
                  </span>
                </div>
                <button
                  type="button"
                  className="adm-icon-btn"
                  aria-label="Close order details"
                  onClick={() => setSelectedOrder(null)}
                >
                  <X size={16} />
                </button>
              </div>

              <div className="adm-modal-body adm-form-stack">
                {detailLoading && (
                  <div style={{ fontSize: 12.5, color: '#2563eb' }}>Refreshing latest order record...</div>
                )}

                <div className="adm-form-grid-2">
                  <div className="adm-card" style={{ padding: 14 }}>
                    <div style={{ fontSize: 11, fontWeight: 800, color: '#64748b', marginBottom: 6 }}>
                      CUSTOMER
                    </div>
                    <strong style={{ display: 'block', fontSize: 14 }}>
                      {getCustomerName(selectedOrder)}
                    </strong>
                    <span style={{ display: 'block', fontSize: 12.5, color: '#64748b' }}>
                      {getCustomerEmail(selectedOrder)}
                    </span>
                    <span style={{ display: 'block', fontSize: 12.5, color: '#64748b' }}>
                      {getCustomerPhone(selectedOrder)}
                    </span>
                  </div>

                  <div className="adm-card" style={{ padding: 14 }}>
                    <div style={{ fontSize: 11, fontWeight: 800, color: '#64748b', marginBottom: 6 }}>
                      <MapPin size={12} style={{ verticalAlign: 'middle' }} /> SHIPPING ADDRESS
                    </div>
                    <strong style={{ display: 'block', fontSize: 13 }}>
                      {selectedOrder.shippingAddress?.fullName}
                    </strong>
                    <span style={{ display: 'block', fontSize: 12.5, color: '#172554', lineHeight: 1.5 }}>
                      {selectedOrder.shippingAddress?.address}, {selectedOrder.shippingAddress?.city},{' '}
                      {selectedOrder.shippingAddress?.state} – {selectedOrder.shippingAddress?.pincode}
                    </span>
                    <span style={{ display: 'block', fontSize: 12, color: '#64748b' }}>
                      {selectedOrder.shippingAddress?.country || 'India'} •{' '}
                      {selectedOrder.shippingAddress?.phone}
                    </span>
                  </div>
                </div>

                <div>
                  <h4 style={{ fontSize: 13.5, fontWeight: 750, marginBottom: 8 }}>Line Items</h4>
                  <div className="adm-mini-list">
                    {(selectedOrder.items || []).map((item, idx) => (
                      <div key={item._id || idx} className="adm-mini-row">
                        <div className="adm-mini-info">
                          <strong>{item.name}</strong>
                          <span>
                            Qty: {item.quantity} × {formatINR(item.price)}
                            {item.variant?.color ? ` • Color: ${item.variant.color}` : ''}
                            {item.variant?.size ? ` • Size: ${item.variant.size}` : ''}
                          </span>
                        </div>
                        <strong>{formatINR(item.quantity * item.price)}</strong>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="adm-card" style={{ padding: 14, background: '#f8fafc' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 6 }}>
                    <span>Subtotal</span>
                    <strong>{formatINR(selectedOrder.subtotal)}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 6 }}>
                    <span>Delivery Charge</span>
                    <strong>
                      {selectedOrder.deliveryCharge === 0 ? 'Free' : formatINR(selectedOrder.deliveryCharge)}
                    </strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 8 }}>
                    <span>Discount</span>
                    <strong style={{ color: '#059669' }}>-{formatINR(selectedOrder.discount || 0)}</strong>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 15,
                      fontWeight: 800,
                      borderTop: '1px solid #e2e8f0',
                      paddingTop: 8,
                    }}
                  >
                    <span>Total Amount</span>
                    <span style={{ color: '#2563eb' }}>{formatINR(selectedOrder.totalAmount)}</span>
                  </div>
                </div>

                {selectedOrder.orderStatus === 'CANCELLED' && selectedOrder.cancellation?.reason && (
                  <div className="adm-card" style={{ padding: 14, borderColor: '#fecaca', background: '#fef2f2' }}>
                    <div style={{ fontSize: 11, fontWeight: 800, color: '#b91c1c', marginBottom: 4 }}>
                      CANCELLATION DETAILS
                    </div>
                    <p style={{ fontSize: 13, color: '#7f1d1d', margin: 0 }}>
                      {selectedOrder.cancellation.reason}
                    </p>
                    {selectedOrder.cancellation.cancelledAt && (
                      <span style={{ fontSize: 11.5, color: '#991b1b' }}>
                        Cancelled on {formatDateShort(selectedOrder.cancellation.cancelledAt)}
                      </span>
                    )}
                  </div>
                )}

                <div className="adm-form-grid-2">
                  {/* Payment status form */}
                  <form className="adm-card" style={{ padding: 14 }} onSubmit={handleSavePayment}>
                    <div style={{ fontSize: 12, fontWeight: 800, color: '#172554', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <CreditCard size={14} /> Payment Verification
                    </div>
                    <div className="adm-form-stack">
                      <label className="adm-field">
                        <span>Payment Status</span>
                        <select
                          className="adm-select"
                          value={paymentDraft.paymentStatus}
                          onChange={(e) =>
                            setPaymentDraft((prev) => ({ ...prev, paymentStatus: e.target.value }))
                          }
                        >
                          {PAYMENT_STATUSES.map((ps) => (
                            <option key={ps} value={ps}>
                              {ps}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="adm-field">
                        <span>Transaction Reference</span>
                        <input
                          type="text"
                          className="adm-input"
                          placeholder="Optional gateway / receipt ref"
                          value={paymentDraft.transactionId}
                          onChange={(e) =>
                            setPaymentDraft((prev) => ({ ...prev, transactionId: e.target.value }))
                          }
                        />
                      </label>
                      <label className="adm-field">
                        <span>Audit Note</span>
                        <input
                          type="text"
                          className="adm-input"
                          placeholder="Verification note..."
                          value={paymentDraft.note}
                          onChange={(e) =>
                            setPaymentDraft((prev) => ({ ...prev, note: e.target.value }))
                          }
                        />
                      </label>
                      {selectedOrder.paymentMethod === 'COD' &&
                        paymentDraft.paymentStatus === 'PAID' &&
                        selectedOrder.orderStatus !== 'DELIVERED' && (
                          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: '#172554' }}>
                            <input
                              type="checkbox"
                              checked={paymentDraft.collectionConfirmed}
                              onChange={(e) =>
                                setPaymentDraft((prev) => ({
                                  ...prev,
                                  collectionConfirmed: e.target.checked,
                                }))
                              }
                            />
                            Confirm cash collection verified
                          </label>
                        )}
                      <button
                        type="submit"
                        className="adm-btn adm-btn--secondary adm-btn--sm"
                        disabled={busyAction}
                      >
                        Update Payment
                      </button>
                    </div>
                  </form>

                  {/* Shipping details form */}
                  <form className="adm-card" style={{ padding: 14 }} onSubmit={handleSaveShipping}>
                    <div style={{ fontSize: 12, fontWeight: 800, color: '#172554', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Truck size={14} /> Shipping & Tracking
                    </div>
                    <div className="adm-form-stack">
                      <label className="adm-field">
                        <span>Courier / Carrier</span>
                        <input
                          type="text"
                          className="adm-input"
                          placeholder="e.g. BlueDart, Delhivery"
                          value={shippingDraft.carrier}
                          onChange={(e) =>
                            setShippingDraft((prev) => ({ ...prev, carrier: e.target.value }))
                          }
                          disabled={selectedOrder.orderStatus === 'CANCELLED'}
                        />
                      </label>
                      <label className="adm-field">
                        <span>Tracking ID</span>
                        <input
                          type="text"
                          className="adm-input"
                          placeholder="e.g. TRK-982341"
                          value={shippingDraft.trackingId}
                          onChange={(e) =>
                            setShippingDraft((prev) => ({ ...prev, trackingId: e.target.value }))
                          }
                          disabled={selectedOrder.orderStatus === 'CANCELLED'}
                        />
                      </label>
                      <label className="adm-field">
                        <span>Shipping Status</span>
                        <select
                          className="adm-select"
                          value={shippingDraft.shippingStatus}
                          onChange={(e) =>
                            setShippingDraft((prev) => ({ ...prev, shippingStatus: e.target.value }))
                          }
                          disabled={selectedOrder.orderStatus === 'CANCELLED'}
                        >
                          {SHIPPING_STATUSES.map((ss) => (
                            <option key={ss} value={ss}>
                              {ss}
                            </option>
                          ))}
                        </select>
                      </label>
                      <button
                        type="submit"
                        className="adm-btn adm-btn--secondary adm-btn--sm"
                        disabled={busyAction || selectedOrder.orderStatus === 'CANCELLED'}
                      >
                        Save Shipping
                      </button>
                    </div>
                  </form>
                </div>
              </div>

              <div className="adm-modal-foot">
                <span
                  style={{
                    marginRight: 'auto',
                    fontSize: 12,
                    color: '#64748b',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  Placed {formatDateShort(selectedOrder.createdAt)}
                </span>
                {selectedOrder.orderStatus !== 'CANCELLED' &&
                  selectedOrder.orderStatus !== 'DELIVERED' && (
                    <button
                      type="button"
                      className="adm-btn adm-btn--danger adm-btn--sm"
                      onClick={() => {
                        setCancelTarget(selectedOrder)
                        setCancelReason('')
                        setCancelError('')
                      }}
                    >
                      Cancel Order
                    </button>
                  )}
                <button
                  type="button"
                  className="adm-btn adm-btn--primary"
                  onClick={() => setSelectedOrder(null)}
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CANCEL ORDER MODAL WITH REASON */}
      <AnimatePresence>
        {cancelTarget && (
          <motion.div
            className="adm-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCancelTarget(null)}
          >
            <motion.div
              className="adm-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="adm-cancel-order-title"
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="adm-modal-head">
                <h3 id="adm-cancel-order-title">Cancel Order {getOrderCode(cancelTarget)}</h3>
                <button
                  type="button"
                  className="adm-icon-btn"
                  aria-label="Close cancel modal"
                  onClick={() => setCancelTarget(null)}
                >
                  <X size={16} />
                </button>
              </div>
              <form onSubmit={handleConfirmCancel}>
                <div className="adm-modal-body adm-form-stack">
                  <p style={{ fontSize: 13.5, color: '#475569', margin: 0 }}>
                    Cancelling this order will restore reserved product inventory and mark the order as{' '}
                    <strong>CANCELLED</strong>.
                  </p>
                  <label className="adm-field">
                    <span>Cancellation Reason *</span>
                    <textarea
                      className="adm-textarea"
                      rows={3}
                      placeholder="Enter reason for cancelling this order..."
                      value={cancelReason}
                      onChange={(e) => setCancelReason(e.target.value)}
                      required
                    />
                  </label>
                  {cancelError && <div className="adm-login-error">{cancelError}</div>}
                </div>
                <div className="adm-modal-foot">
                  <button
                    type="button"
                    className="adm-btn adm-btn--secondary"
                    onClick={() => setCancelTarget(null)}
                    disabled={busyAction}
                  >
                    Keep Order
                  </button>
                  <button type="submit" className="adm-btn adm-btn--danger" disabled={busyAction}>
                    {busyAction ? 'Cancelling...' : 'Confirm Cancellation'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default AdminOrdersPage
