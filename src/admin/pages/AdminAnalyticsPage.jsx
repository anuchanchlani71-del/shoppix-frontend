import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BarChart3,
  Database,
  IndianRupee,
  Layers,
  Percent,
  ShoppingBag,
  Star,
  Users,
} from 'lucide-react'
import { useAdminUI } from '../context/adminContexts'
import StatCard from '../components/StatCard'
import {
  CategoryValuationChart,
  PriceDistributionChart,
  SampleRevenueTrendChart,
  StockHealthDonut,
} from '../components/CatalogCharts'
import { extractApiError } from '../services/adminApi'
import {
  fetchAdminCustomerAnalytics,
  fetchAdminOperationsAnalytics,
  fetchAdminProductAnalytics,
  fetchAdminSalesAnalytics,
} from '../services/adminAnalyticsService'
import { computeCatalogAnalytics, formatCompactINR, formatINR } from '../utils/adminFormatters'

const PRESETS = [
  { id: 'today', label: 'Today' },
  { id: '7d', label: 'Last 7 Days' },
  { id: '30d', label: 'Last 30 Days' },
  { id: '90d', label: 'Last 90 Days' },
  { id: 'all', label: 'All Time' },
]

function AdminAnalyticsPage() {
  const { catalogSnapshot } = useAdminUI()
  const [preset, setPreset] = useState('30d')
  const [salesData, setSalesData] = useState(null)
  const [productAgg, setProductAgg] = useState(null)
  const [customerAgg, setCustomerAgg] = useState(null)
  const [opsAgg, setOpsAgg] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    Promise.all([
      fetchAdminSalesAnalytics({ preset }),
      fetchAdminProductAnalytics(),
      fetchAdminCustomerAnalytics({ preset }),
      fetchAdminOperationsAnalytics(),
    ])
      .then(([salesRes, prodRes, custRes, opsRes]) => {
        if (!active) return
        setSalesData(salesRes?.sales || null)
        setProductAgg(prodRes?.products || null)
        setCustomerAgg(custRes?.customers || null)
        setOpsAgg(opsRes?.operations || null)
        setError('')
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Unable to load MongoDB analytics aggregations.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [preset])

  const analytics = useMemo(
    () => computeCatalogAnalytics(catalogSnapshot.products, catalogSnapshot.categories),
    [catalogSnapshot.products, catalogSnapshot.categories]
  )

  return (
    <div>
      <header className="adm-page-head">
        <div>
          <span className="adm-eyebrow">
            <BarChart3 size={13} /> BUSINESS INTELLIGENCE
          </span>
          <h1 className="adm-page-title">Sales, Product & Customer Analytics</h1>
          <p className="adm-page-subtitle">
            Server-aggregated MongoDB metrics excluding cancelled orders, refunded payments, and pending payments where defined.
          </p>
        </div>
        <div className="adm-head-actions">
          <span className="adm-badge adm-badge--success">
            <Database size={12} /> Live Aggregation Pipelines
          </span>
          <select
            className="adm-select"
            style={{ width: 'auto', minWidth: 145 }}
            value={preset}
            onChange={(e) => setPreset(e.target.value)}
            aria-label="Analytics date preset"
          >
            {PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
          <Link to="/admin/products" className="adm-btn adm-btn--secondary">
            Browse Products
          </Link>
        </div>
      </header>

      {error && (
        <div className="adm-login-error" style={{ marginBottom: 18 }}>
          {error}
        </div>
      )}

      <section className="adm-kpi-grid adm-kpi-grid--4">
        <StatCard
          label="Retained Revenue"
          value={salesData?.summary?.revenue ?? 0}
          formatter={(v) => formatCompactINR(v)}
          icon={IndianRupee}
          tone="success"
          subtitle={`Collected Paid: ${formatINR(salesData?.summary?.collectedRevenue ?? 0)}`}
        />
        <StatCard
          label="Average Order Value"
          value={salesData?.summary?.averageOrderValue ?? 0}
          formatter={(v) => formatINR(v)}
          icon={ShoppingBag}
          subtitle={`${salesData?.summary?.nonCancelledOrders ?? 0} qualifying orders`}
        />
        <StatCard
          label="Repeat Customers"
          value={customerAgg?.repeatCustomers ?? 0}
          icon={Users}
          subtitle={`${customerAgg?.customersWithOrders ?? 0} buyers • ${customerAgg?.totalCustomers ?? 0} total`}
        />
        <StatCard
          label="Catalog Valuation"
          value={analytics.catalogInventoryValue}
          formatter={(v) => formatCompactINR(v)}
          icon={Layers}
          subtitle={`${analytics.totalProducts} SKUs • ${opsAgg?.reviews?.averageApprovedRating ?? 0} ★ reviews`}
        />
      </section>

      <section className="adm-dash-grid">
        <div className="adm-card adm-card--glass">
          <div className="adm-card-head">
            <div>
              <h2 className="adm-card-title">Revenue & Orders by Day</h2>
              <p className="adm-card-desc">Retained net sales across selected range ({preset})</p>
            </div>
          </div>
          {loading && !salesData ? (
            <div className="adm-skeleton" style={{ height: 180 }} />
          ) : !salesData?.revenueByDay?.length ? (
            <div className="adm-empty-state" style={{ padding: '28px 12px' }}>
              <p>No sales transactions recorded in this range yet.</p>
            </div>
          ) : (
            <SampleRevenueTrendChart series={salesData.revenueByDay} />
          )}
        </div>

        <div className="adm-card adm-card--glass">
          <div className="adm-card-head">
            <div>
              <h2 className="adm-card-title">Top-Selling Products (Snapshot Revenue)</h2>
              <p className="adm-card-desc">Aggregated from immutable order line-item snapshots</p>
            </div>
          </div>
          {!productAgg?.topSellingProducts?.length ? (
            <div className="adm-empty-state" style={{ padding: '28px 12px' }}>
              <p>No product sales recorded yet.</p>
            </div>
          ) : (
            <div className="adm-mini-list">
              {productAgg.topSellingProducts.slice(0, 6).map((item) => (
                <div key={String(item.productId)} className="adm-mini-row">
                  <div className="adm-mini-info">
                    <strong>{item.name}</strong>
                    <span>{item.unitsSold} unit(s) sold</span>
                  </div>
                  <strong style={{ color: '#2563eb' }}>{formatINR(item.productRevenue)}</strong>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="adm-dash-grid">
        <div className="adm-card adm-card--glass">
          <div className="adm-card-head">
            <div>
              <h2 className="adm-card-title">Valuation by Category</h2>
              <p className="adm-card-desc">Stock units × price aggregated per category</p>
            </div>
          </div>
          <CategoryValuationChart categories={analytics.categoryBreakdown} />
        </div>

        <div className="adm-card adm-card--glass">
          <div className="adm-card-head">
            <div>
              <h2 className="adm-card-title">Price Tier Distribution</h2>
              <p className="adm-card-desc">Active product spread across price brackets</p>
            </div>
          </div>
          <PriceDistributionChart
            buckets={analytics.priceBuckets}
            totalProducts={analytics.totalProducts}
          />
        </div>
      </section>

      <section className="adm-dash-grid adm-dash-grid--equal">
        <div className="adm-card">
          <div className="adm-card-head">
            <div>
              <h2 className="adm-card-title">Operations & Marketing Summary</h2>
              <p className="adm-card-desc">Returns, refunds, coupon discounts, and review health</p>
            </div>
          </div>
          <div className="adm-mini-list">
            <div className="adm-mini-row">
              <div className="adm-mini-info">
                <strong>Refunds Recorded</strong>
                <span>{opsAgg?.refundTotals?.processedRefunds ?? 0} settled return(s)</span>
              </div>
              <strong>{formatINR(opsAgg?.refundTotals?.totalRefundedAmount ?? 0)}</strong>
            </div>
            <div className="adm-mini-row">
              <div className="adm-mini-info">
                <strong>Coupon Discounts Granted</strong>
                <span>
                  <Percent size={12} style={{ verticalAlign: 'middle' }} />{' '}
                  {opsAgg?.coupons?.totalRedemptions ?? 0} coupon redemption(s)
                </span>
              </div>
              <strong>{formatINR(opsAgg?.coupons?.totalDiscountGranted ?? 0)}</strong>
            </div>
            <div className="adm-mini-row">
              <div className="adm-mini-info">
                <strong>Average Approved Review Rating</strong>
                <span>
                  <Star size={12} style={{ verticalAlign: 'middle' }} /> Moderated approved reviews only
                </span>
              </div>
              <strong>{Number(opsAgg?.reviews?.averageApprovedRating ?? 0).toFixed(1)} ★</strong>
            </div>
          </div>
        </div>

        <div className="adm-card">
          <div className="adm-card-head">
            <div>
              <h2 className="adm-card-title">Stock Health Distribution</h2>
              <p className="adm-card-desc">Current readiness across all active SKUs</p>
            </div>
          </div>
          <StockHealthDonut
            inStock={analytics.inStockHealthyCount}
            lowStock={analytics.lowStockCount}
            outOfStock={analytics.outOfStockCount}
          />
        </div>
      </section>

      <section className="adm-card">
        <div className="adm-card-head">
          <div>
            <h2 className="adm-card-title">Category Breakdown Matrix</h2>
            <p className="adm-card-desc">Complete per-category inventory and pricing overview</p>
          </div>
        </div>
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Category</th>
                <th>Status</th>
                <th>Products</th>
                <th>Total Units</th>
                <th>Avg Price</th>
                <th>Stock Value</th>
              </tr>
            </thead>
            <tbody>
              {analytics.categoryBreakdown.map((cat) => (
                <tr key={cat.id}>
                  <td style={{ fontWeight: 700 }}>{cat.name}</td>
                  <td>
                    <span
                      className={`adm-badge ${
                        cat.isActive ? 'adm-badge--success' : 'adm-badge--neutral'
                      }`}
                    >
                      {cat.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>{cat.productCount}</td>
                  <td>{cat.stockUnits.toLocaleString('en-IN')}</td>
                  <td>{formatINR(cat.avgPrice)}</td>
                  <td style={{ fontWeight: 750 }}>{formatINR(cat.inventoryValue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}

export default AdminAnalyticsPage
