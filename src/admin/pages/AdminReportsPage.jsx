import { useMemo, useState } from 'react'
import {
  Boxes,
  Download,
  FileBarChart2,
  IndianRupee,
  Package,
  ShoppingBag,
  Ticket,
  Users,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { useAdminUI } from '../context/adminContexts'
import StatCard from '../components/StatCard'
import SampleDataBanner from '../components/SampleDataBanner'
import { SampleRevenueTrendChart } from '../components/CatalogCharts'
import {
  SAMPLE_COUPONS,
  SAMPLE_CUSTOMER_ACQUISITION,
  SAMPLE_ORDERS,
  SAMPLE_REVENUE_SERIES,
  SAMPLE_TOP_SELLING_PRODUCTS,
} from '../data/adminSampleData'
import { computeCatalogAnalytics, exportRowsToCsv, formatINR } from '../utils/adminFormatters'

const DATE_RANGES = [
  { id: '7d', label: 'Last 7 Days', scale: 0.25 },
  { id: '30d', label: 'Last 30 Days', scale: 0.55 },
  { id: '90d', label: 'Last 90 Days', scale: 0.8 },
  { id: '2026', label: 'Full Year 2026', scale: 1 },
]

const REPORT_TABS = [
  { id: 'sales', label: 'Sales & Revenue', icon: IndianRupee },
  { id: 'orders', label: 'Orders & Status', icon: ShoppingBag },
  { id: 'products', label: 'Product Performance', icon: Package },
  { id: 'inventory', label: 'Inventory & Low Stock', icon: Boxes },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'coupons', label: 'Coupons & Discounts', icon: Ticket },
]

