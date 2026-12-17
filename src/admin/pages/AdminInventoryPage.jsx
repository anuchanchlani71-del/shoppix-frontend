import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, Boxes, Check, PackageCheck, Search } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAdminUI } from '../context/adminContexts'
import { updateAdminProduct } from '../services/adminProductService'
import { extractApiError } from '../services/adminApi'
import StatCard from '../components/StatCard'
import { formatINR } from '../utils/adminFormatters'

function AdminInventoryPage() {
  const { catalogSnapshot, refreshCatalogSnapshot } = useAdminUI()
  const [filterTab, setFilterTab] = useState('all')
  const [search, setSearch] = useState('')
  const [draftStock, setDraftStock] = useState({})
  const [savingId, setSavingId] = useState('')

  const counts = useMemo(() => {
    const out = catalogSnapshot.products.filter((p) => Number(p.stock) === 0).length
    const low = catalogSnapshot.products.filter((p) => {
      const s = Number(p.stock)
      return s > 0 && s <= 10
    }).length
    const healthy = catalogSnapshot.products.filter((p) => Number(p.stock) > 10).length
    const totalUnits = catalogSnapshot.products.reduce((acc, p) => acc + (Number(p.stock) || 0), 0)
    return { out, low, healthy, totalUnits, all: catalogSnapshot.products.length }
  }, [catalogSnapshot.products])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return catalogSnapshot.products
      .filter((p) => {
        const s = Number(p.stock) || 0
        if (filterTab === 'out' && s !== 0) return false
        if (filterTab === 'low' && (s === 0 || s > 10)) return false
        if (filterTab === 'healthy' && s <= 10) return false
        if (q && !p.name?.toLowerCase().includes(q) && !p.category?.toLowerCase().includes(q)) {
          return false
        }
        return true
      })
      .sort((a, b) => Number(a.stock) - Number(b.stock))
  }, [catalogSnapshot.products, filterTab, search])

  const handleSaveStock = async (product) => {
    const raw = draftStock[product._id]
    if (raw === undefined) return
    const nextStock = Number(raw)
    if (!Number.isInteger(nextStock) || nextStock < 0) {
      toast.error('Stock must be a non-negative integer')
      return
    }
    setSavingId(product._id)
    try {
      await updateAdminProduct(product._id, { stock: nextStock })
      toast.success(`Updated stock for "${product.name}" to ${nextStock}`)
      setDraftStock((prev) => {
        const copy = { ...prev }
        delete copy[product._id]
        return copy
      })
      await refreshCatalogSnapshot()
    } catch (err) {
      toast.error(extractApiError(err, 'Unable to update stock.'))
    } finally {
      setSavingId('')
    }
  }

  return (
    <div>
      <header className="adm-page-head">
        <div>
          <span className="adm-eyebrow">
            <Boxes size={13} /> STOCK CONTROL
          </span>
          <h1 className="adm-page-title">Inventory Management</h1>
          <p className="adm-page-subtitle">
            Monitor stock thresholds and apply instant quantity updates directly via{' '}
            <span className="adm-code-pill">PUT /api/products/:id</span>.
          </p>
        </div>
      </header>

      <section className="adm-kpi-grid">
        <StatCard
          label="Total Stock Units"
          value={counts.totalUnits}
          icon={Boxes}
          subtitle={`Across ${counts.all} active products`}
        />
        <StatCard
          label="Healthy SKUs (>10)"
          value={counts.healthy}
          icon={PackageCheck}
          tone="success"
          subtitle="Ready for immediate dispatch"
        />
        <StatCard
          label="Needs Attention (≤10)"
          value={counts.out + counts.low}
          icon={AlertTriangle}
          tone={counts.out > 0 ? 'danger' : 'warning'}
          subtitle={`${counts.out} out of stock • ${counts.low} low stock`}
        />
      </section>

      <section className="adm-card adm-card--glass">
        <div className="adm-toolbar">
          <div className="adm-toolbar-group">
            {[
              { id: 'all', label: `All (${counts.all})` },
              { id: 'out', label: `Out of Stock (${counts.out})` },
              { id: 'low', label: `Low Stock (${counts.low})` },
              { id: 'healthy', label: `Healthy (${counts.healthy})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`adm-btn adm-btn--sm ${
                  filterTab === tab.id ? 'adm-btn--primary' : 'adm-btn--secondary'
                }`}
                onClick={() => setFilterTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="adm-toolbar-search">
            <Search size={16} />
            <input
              type="search"
              className="adm-input"
              placeholder="Filter inventory..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Unit Price</th>
                <th>Status</th>
                <th>Stock Value</th>
                <th>Adjust Stock</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((product) => {
                const stock = Number(product.stock) || 0
                const currentVal =
                  draftStock[product._id] !== undefined ? draftStock[product._id] : String(stock)
                const isDirty =
                  draftStock[product._id] !== undefined && Number(draftStock[product._id]) !== stock

                return (
                  <tr key={product._id}>
                    <td>
                      <div className="adm-product-cell">
                        <img src={product.image} alt={product.name} />
                        <div>
                          <Link
                            to={`/admin/products/edit/${product._id}`}
                            style={{ textDecoration: 'none', color: '#172554', fontWeight: 700 }}
                          >
                            {product.name}
                          </Link>
                          <span>SKU ID: {product._id.slice(-6)}</span>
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
                        {stock === 0 ? 'Out of Stock' : stock <= 10 ? 'Low Stock' : 'In Stock'}
                      </span>
                    </td>
                    <td style={{ fontWeight: 700 }}>{formatINR(stock * (Number(product.price) || 0))}</td>
                    <td>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                        <input
                          type="number"
                          min="0"
                          step="1"
                          className="adm-input"
                          style={{ width: 92, minHeight: 36, padding: '6px 10px' }}
                          value={currentVal}
                          onChange={(e) =>
                            setDraftStock((prev) => ({
                              ...prev,
                              [product._id]: e.target.value,
                            }))
                          }
                        />
                        <button
                          type="button"
                          className="adm-btn adm-btn--primary adm-btn--sm"
                          disabled={!isDirty || savingId === product._id}
                          onClick={() => handleSaveStock(product)}
                        >
                          <Check size={14} />
                          {savingId === product._id ? 'Saving' : 'Save'}
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 32, color: '#64748b' }}>
                    No inventory items match the selected filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}

export default AdminInventoryPage
