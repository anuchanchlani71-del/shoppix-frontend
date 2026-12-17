import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  Eye,
  IndianRupee,
  MapPin,
  Search,
  Truck,
  X,
} from 'lucide-react'
import toast from 'react-hot-toast'
import StatCard from '../components/StatCard'
import SampleDataBanner from '../components/SampleDataBanner'
import { SAMPLE_PAYMENTS_SHIPPING } from '../data/adminSampleData'
import { formatDateShort, formatINR } from '../utils/adminFormatters'

const PAYMENT_STATUSES = ['ALL', 'PAID', 'PENDING', 'REFUNDED', 'FAILED']
const SHIPPING_STATUSES = ['ALL', 'PACKED', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED']
const PAGE_SIZE = 5

const paymentBadgeClass = (status) => {
  if (status === 'PAID') return 'adm-badge--success'
  if (status === 'FAILED') return 'adm-badge--danger'
  if (status === 'REFUNDED') return 'adm-badge--neutral'
  return 'adm-badge--warning'
}

const shippingBadgeClass = (status) => {
  if (status === 'DELIVERED') return 'adm-badge--success'
  if (status === 'CANCELLED') return 'adm-badge--danger'
  if (status === 'PACKED') return 'adm-badge--warning'
  return 'adm-badge--blue'
}

function AdminPaymentsShippingPage() {
  const [records, setRecords] = useState(SAMPLE_PAYMENTS_SHIPPING)
  const [activeTab, setActiveTab] = useState('transactions')
  const [search, setSearch] = useState('')
  const [methodFilter, setMethodFilter] = useState('ALL')
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('ALL')
  const [shippingStatusFilter, setShippingStatusFilter] = useState('ALL')
  const [page, setPage] = useState(1)
  const [selectedRecord, setSelectedRecord] = useState(null)

  const stats = useMemo(() => {
    const settledAmount = records
      .filter((r) => r.paymentStatus === 'PAID')
      .reduce((acc, r) => acc + r.amount, 0)
    const codPending = records.filter(
      (r) => r.paymentMethod === 'COD' && r.paymentStatus === 'PENDING'
    ).length
    const activeShipments = records.filter((r) =>
      ['PACKED', 'IN_TRANSIT', 'OUT_FOR_DELIVERY'].includes(r.shippingStatus)
    ).length
    const deliveredShipments = records.filter((r) => r.shippingStatus === 'DELIVERED').length
    return { settledAmount, codPending, activeShipments, deliveredShipments }
  }, [records])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return records.filter((r) => {
      if (methodFilter !== 'ALL' && r.paymentMethod !== methodFilter) return false
      if (paymentStatusFilter !== 'ALL' && r.paymentStatus !== paymentStatusFilter) return false
      if (shippingStatusFilter !== 'ALL' && r.shippingStatus !== shippingStatusFilter) return false
      if (
        q &&
        !r.id.toLowerCase().includes(q) &&
        !r.orderId.toLowerCase().includes(q) &&
        !r.customerName.toLowerCase().includes(q) &&
        !r.trackingId.toLowerCase().includes(q)
      ) {
        return false
      }
      return true
    })
  }, [records, search, methodFilter, paymentStatusFilter, shippingStatusFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const handleShippingStatusChange = (record, nextStatus) => {
    setRecords((prev) =>
      prev.map((item) =>
        item.id === record.id
          ? {
              ...item,
              shippingStatus: nextStatus,
              paymentStatus:
                nextStatus === 'DELIVERED' && item.paymentMethod === 'COD'
                  ? 'PAID'
                  : item.paymentStatus,
            }
          : item
      )
    )
    if (selectedRecord?.id === record.id) {
      setSelectedRecord((prev) => (prev ? { ...prev, shippingStatus: nextStatus } : null))
    }
    toast.success(`Shipment ${record.trackingId} updated to ${nextStatus} (Sample UI)`)
  }

  return (
    <div>
      <header className="adm-page-head">
        <div>
          <span className="adm-eyebrow">
            <CreditCard size={13} /> PAYMENTS & LOGISTICS
          </span>
          <h1 className="adm-page-title">Payments & Shipping</h1>
          <p className="adm-page-subtitle">
            Monitor payment gateway settlements, COD collections, courier carriers, and tracking status.
          </p>
        </div>
      </header>

      <SampleDataBanner
        title="Payments & Shipping Using Frontend Sample Data"
        badgeText="Sample UI Mode"
        description="Transactions, gateway statuses, and courier tracking IDs below are frontend sample data for UI preview."
      />

      <section className="adm-kpi-grid adm-kpi-grid--4">
        <StatCard
          label="Settled Payments"
          value={stats.settledAmount}
          formatter={(v) => formatINR(v)}
          icon={IndianRupee}
          tone="success"
          subtitle="Sample paid volume"
        />
        <StatCard
          label="COD Pending"
          value={stats.codPending}
          icon={Clock}
          tone="warning"
          subtitle="Collect on delivery"
        />
        <StatCard
          label="In-Transit Shipments"
          value={stats.activeShipments}
          icon={Truck}
          subtitle="Packed & dispatched"
        />
        <StatCard
          label="Delivered Packages"
          value={stats.deliveredShipments}
          icon={CheckCircle2}
          tone="success"
          subtitle="Confirmed deliveries"
        />
      </section>

      <div className="adm-tabs" role="tablist" aria-label="Payments and shipping view mode">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'transactions'}
          className={`adm-tab-btn ${activeTab === 'transactions' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('transactions')}
        >
          <CreditCard size={15} /> Payment Transactions
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'shipping'}
          className={`adm-tab-btn ${activeTab === 'shipping' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('shipping')}
        >
          <Truck size={15} /> Shipping & Tracking
        </button>
      </div>

      <section className="adm-card adm-card--glass">
        <div className="adm-toolbar">
          <div className="adm-toolbar-group">
            <div className="adm-toolbar-search">
              <Search size={16} />
              <input
                type="search"
                className="adm-input"
                placeholder="Search TXN ID, order, customer, tracking..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(1)
                }}
              />
            </div>

            <select
              className="adm-select"
              style={{ width: 'auto', minWidth: 145 }}
              value={methodFilter}
              onChange={(e) => {
                setMethodFilter(e.target.value)
                setPage(1)
              }}
              aria-label="Filter by payment method"
            >
              <option value="ALL">All Methods</option>
              <option value="ONLINE">Online</option>
              <option value="COD">COD</option>
            </select>

            <select
              className="adm-select"
              style={{ width: 'auto', minWidth: 155 }}
              value={paymentStatusFilter}
              onChange={(e) => {
                setPaymentStatusFilter(e.target.value)
                setPage(1)
              }}
              aria-label="Filter by payment status"
            >
              {PAYMENT_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st === 'ALL' ? 'All Payment Statuses' : st}
                </option>
              ))}
            </select>

            <select
              className="adm-select"
              style={{ width: 'auto', minWidth: 165 }}
              value={shippingStatusFilter}
              onChange={(e) => {
                setShippingStatusFilter(e.target.value)
                setPage(1)
              }}
              aria-label="Filter by shipping status"
            >
              {SHIPPING_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st === 'ALL' ? 'All Shipping Statuses' : st.replaceAll('_', ' ')}
                </option>
              ))}
            </select>
          </div>
        </div>

        {paginated.length === 0 ? (
          <div className="adm-empty-state">
            <span className="adm-empty-icon">
              <CreditCard size={24} />
            </span>
            <h3>No transactions match your filters</h3>
            <p>Adjust your search or payment/shipping filters to view sample records.</p>
          </div>
        ) : (
          <>
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>{activeTab === 'transactions' ? 'Transaction' : 'Tracking ID'}</th>
                    <th>Order & Customer</th>
                    {activeTab === 'transactions' ? (
                      <>
                        <th>Gateway / Method</th>
                        <th>Amount</th>
                        <th>Payment Status</th>
                        <th>Shipment</th>
                      </>
                    ) : (
                      <>
                        <th>Carrier</th>
                        <th>Destination</th>
                        <th>ETA</th>
                        <th>Shipping Status</th>
                      </>
                    )}
                    <th>Date</th>
                    <th style={{ textAlign: 'right' }}>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {paginated.map((rec) => (
                    <tr key={rec.id}>
                      <td style={{ fontWeight: 750 }}>
                        {activeTab === 'transactions' ? rec.id : rec.trackingId}
                      </td>
                      <td>
                        <strong style={{ display: 'block', fontSize: 13.5 }}>
                          {rec.orderId} • {rec.customerName}
                        </strong>
                        <span style={{ fontSize: 11.5, color: '#64748b' }}>
                          {rec.customerEmail}
                        </span>
                      </td>

                      {activeTab === 'transactions' ? (
                        <>
                          <td>
                            <strong style={{ display: 'block', fontSize: 13 }}>{rec.gateway}</strong>
                            <span style={{ fontSize: 11.5, color: '#64748b' }}>
                              {rec.paymentMethod}
                            </span>
                          </td>
                          <td style={{ fontWeight: 750 }}>{formatINR(rec.amount)}</td>
                          <td>
                            <span className={`adm-badge ${paymentBadgeClass(rec.paymentStatus)}`}>
                              {rec.paymentStatus}
                            </span>
                          </td>
                          <td>
                            <span className={`adm-badge ${shippingBadgeClass(rec.shippingStatus)}`}>
                              {rec.shippingStatus.replaceAll('_', ' ')}
                            </span>
                          </td>
                        </>
                      ) : (
                        <>
                          <td style={{ fontWeight: 650 }}>{rec.carrier}</td>
                          <td>{rec.destination}</td>
                          <td style={{ fontSize: 12.5, color: '#64748b' }}>{rec.eta}</td>
                          <td>
                            <select
                              className="adm-select"
                              style={{
                                minHeight: 34,
                                padding: '4px 10px',
                                fontSize: 12,
                                fontWeight: 700,
                                width: 162,
                              }}
                              value={rec.shippingStatus}
                              onChange={(e) => handleShippingStatusChange(rec, e.target.value)}
                              aria-label={`Update shipping status for ${rec.orderId}`}
                            >
                              {SHIPPING_STATUSES.filter((s) => s !== 'ALL').map((st) => (
                                <option key={st} value={st}>
                                  {st.replaceAll('_', ' ')}
                                </option>
                              ))}
                            </select>
                          </td>
                        </>
                      )}

                      <td style={{ fontSize: 12.5, color: '#64748b' }}>
                        {formatDateShort(rec.createdAt)}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className="adm-icon-btn"
                          title="View transaction & tracking details"
                          onClick={() => setSelectedRecord(rec)}
                        >
                          <Eye size={15} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="adm-pagination">
              <span className="adm-pagination-info">
                Page {safePage} of {totalPages} • {filtered.length} matching records
              </span>
              <div className="adm-pagination-controls">
                <button
                  type="button"
                  className="adm-btn adm-btn--secondary adm-btn--sm"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  <ChevronLeft size={15} /> Previous
                </button>
                <button
                  type="button"
                  className="adm-btn adm-btn--secondary adm-btn--sm"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next <ChevronRight size={15} />
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      {/* TRANSACTION & TRACKING DETAIL MODAL */}
      <AnimatePresence>
        {selectedRecord && (
          <motion.div
            className="adm-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedRecord(null)}
          >
            <motion.div
              className="adm-modal adm-modal--lg"
              role="dialog"
              aria-modal="true"
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="adm-modal-head">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <h3>{selectedRecord.id}</h3>
                  <span className={`adm-badge ${paymentBadgeClass(selectedRecord.paymentStatus)}`}>
                    {selectedRecord.paymentStatus}
                  </span>
                </div>
                <button
                  type="button"
                  className="adm-icon-btn"
                  onClick={() => setSelectedRecord(null)}
                >
                  <X size={16} />
                </button>
              </div>

              <div className="adm-modal-body adm-form-stack">
                <div className="adm-form-grid-2">
                  <div className="adm-card" style={{ padding: 15 }}>
                    <div style={{ fontSize: 11, fontWeight: 800, color: '#64748b', marginBottom: 6 }}>
                      PAYMENT SUMMARY
                    </div>
                    <strong style={{ display: 'block', fontSize: 19, color: '#2563eb', marginBottom: 4 }}>
                      {formatINR(selectedRecord.amount)}
                    </strong>
                    <div style={{ fontSize: 13, color: '#172554' }}>
                      Method: <strong>{selectedRecord.paymentMethod}</strong> ({selectedRecord.gateway})
                    </div>
                    <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 4 }}>
                      Order: {selectedRecord.orderId} • {selectedRecord.customerName}
                    </div>
                  </div>

                  <div className="adm-card" style={{ padding: 15 }}>
                    <div style={{ fontSize: 11, fontWeight: 800, color: '#64748b', marginBottom: 6 }}>
                      <Truck size={12} style={{ verticalAlign: 'middle' }} /> COURIER & TRACKING
                    </div>
                    <strong style={{ display: 'block', fontSize: 14, color: '#172554', marginBottom: 4 }}>
                      {selectedRecord.carrier}
                    </strong>
                    <div className="adm-code-pill">{selectedRecord.trackingId}</div>
                    <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 6 }}>
                      <MapPin size={12} style={{ verticalAlign: 'middle' }} /> {selectedRecord.destination} • ETA: {selectedRecord.eta}
                    </div>
                  </div>
                </div>

                <div className="adm-toggle-row">
                  <div>
                    <strong>Update Shipment Status (Sample UI)</strong>
                    <span>Simulate logistics checkpoint updates</span>
                  </div>
                  <select
                    className="adm-select"
                    style={{ width: 180, minHeight: 38 }}
                    value={selectedRecord.shippingStatus}
                    onChange={(e) => handleShippingStatusChange(selectedRecord, e.target.value)}
                  >
                    {SHIPPING_STATUSES.filter((s) => s !== 'ALL').map((st) => (
                      <option key={st} value={st}>
                        {st.replaceAll('_', ' ')}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="adm-modal-foot">
                <button
                  type="button"
                  className="adm-btn adm-btn--primary"
                  onClick={() => setSelectedRecord(null)}
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default AdminPaymentsShippingPage