function AdminReportsPage() {
  const { catalogSnapshot } = useAdminUI()
  const [activeTab, setActiveTab] = useState('sales')
  const [dateRange, setDateRange] = useState('2026')

  const rangeMeta = DATE_RANGES.find((r) => r.id === dateRange) || DATE_RANGES[3]

  const scaledRevenueSeries = useMemo(
    () =>
      SAMPLE_REVENUE_SERIES.map((pt) => ({
        ...pt,
        revenue: Math.round(pt.revenue * rangeMeta.scale),
        orders: Math.max(1, Math.round(pt.orders * rangeMeta.scale)),
      })),
    [rangeMeta.scale]
  )

  const totalSampleRevenue = useMemo(
    () => scaledRevenueSeries.reduce((acc, s) => acc + s.revenue, 0),
    [scaledRevenueSeries]
  )

  const totalSampleOrders = useMemo(
    () => scaledRevenueSeries.reduce((acc, s) => acc + s.orders, 0),
    [scaledRevenueSeries]
  )

  const orderStatusBreakdown = useMemo(() => {
    const counts = { PENDING: 0, CONFIRMED: 0, SHIPPED: 0, DELIVERED: 0, CANCELLED: 0 }
    SAMPLE_ORDERS.forEach((o) => {
      counts[o.orderStatus] = (counts[o.orderStatus] || 0) + 1
    })
    return Object.entries(counts).map(([status, count]) => ({
      status,
      count,
      share: `${Math.round((count / Math.max(1, SAMPLE_ORDERS.length)) * 100)}%`,
    }))
  }, [])

  const catalogAnalytics = useMemo(
    () => computeCatalogAnalytics(catalogSnapshot.products, catalogSnapshot.categories),
    [catalogSnapshot.products, catalogSnapshot.categories]
  )

  const lowStockRows = useMemo(
    () =>
      [...catalogSnapshot.products]
        .filter((p) => Number(p.stock) <= 15)
        .sort((a, b) => Number(a.stock) - Number(b.stock)),
    [catalogSnapshot.products]
  )

  const handleExportCSV = () => {
    let headers
    let rows

    if (activeTab === 'sales') {
      headers = ['Month', 'Sample Revenue (INR)', 'Sample Orders']
      rows = scaledRevenueSeries.map((r) => [r.label, r.revenue, r.orders])
    } else if (activeTab === 'orders') {
      headers = ['Order Status', 'Sample Count', 'Share']
      rows = orderStatusBreakdown.map((r) => [r.status, r.count, r.share])
    } else if (activeTab === 'products') {
      headers = ['Product', 'Category', 'Sample Units Sold', 'Sample Revenue (INR)', 'Rating']
      rows = SAMPLE_TOP_SELLING_PRODUCTS.map((p) => [
        p.name,
        p.category,
        p.unitsSold,
        p.revenue,
        p.rating,
      ])
    } else if (activeTab === 'inventory') {
      headers = ['Product', 'Category', 'Live Price (INR)', 'Live Stock Units']
      rows = lowStockRows.map((p) => [p.name, p.category, p.price, p.stock])
    } else if (activeTab === 'customers') {
      headers = ['Period', 'New Customers', 'Repeat Customers', 'Conversion Rate', 'Avg Order Value']
      rows = SAMPLE_CUSTOMER_ACQUISITION.map((c) => [
        c.period,
        c.newCustomers,
        c.repeatCustomers,
        c.conversionRate,
        c.avgOrderValue,
      ])
    } else {
      headers = ['Code', 'Type', 'Value', 'Used Count', 'Max Uses', 'Active']
      rows = SAMPLE_COUPONS.map((c) => [
        c.code,
        c.discountType,
        c.discountValue,
        c.usedCount,
        c.maxUses,
        c.isActive ? 'Yes' : 'No',
      ])
    }

    exportRowsToCsv(`shoppix-${activeTab}-report-${dateRange}.csv`, headers, rows)
    toast.success(`Exported ${activeTab} CSV (${rangeMeta.label})`)
  }

  return (
    <div>
      <header className="adm-page-head">
        <div>
          <span className="adm-eyebrow">
            <FileBarChart2 size={13} /> BUSINESS REPORTS
          </span>
          <h1 className="adm-page-title">Reports & Exports</h1>
          <p className="adm-page-subtitle">
            Inspect sales, order fulfillment, product velocity, inventory risk, customer retention, and coupon reports.
          </p>
        </div>

        <div className="adm-head-actions">
          <select
            className="adm-select"
            style={{ width: 'auto', minWidth: 165 }}
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            aria-label="Report date range"
          >
            {DATE_RANGES.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </select>

          <button type="button" className="adm-btn adm-btn--primary" onClick={handleExportCSV}>
            <Download size={16} /> Export CSV
          </button>
        </div>
      </header>

      <SampleDataBanner
        title="Reports Dashboard — Sample & Live Hybrid View"
        badgeText="Sample UI Mode"
        description="Sales, orders, customer acquisition, top-selling velocity, and coupon metrics use frontend sample data. The Inventory & Low Stock report uses live MongoDB catalog quantities."
      />

      <div className="adm-tabs" role="tablist" aria-label="Report categories">
        {REPORT_TABS.map((tab) => {
          const Icon = tab.icon
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              className={`adm-tab-btn ${activeTab === tab.id ? 'is-active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <Icon size={15} /> {tab.label}
            </button>
          )
        })}
      </div>

      {/* TAB: SALES & REVENUE */}
      {activeTab === 'sales' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <section className="adm-kpi-grid">
            <StatCard
              label={`Sample Revenue (${rangeMeta.label})`}
              value={totalSampleRevenue}
              formatter={(v) => formatINR(v)}
              icon={IndianRupee}
              badge={<span className="adm-badge adm-badge--warning">Sample Data</span>}
            />
            <StatCard
              label="Sample Orders Volume"
              value={totalSampleOrders}
              icon={ShoppingBag}
              subtitle="Across selected range"
            />
            <StatCard
              label="Avg Order Value (Sample)"
              value={Math.round(totalSampleRevenue / Math.max(1, totalSampleOrders))}
              formatter={(v) => formatINR(v)}
              icon={FileBarChart2}
              tone="success"
              subtitle="Per order average"
            />
          </section>

          <section className="adm-card adm-card--glass">
            <div className="adm-card-head">
              <div>
                <h2 className="adm-card-title">Revenue Trend ({rangeMeta.label})</h2>
                <p className="adm-card-desc">Sample monthly revenue curve</p>
              </div>
              <span className="adm-badge adm-badge--warning">Sample Data</span>
            </div>
            <SampleRevenueTrendChart series={scaledRevenueSeries} />
          </section>
        </div>
      )}

      {/* TAB: ORDERS & STATUS */}
      {activeTab === 'orders' && (
        <section className="adm-card adm-card--glass">
          <div className="adm-card-head">
            <div>
              <h2 className="adm-card-title">Order Status Breakdown (Sample)</h2>
              <p className="adm-card-desc">Distribution across fulfillment pipeline stages</p>
            </div>
            <span className="adm-badge adm-badge--warning">Sample Data</span>
          </div>
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Status</th>
                  <th>Sample Orders</th>
                  <th>Share</th>
                </tr>
              </thead>
              <tbody>
                {orderStatusBreakdown.map((row) => (
                  <tr key={row.status}>
                    <td>
                      <span className="adm-badge adm-badge--blue">{row.status}</span>
                    </td>
                    <td style={{ fontWeight: 750 }}>{row.count}</td>
                    <td>{row.share}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB: PRODUCT PERFORMANCE */}
      {activeTab === 'products' && (
        <section className="adm-card adm-card--glass">
          <div className="adm-card-head">
            <div>
              <h2 className="adm-card-title">Top-Selling Products (Sample)</h2>
              <p className="adm-card-desc">Sample units sold and revenue contribution by SKU</p>
            </div>
            <span className="adm-badge adm-badge--warning">Sample Data</span>
          </div>
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Units Sold</th>
                  <th>Sample Revenue</th>
                  <th>Rating</th>
                </tr>
              </thead>
              <tbody>
                {SAMPLE_TOP_SELLING_PRODUCTS.map((p) => (
                  <tr key={p.id}>
                    <td style={{ fontWeight: 750 }}>{p.name}</td>
                    <td>
                      <span className="adm-badge adm-badge--blue">{p.category}</span>
                    </td>
                    <td>{p.unitsSold}</td>
                    <td style={{ fontWeight: 750 }}>{formatINR(p.revenue)}</td>
                    <td>{p.rating} ★</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB: INVENTORY & LOW STOCK (LIVE DB) */}
      {activeTab === 'inventory' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <section className="adm-kpi-grid">
            <StatCard
              label="Total Active SKUs"
              value={catalogAnalytics.totalProducts}
              icon={Package}
              badge={<span className="adm-badge adm-badge--success">Live DB</span>}
            />
            <StatCard
              label="Low Stock (1–10)"
              value={catalogAnalytics.lowStockCount}
              icon={Boxes}
              tone="warning"
              subtitle="Live threshold count"
            />
            <StatCard
              label="Out of Stock (0)"
              value={catalogAnalytics.outOfStockCount}
              icon={Boxes}
              tone={catalogAnalytics.outOfStockCount > 0 ? 'danger' : 'success'}
              subtitle="Requires immediate restock"
            />
          </section>

          <section className="adm-card adm-card--glass">
            <div className="adm-card-head">
              <div>
                <h2 className="adm-card-title">Low & Critical Stock Report (≤15 units)</h2>
                <p className="adm-card-desc">Live stock quantities from MongoDB catalog</p>
              </div>
              <span className="adm-badge adm-badge--success">Live DB</span>
            </div>
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th>Price</th>
                    <th>Stock</th>
                  </tr>
                </thead>
                <tbody>
                  {lowStockRows.map((p) => (
                    <tr key={p._id}>
                      <td style={{ fontWeight: 700 }}>{p.name}</td>
                      <td>{p.category}</td>
                      <td>{formatINR(p.price)}</td>
                      <td>
                        <span
                          className={`adm-badge ${
                            Number(p.stock) === 0
                              ? 'adm-badge--danger'
                              : Number(p.stock) <= 10
                                ? 'adm-badge--warning'
                                : 'adm-badge--blue'
                          }`}
                        >
                          {p.stock} units
                        </span>
                      </td>
                    </tr>
                  ))}
                  {lowStockRows.length === 0 && (
                    <tr>
                      <td colSpan={4} style={{ textAlign: 'center', padding: 28, color: '#64748b' }}>
                        All active catalog products currently have more than 15 units in stock.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB: CUSTOMERS */}
      {activeTab === 'customers' && (
        <section className="adm-card adm-card--glass">
          <div className="adm-card-head">
            <div>
              <h2 className="adm-card-title">Customer Acquisition & Repeat Retention (Sample)</h2>
              <p className="adm-card-desc">Monthly new vs repeat shopper cohort overview</p>
            </div>
            <span className="adm-badge adm-badge--warning">Sample Data</span>
          </div>
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Period</th>
                  <th>New Customers</th>
                  <th>Repeat Customers</th>
                  <th>Conversion Rate</th>
                  <th>Avg Order Value</th>
                </tr>
              </thead>
              <tbody>
                {SAMPLE_CUSTOMER_ACQUISITION.map((c) => (
                  <tr key={c.period}>
                    <td style={{ fontWeight: 700 }}>{c.period}</td>
                    <td>{c.newCustomers}</td>
                    <td>{c.repeatCustomers}</td>
                    <td>
                      <span className="adm-badge adm-badge--success">{c.conversionRate}</span>
                    </td>
                    <td style={{ fontWeight: 750 }}>{formatINR(c.avgOrderValue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB: COUPONS */}
      {activeTab === 'coupons' && (
        <section className="adm-card adm-card--glass">
          <div className="adm-card-head">
            <div>
              <h2 className="adm-card-title">Coupon Usage & Discount Performance (Sample)</h2>
              <p className="adm-card-desc">Redemption ratios across promotional campaigns</p>
            </div>
            <span className="adm-badge adm-badge--warning">Sample Data</span>
          </div>
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Discount</th>
                  <th>Min Order</th>
                  <th>Redemptions</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {SAMPLE_COUPONS.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <span className="adm-code-pill">{c.code}</span>
                    </td>
                    <td style={{ fontWeight: 700 }}>
                      {c.discountType === 'PERCENT'
                        ? `${c.discountValue}%`
                        : formatINR(c.discountValue)}
                    </td>
                    <td>{formatINR(c.minOrderValue)}</td>
                    <td>
                      {c.usedCount} / {c.maxUses}
                    </td>
                    <td>
                      <span
                        className={`adm-badge ${
                          c.isActive ? 'adm-badge--success' : 'adm-badge--neutral'
                        }`}
                      >
                        {c.isActive ? 'Active' : 'Paused'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  )
}

export default AdminReportsPage
