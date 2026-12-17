import { Component, lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  Database,
  IndianRupee,
  Package,
  Plus,
  ShoppingBag,
  Sparkles,
  Users,
} from 'lucide-react'
import { useAdminAuth, useAdminUI } from '../context/adminContexts'
import StatCard from '../components/StatCard'
import {
  CategoryValuationChart,
  SampleRevenueTrendChart,
  StockHealthDonut,
} from '../components/CatalogCharts'
import { extractApiError } from '../services/adminApi'
import {
  fetchAdminOverviewAnalytics,
  fetchAdminSalesAnalytics,
} from '../services/adminAnalyticsService'
import {
  animateAdminCardsReveal,
  animateDashboardEntrance,
  attachAdminCardTilt,
  gsap,
} from '../utils/adminGsap'
import {
  computeCatalogAnalytics,
  formatCompactINR,
  formatDateShort,
  formatINR,
} from '../utils/adminFormatters'

const ShoppixBagScene = lazy(() => import('../components/three/ShoppixBagScene'))

class SceneFallbackBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }
  static getDerivedStateFromError() {
    return { hasError: true }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="adm-3d-fallback" aria-hidden="true">
          <div className="adm-3d-fallback-bag">
            <Package size={32} />
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

const DATE_PRESETS = [
  { id: 'today', label: 'Today' },
  { id: '7d', label: 'Last 7 Days' },
  { id: '30d', label: 'Last 30 Days' },
  { id: '90d', label: 'Last 90 Days' },
  { id: 'all', label: 'All Time' },
]

function AdminDashboardPage() {
  const navigate = useNavigate()
  const { admin } = useAdminAuth()
  const { catalogSnapshot, prefs } = useAdminUI()
  const pageRef = useRef(null)

  const [preset, setPreset] = useState('30d')
  const [overview, setOverview] = useState(null)
  const [recentOrders, setRecentOrders] = useState([])
  const [salesSeries, setSalesSeries] = useState([])
  const [analyticsLoading, setAnalyticsLoading] = useState(true)
  const [analyticsError, setAnalyticsError] = useState('')

  const catalogAnalytics = useMemo(
    () => computeCatalogAnalytics(catalogSnapshot.products, catalogSnapshot.categories),
    [catalogSnapshot.products, catalogSnapshot.categories]
  )

  useEffect(() => {
    let active = true
    Promise.all([
      fetchAdminOverviewAnalytics({ preset }),
      fetchAdminSalesAnalytics({ preset }),
    ])
      .then(([overviewRes, salesRes]) => {
        if (!active) return
        setOverview(overviewRes?.overview || null)
        setRecentOrders(Array.isArray(overviewRes?.recentOrders) ? overviewRes.recentOrders : [])
        setSalesSeries(Array.isArray(salesRes?.sales?.revenueByDay) ? salesRes.sales.revenueByDay : [])
        setAnalyticsError('')
      })
      .catch((err) => {
        if (active) setAnalyticsError(extractApiError(err, 'Unable to load dashboard analytics.'))
      })
      .finally(() => {
        if (active) setAnalyticsLoading(false)
      })
    return () => {
      active = false
    }
  }, [preset])

  useEffect(() => {
    if (catalogSnapshot.loading || !pageRef.current) return undefined

    const el = pageRef.current
    const ctx = gsap.context(() => {
      animateDashboardEntrance('.adm-welcome-banner', { y: 18, duration: 0.55 })
      animateAdminCardsReveal('.adm-stat-card', '.adm-kpi-grid', { stagger: 0.06 })
      animateAdminCardsReveal('.adm-dash-section', null, { y: 20, stagger: 0.08 })
    }, pageRef)

    const cleanupTilt = attachAdminCardTilt(el.querySelectorAll('.adm-stat-card'), {
      maxTilt: 4,
      liftY: -4,
      scale: 1.01,
    })

    return () => {
      cleanupTilt()
      ctx.revert()
    }
  }, [catalogSnapshot.loading])

  return (
    <div ref={pageRef}>
      {/* WELCOME HERO WITH 3D SHOPPIX BAG */}
      <section className="adm-welcome-banner">
        <div className="adm-welcome-copy">
          <span className="adm-eyebrow">
            <Sparkles size={13} /> LIVE STOREFRONT OVERVIEW
          </span>
          <h1>
            Welcome back, <span>{admin?.name?.split(' ')[0] || 'Admin'}</span>
          </h1>
          <p>
            Monitor live MongoDB revenue, order fulfillment, customer growth, product catalog health,
            and operational alerts across SHOPPIX in real time.
          </p>
          <div className="adm-welcome-actions">
            <motion.button
              type="button"
              className="adm-btn adm-btn--primary"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => navigate('/admin/products/add')}
            >
              <Plus size={16} /> Add New Product
            </motion.button>
            <motion.button
              type="button"
              className="adm-btn adm-btn--secondary"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => navigate('/admin/orders')}
            >
              Manage Orders <ArrowRight size={15} />
            </motion.button>
            <select
              className="adm-select"
              style={{ width: 'auto', minWidth: 140 }}
              value={preset}
              onChange={(e) => setPreset(e.target.value)}
              aria-label="Select dashboard analytics range"
            >
              {DATE_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="adm-welcome-3d">
          <SceneFallbackBoundary>
            <Suspense
              fallback={
                <div className="adm-3d-fallback" aria-hidden="true">
                  <div className="adm-3d-fallback-bag">
                    <Package size={32} />
                  </div>
                </div>
              }
            >
              <ShoppixBagScene variant="dashboard" enabled={prefs.enable3D} />
            </Suspense>
          </SceneFallbackBoundary>
        </div>
      </section>

      {analyticsError && (
        <div className="adm-login-error" style={{ marginBottom: 18 }}>
          {analyticsError}
        </div>
      )}

      {/* LIVE BUSINESS & CATALOG KPI GRID */}
      {analyticsLoading && !overview ? (
        <div className="adm-kpi-grid">
          {[0, 1, 2, 3, 4, 5].map((slot) => (
            <div key={slot} className="adm-skeleton" style={{ height: 142 }} />
          ))}
        </div>
      ) : (
        <section className="adm-kpi-grid" aria-label="Storefront key performance indicators">
          <StatCard
            label="Retained Revenue"
            value={overview?.totalRevenue ?? 0}
            formatter={(v) => formatCompactINR(v)}
            icon={IndianRupee}
            tone="success"
            subtitle={`Collected: ${formatINR(overview?.collectedRevenue ?? 0)}`}
            badge={<span className="adm-badge adm-badge--success"><Database size={11} /> Live DB</span>}
          />
          <StatCard
            label="Total Orders"
            value={overview?.totalOrders ?? 0}
            icon={ShoppingBag}
            subtitle={`${overview?.pendingOrders ?? 0} pending • ${overview?.deliveredOrders ?? 0} delivered`}
          />
          <StatCard
            label="Total Customers"
            value={overview?.totalCustomers ?? 0}
            icon={Users}
            subtitle={`${overview?.newCustomers ?? 0} new in selected range`}
          />
          <StatCard
            label="Active Products"
            value={overview?.activeProducts ?? catalogAnalytics.activeProductsCount}
            icon={Package}
            subtitle={`${overview?.inactiveProducts ?? catalogAnalytics.inactiveProductsCount} inactive SKUs`}
          />
          <StatCard
            label="Low / Out of Stock"
            value={(overview?.lowStockProducts ?? 0) + (overview?.outOfStockProducts ?? 0)}
            icon={AlertTriangle}
            tone={(overview?.outOfStockProducts ?? 0) > 0 ? 'danger' : 'warning'}
            subtitle={`${overview?.outOfStockProducts ?? 0} out • ${overview?.lowStockProducts ?? 0} ≤ ${overview?.lowStockThreshold ?? 10}`}
          />
          <StatCard
            label="Returns & Coupons"
            value={overview?.pendingReturns ?? 0}
            icon={Boxes}
            subtitle={`${overview?.activeCoupons ?? 0} active coupons • AOV ${formatINR(overview?.averageOrderValue ?? 0)}`}
          />
        </section>
      )}

      {/* LIVE REVENUE TREND & RECENT ORDERS */}
      <section className="adm-dash-grid adm-dash-section">
        <div className="adm-card adm-card--glass">
          <div className="adm-card-head">
            <div>
              <h2 className="adm-card-title">Live Revenue Trend</h2>
              <p className="adm-card-desc">
                Daily retained revenue excluding cancelled & refunded orders ({preset})
              </p>
            </div>
            <Link to="/admin/analytics" className="adm-btn adm-btn--secondary adm-btn--sm">
              Deep Analytics
            </Link>
          </div>
          {salesSeries.length === 0 ? (
            <div className="adm-empty-state" style={{ padding: '32px 16px' }}>
              <p>No order revenue recorded in this date window yet.</p>
            </div>
          ) : (
            <SampleRevenueTrendChart series={salesSeries} />
          )}
        </div>

        <div className="adm-card adm-card--glass">
          <div className="adm-card-head">
            <div>
              <h2 className="adm-card-title">Recent Live Orders</h2>
              <p className="adm-card-desc">Latest customer orders persisted in MongoDB</p>
            </div>
            <Link to="/admin/orders" className="adm-btn adm-btn--secondary adm-btn--sm">
              Manage Orders
            </Link>
          </div>
          {recentOrders.length === 0 ? (
            <div className="adm-empty-state" style={{ padding: '32px 16px' }}>
              <p>No customer orders placed yet.</p>
            </div>
          ) : (
            <div className="adm-mini-list">
              {recentOrders.map((ord) => (
                <Link
                  key={ord._id}
                  to="/admin/orders"
                  className="adm-mini-row"
                  style={{ textDecoration: 'none' }}
                >
                  <div className="adm-mini-info">
                    <strong>
                      {ord.orderNumber || String(ord._id).slice(-8)} •{' '}
                      {ord.customerSnapshot?.name || 'Customer'}
                    </strong>
                    <span>
                      {(ord.items || []).length} item(s) • {ord.paymentMethod} •{' '}
                      {formatINR(ord.totalAmount)}
                    </span>
                  </div>
                  <span
                    className={`adm-badge ${
                      ord.orderStatus === 'DELIVERED'
                        ? 'adm-badge--success'
                        : ord.orderStatus === 'CANCELLED'
                          ? 'adm-badge--danger'
                          : ['PENDING', 'PLACED'].includes(ord.orderStatus)
                            ? 'adm-badge--warning'
                            : 'adm-badge--blue'
                    }`}
                  >
                    {ord.orderStatus}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* CATALOG ANALYTICS CHARTS */}
      <section className="adm-dash-grid adm-dash-section">
        <div className="adm-card adm-card--glass">
          <div className="adm-card-head">
            <div>
              <h2 className="adm-card-title">Category Inventory Valuation</h2>
              <p className="adm-card-desc">
                Computed directly from live product stock × unit price per category
              </p>
            </div>
          </div>
          <CategoryValuationChart categories={catalogAnalytics.categoryBreakdown} />
        </div>

        <div className="adm-card adm-card--glass">
          <div className="adm-card-head">
            <div>
              <h2 className="adm-card-title">Inventory Stock Health</h2>
              <p className="adm-card-desc">Breakdown of active SKU stock thresholds</p>
            </div>
            <Link to="/admin/inventory" className="adm-btn adm-btn--secondary adm-btn--sm">
              Restock
            </Link>
          </div>
          <StockHealthDonut
            inStock={catalogAnalytics.inStockHealthyCount}
            lowStock={catalogAnalytics.lowStockCount}
            outOfStock={catalogAnalytics.outOfStockCount}
          />
        </div>
      </section>

      {/* RECENT PRODUCTS & LOW STOCK ALERTS */}
      <section className="adm-dash-grid adm-dash-section">
        <div className="adm-card">
          <div className="adm-card-head">
            <div>
              <h2 className="adm-card-title">Recently Added Products</h2>
              <p className="adm-card-desc">Latest active catalog listings</p>
            </div>
            <Link to="/admin/products" className="adm-btn adm-btn--secondary adm-btn--sm">
              All Products
            </Link>
          </div>

          {catalogAnalytics.recentProducts.length === 0 ? (
            <div className="adm-empty-state">
              <p>No products found in the database.</p>
            </div>
          ) : (
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th>Price</th>
                    <th>Stock</th>
                    <th>Added</th>
                  </tr>
                </thead>
                <tbody>
                  {catalogAnalytics.recentProducts.map((product) => {
                    const stock = Number(product.stock) || 0
                    return (
                      <tr
                        key={product._id}
                        tabIndex={0}
                        style={{ cursor: 'pointer' }}
                        onClick={() => navigate(`/admin/products/edit/${product._id}`)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            navigate(`/admin/products/edit/${product._id}`)
                          }
                        }}
                      >
                        <td>
                          <div className="adm-product-cell">
                            <img src={product.image} alt={product.name} />
                            <div>
                              <strong>{product.name}</strong>
                              <span>{product.isFeatured ? 'Featured' : 'Standard'}</span>
                            </div>
                          </div>
                        </td>
                        <td>{product.category}</td>
                        <td style={{ fontWeight: 700 }}>{formatINR(product.price)}</td>
                        <td>
                          <span
                            className={`adm-badge ${
                              stock === 0
                                ? 'adm-badge--danger'
                                : stock <= 10
                                  ? 'adm-badge--warning'
                                  : 'adm-badge--success'
                            }`}
                          >
                            {stock === 0 ? 'Out of Stock' : `${stock} units`}
                          </span>
                        </td>
                        <td style={{ color: '#64748b', fontSize: 12.5 }}>
                          {formatDateShort(product.createdAt)}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="adm-card">
          <div className="adm-card-head">
            <div>
              <h2 className="adm-card-title">Restock Attention Required</h2>
              <p className="adm-card-desc">
                Products with {overview?.lowStockThreshold ?? 10} or fewer units in stock
              </p>
            </div>
            <Link to="/admin/inventory" className="adm-btn adm-btn--ghost adm-btn--sm">
              View All
            </Link>
          </div>

          {catalogAnalytics.stockAlerts.length === 0 ? (
            <div className="adm-empty-state" style={{ padding: '26px 12px' }}>
              <p>Every active product currently has healthy stock levels.</p>
            </div>
          ) : (
            <div className="adm-mini-list">
              {catalogAnalytics.stockAlerts.map((item) => {
                const stock = Number(item.stock) || 0
                return (
                  <div
                    key={item._id}
                    className="adm-mini-row"
                    role="button"
                    tabIndex={0}
                    style={{ cursor: 'pointer' }}
                    onClick={() => navigate(`/admin/products/edit/${item._id}`)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        navigate(`/admin/products/edit/${item._id}`)
                      }
                    }}
                  >
                    <div className="adm-mini-row-left">
                      <img className="adm-mini-thumb" src={item.image} alt={item.name} />
                      <div className="adm-mini-info">
                        <strong>{item.name}</strong>
                        <span>
                          {item.category} • {formatINR(item.price)}
                        </span>
                      </div>
                    </div>
                    <span
                      className={`adm-badge ${
                        stock === 0 ? 'adm-badge--danger' : 'adm-badge--warning'
                      }`}
                    >
                      {stock === 0 ? '0 left' : `${stock} left`}
                    </span>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  )
}

export default AdminDashboardPage
