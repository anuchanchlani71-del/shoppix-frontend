import { useCallback, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Activity,
  AlertTriangle,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Database,
  Download,
  Eye,
  RefreshCw,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react'
import toast from 'react-hot-toast'
import StatCard from '../components/StatCard'
import { extractApiError } from '../services/adminApi'
import { fetchAdminActivityLogs } from '../services/adminActivityLogService'
import { exportRowsToCsv, formatDateShort } from '../utils/adminFormatters'

const PAGE_SIZE = 15

const actionBadgeClass = (action) => {
  if (action === 'DELETE' || action === 'SUSPEND' || action === 'CANCEL') return 'adm-badge--danger'
  if (action === 'CREATE' || action === 'APPROVE' || action === 'ACTIVATE' || action === 'PUBLISH') {
    return 'adm-badge--success'
  }
  if (action === 'REFUND' || action === 'ROLE_ASSIGNMENT') return 'adm-badge--warning'
  return 'adm-badge--blue'
}

function AdminActivityLogsPage() {
  const [logs, setLogs] = useState([])
  const [summary, setSummary] = useState({ totalLogs: 0, todayLogs: 0, criticalLogs: 0 })
  const [facets, setFacets] = useState({ resources: [], actions: [] })
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: PAGE_SIZE, totalPages: 1 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [resourceFilter, setResourceFilter] = useState('ALL')
  const [actionFilter, setActionFilter] = useState('ALL')
  const [criticalOnly, setCriticalOnly] = useState(false)
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [page, setPage] = useState(1)

  const [selectedLog, setSelectedLog] = useState(null)

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim())
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [searchInput])

  const loadLogs = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await fetchAdminActivityLogs({
        page,
        limit: PAGE_SIZE,
        search,
        resource: resourceFilter,
        action: actionFilter,
        critical: criticalOnly ? 'true' : '',
        startDate,
        endDate,
      })
      setLogs(Array.isArray(data.logs) ? data.logs : [])
      if (data.summary) setSummary(data.summary)
      if (data.facets) setFacets(data.facets)
      if (data.pagination) setPagination(data.pagination)
    } catch (err) {
      setError(extractApiError(err, 'Unable to load activity logs from MongoDB.'))
    } finally {
      setLoading(false)
    }
  }, [page, search, resourceFilter, actionFilter, criticalOnly, startDate, endDate])

  useEffect(() => {
    let active = true
    fetchAdminActivityLogs({
      page,
      limit: PAGE_SIZE,
      search,
      resource: resourceFilter,
      action: actionFilter,
      critical: criticalOnly ? 'true' : '',
      startDate,
      endDate,
    })
      .then((data) => {
        if (!active) return
        setLogs(Array.isArray(data.logs) ? data.logs : [])
        if (data.summary) setSummary(data.summary)
        if (data.facets) setFacets(data.facets)
        if (data.pagination) setPagination(data.pagination)
        setError('')
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Unable to load activity logs from MongoDB.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [page, search, resourceFilter, actionFilter, criticalOnly, startDate, endDate])

  const handleExport = () => {
    exportRowsToCsv(
      `shoppix-audit-logs-p${pagination.page}.csv`,
      ['Timestamp', 'Actor', 'Email', 'Action', 'Resource', 'Resource ID', 'Critical', 'Description'],
      logs.map((l) => [
        l.timestamp,
        l.actorSnapshot?.name || 'System',
        l.actorSnapshot?.email || '',
        l.action,
        l.resource,
        l.resourceId || '',
        l.isCritical ? 'YES' : 'NO',
        l.description,
      ])
    )
    toast.success('Audit log page exported to CSV')
  }

  const clearFilters = () => {
    setSearchInput('')
    setSearch('')
    setResourceFilter('ALL')
    setActionFilter('ALL')
    setCriticalOnly(false)
    setStartDate('')
    setEndDate('')
    setPage(1)
  }

  const hasFilters =
    Boolean(search) ||
    resourceFilter !== 'ALL' ||
    actionFilter !== 'ALL' ||
    criticalOnly ||
    Boolean(startDate) ||
    Boolean(endDate)

  return (
    <div>
      <header className="adm-page-head">
        <div>
          <span className="adm-eyebrow">
            <Activity size={13} /> IMMUTABLE AUDIT TRAIL
          </span>
          <h1 className="adm-page-title">Activity Logs</h1>
          <p className="adm-page-subtitle">
            Read-only security and operational audit trail persisted across administrative actions.
          </p>
        </div>
        <div className="adm-head-actions">
          <span className="adm-badge adm-badge--success">
            <Database size={12} /> Read-Only MongoDB Logs
          </span>
          <button
            type="button"
            className="adm-btn adm-btn--secondary adm-btn--sm"
            onClick={loadLogs}
            disabled={loading}
          >
            <RefreshCw size={14} /> Refresh
          </button>
          <button
            type="button"
            className="adm-btn adm-btn--secondary adm-btn--sm"
            onClick={handleExport}
            disabled={logs.length === 0}
          >
            <Download size={14} /> Export CSV
          </button>
        </div>
      </header>

      <section className="adm-kpi-grid adm-kpi-grid--3">
        <StatCard label="Total Logged Events" value={summary.totalLogs} icon={Activity} subtitle="Immutable audit trail" />
        <StatCard label="Events Today" value={summary.todayLogs} icon={CalendarClock} tone="blue" subtitle="Current UTC day" />
        <StatCard label="Critical Events" value={summary.criticalLogs} icon={ShieldAlert} tone="danger" subtitle="RBAC, refunds, suspensions" />
      </section>

      <section className="adm-card adm-card--glass">
        <div className="adm-toolbar">
          <div className="adm-toolbar-group" style={{ flexWrap: 'wrap' }}>
            <div className="adm-toolbar-search">
              <Search size={16} />
              <input
                type="search"
                className="adm-input"
                placeholder="Search actor, resource ID, or description..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
            </div>

            <select
              className="adm-select"
              style={{ width: 'auto', minWidth: 145 }}
              value={resourceFilter}
              onChange={(e) => {
                setResourceFilter(e.target.value)
                setPage(1)
              }}
              aria-label="Filter by resource"
            >
              <option value="ALL">All Resources</option>
              {facets.resources.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>

            <select
              className="adm-select"
              style={{ width: 'auto', minWidth: 145 }}
              value={actionFilter}
              onChange={(e) => {
                setActionFilter(e.target.value)
                setPage(1)
              }}
              aria-label="Filter by action"
            >
              <option value="ALL">All Actions</option>
              {facets.actions.map((a) => (
                <option key={a} value={a}>
                  {a}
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

            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5 }}>
              <input
                type="checkbox"
                checked={criticalOnly}
                onChange={(e) => {
                  setCriticalOnly(e.target.checked)
                  setPage(1)
                }}
              />
              Critical Only
            </label>

            {hasFilters && (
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
              <div key={slot} className="adm-skeleton" style={{ height: 56 }} />
            ))}
          </div>
        ) : error ? (
          <div className="adm-empty-state">
            <span className="adm-empty-icon">
              <AlertTriangle size={24} />
            </span>
            <h3>Failed to load audit logs</h3>
            <p>{error}</p>
          </div>
        ) : logs.length === 0 ? (
          <div className="adm-empty-state">
            <span className="adm-empty-icon">
              <Activity size={24} />
            </span>
            <h3>No activity logs found</h3>
            <p>Administrative actions across catalog, orders, RBAC, and settings appear here.</p>
          </div>
        ) : (
          <>
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Actor</th>
                    <th>Action</th>
                    <th>Resource</th>
                    <th>Description</th>
                    <th style={{ textAlign: 'right' }}>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <tr key={log._id}>
                      <td style={{ fontSize: 12, color: '#64748b', whiteSpace: 'nowrap' }}>
                        {formatDateShort(log.timestamp)}
                      </td>
                      <td>
                        <strong style={{ display: 'block', fontSize: 13 }}>
                          {log.actorSnapshot?.name || 'System'}
                        </strong>
                        <span style={{ fontSize: 11.5, color: '#64748b' }}>
                          {log.actorSnapshot?.email || log.actorSnapshot?.role || '—'}
                        </span>
                      </td>
                      <td>
                        <span className={`adm-badge ${actionBadgeClass(log.action)}`}>{log.action}</span>
                        {log.isCritical && (
                          <span className="adm-badge adm-badge--danger" style={{ marginLeft: 4 }}>
                            CRITICAL
                          </span>
                        )}
                      </td>
                      <td>
                        <strong>{log.resource}</strong>
                      </td>
                      <td style={{ maxWidth: 340, fontSize: 12.5, color: '#334155' }}>
                        {log.description}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className="adm-icon-btn"
                          title="Inspect audit metadata"
                          onClick={() => setSelectedLog(log)}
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
                Page {pagination.page} of {pagination.totalPages} • {pagination.total} log records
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

      <AnimatePresence>
        {selectedLog && (
          <motion.div
            className="adm-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedLog(null)}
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
                <h3>
                  Audit Event: {selectedLog.action} • {selectedLog.resource}
                </h3>
                <button type="button" className="adm-icon-btn" onClick={() => setSelectedLog(null)}>
                  <X size={16} />
                </button>
              </div>
              <div className="adm-modal-body adm-form-stack">
                <p style={{ margin: 0, fontSize: 13.5 }}>{selectedLog.description}</p>
                <div className="adm-card" style={{ padding: 12, background: '#f8fafc', fontSize: 12.5 }}>
                  <div>
                    <strong>Actor:</strong> {selectedLog.actorSnapshot?.name} ({selectedLog.actorSnapshot?.email}) [{selectedLog.actorSnapshot?.role}]
                  </div>
                  <div>
                    <strong>Resource ID:</strong> {selectedLog.resourceId || '—'} • <strong>IP:</strong>{' '}
                    {selectedLog.ipAddress || '—'}
                  </div>
                </div>
                <div className="adm-form-grid-2">
                  <div className="adm-card" style={{ padding: 12 }}>
                    <strong style={{ display: 'block', fontSize: 12, marginBottom: 6 }}>Previous Values</strong>
                    <pre style={{ margin: 0, fontSize: 11.5, whiteSpace: 'pre-wrap' }}>
                      {selectedLog.previousValues
                        ? JSON.stringify(selectedLog.previousValues, null, 2)
                        : '—'}
                    </pre>
                  </div>
                  <div className="adm-card" style={{ padding: 12 }}>
                    <strong style={{ display: 'block', fontSize: 12, marginBottom: 6 }}>New Values</strong>
                    <pre style={{ margin: 0, fontSize: 11.5, whiteSpace: 'pre-wrap' }}>
                      {selectedLog.newValues ? JSON.stringify(selectedLog.newValues, null, 2) : '—'}
                    </pre>
                  </div>
                </div>
              </div>
              <div className="adm-modal-foot">
                <button
                  type="button"
                  className="adm-btn adm-btn--primary"
                  onClick={() => setSelectedLog(null)}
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

export default AdminActivityLogsPage
