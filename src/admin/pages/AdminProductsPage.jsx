import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ChevronLeft,
  ChevronRight,
  Edit3,
  Package,
  Plus,
  Search,
  Star,
  Trash2,
} from 'lucide-react'
import toast from 'react-hot-toast'
import {
  deleteAdminProduct,
  fetchAdminProducts,
  updateAdminProduct,
} from '../services/adminProductService'
import { extractApiError } from '../services/adminApi'
import { useAdminUI } from '../context/adminContexts'
import ConfirmModal from '../components/ConfirmModal'
import { formatDateShort, formatINR } from '../utils/adminFormatters'

function AdminProductsPage() {
  const navigate = useNavigate()
  const { catalogSnapshot, refreshCatalogSnapshot } = useAdminUI()

  const [products, setProducts] = useState([])
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  })
  const [totalProducts, setTotalProducts] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [filters, setFilters] = useState({
    q: '',
    category: '',
    inStock: '',
    featured: '',
    sort: 'newest',
    page: 1,
  })
  const [searchInput, setSearchInput] = useState('')

  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [togglingId, setTogglingId] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((prev) => (prev.q === searchInput ? prev : { ...prev, q: searchInput, page: 1 }))
    }, 280)
    return () => clearTimeout(timer)
  }, [searchInput])

  const loadProducts = useCallback(async () => {
    try {
      const data = await fetchAdminProducts({
        q: filters.q,
        category: filters.category,
        inStock: filters.inStock,
        featured: filters.featured,
        sort: filters.sort,
        page: filters.page,
        limit: 10,
      })
      setProducts(Array.isArray(data?.products) ? data.products : [])
      setTotalProducts(Number(data?.totalProducts) || 0)
      setError('')
      if (data?.pagination) {
        setPagination(data.pagination)
      }
    } catch (err) {
      setError(extractApiError(err, 'Unable to load products.'))
    } finally {
      setLoading(false)
    }
  }, [filters])

  useEffect(() => {
    let active = true
    fetchAdminProducts({
      q: filters.q,
      category: filters.category,
      inStock: filters.inStock,
      featured: filters.featured,
      sort: filters.sort,
      page: filters.page,
      limit: 10,
    })
      .then((data) => {
        if (!active) return
        setProducts(Array.isArray(data?.products) ? data.products : [])
        setTotalProducts(Number(data?.totalProducts) || 0)
        setError('')
        if (data?.pagination) {
          setPagination(data.pagination)
        }
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Unable to load products.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [filters])

  const handleToggleFeatured = async (product) => {
    setTogglingId(product._id)
    try {
      await updateAdminProduct(product._id, { isFeatured: !product.isFeatured })
      toast.success(
        !product.isFeatured
          ? `${product.name} marked as featured`
          : `${product.name} removed from featured`
      )
      await Promise.all([loadProducts(), refreshCatalogSnapshot()])
    } catch (err) {
      toast.error(extractApiError(err, 'Unable to update product.'))
    } finally {
      setTogglingId('')
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await deleteAdminProduct(deleteTarget._id)
      toast.success(`"${deleteTarget.name}" deleted`)
      setDeleteTarget(null)
      await Promise.all([loadProducts(), refreshCatalogSnapshot()])
    } catch (err) {
      toast.error(extractApiError(err, 'Unable to delete product.'))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div>
      <header className="adm-page-head">
        <div>
          <span className="adm-eyebrow">
            <Package size={13} /> CATALOG MANAGEMENT
          </span>
          <h1 className="adm-page-title">Products ({totalProducts})</h1>
          <p className="adm-page-subtitle">
            Search, filter, feature, edit, and manage active SHOPPIX products.
          </p>
        </div>

        <div className="adm-head-actions">
          <motion.button
            type="button"
            className="adm-btn adm-btn--primary"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => navigate('/admin/products/add')}
          >
            <Plus size={16} /> Add Product
          </motion.button>
        </div>
      </header>

      <section className="adm-card adm-card--glass">
        <div className="adm-toolbar">
          <div className="adm-toolbar-group">
            <div className="adm-toolbar-search">
              <Search size={16} />
              <input
                type="search"
                className="adm-input"
                placeholder="Search by product name or description..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
            </div>

            <select
              className="adm-select"
              style={{ width: 'auto', minWidth: 160 }}
              value={filters.category}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, category: e.target.value, page: 1 }))
              }
              aria-label="Filter by category"
            >
              <option value="">All Categories</option>
              {catalogSnapshot.categories.map((cat) => (
                <option key={cat._id} value={cat._id}>
                  {cat.name} {cat.isActive === false ? '(Inactive)' : ''}
                </option>
              ))}
            </select>

            <select
              className="adm-select"
              style={{ width: 'auto', minWidth: 140 }}
              value={filters.inStock}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, inStock: e.target.value, page: 1 }))
              }
              aria-label="Filter by stock"
            >
              <option value="">All Stock</option>
              <option value="true">In Stock</option>
              <option value="false">Out of Stock</option>
            </select>

            <select
              className="adm-select"
              style={{ width: 'auto', minWidth: 140 }}
              value={filters.featured}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, featured: e.target.value, page: 1 }))
              }
              aria-label="Filter by featured"
            >
              <option value="">All Visibility</option>
              <option value="true">Featured Only</option>
              <option value="false">Non-Featured</option>
            </select>

            <select
              className="adm-select"
              style={{ width: 'auto', minWidth: 150 }}
              value={filters.sort}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, sort: e.target.value, page: 1 }))
              }
              aria-label="Sort products"
            >
              <option value="newest">Newest First</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="rating">Highest Rated</option>
            </select>
          </div>
        </div>

        {error && (
          <div className="adm-login-error" style={{ marginBottom: 16 }}>
            {error}
          </div>
        )}

        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[0, 1, 2, 3, 4].map((slot) => (
              <div key={slot} className="adm-skeleton" style={{ height: 64 }} />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="adm-empty-state">
            <span className="adm-empty-icon">
              <Package size={24} />
            </span>
            <h3>No products match these filters</h3>
            <p>Try clearing your search or filters, or add a new product to the catalog.</p>
            <Link to="/admin/products/add" className="adm-btn adm-btn--primary">
              <Plus size={16} /> Create Product
            </Link>
          </div>
        ) : (
          <>
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th>Price</th>
                    <th>Stock</th>
                    <th>Rating</th>
                    <th>Featured</th>
                    <th>Updated</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((product) => {
                    const stock = Number(product.stock) || 0
                    return (
                      <tr key={product._id}>
                        <td>
                          <div className="adm-product-cell">
                            <img src={product.image} alt={product.name} />
                            <div>
                              <strong>{product.name}</strong>
                              <span>/{product.slug || product._id}</span>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className="adm-badge adm-badge--blue">
                            {product.categoryId?.name || product.category}
                          </span>
                        </td>
                        <td>
                          <strong style={{ fontWeight: 750 }}>{formatINR(product.price)}</strong>
                          {product.originalPrice && product.originalPrice > product.price && (
                            <div style={{ fontSize: 11.5, color: '#94a3b8', textDecoration: 'line-through' }}>
                              {formatINR(product.originalPrice)}
                            </div>
                          )}
                        </td>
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
                            {stock === 0 ? 'Out of Stock' : `${stock} in stock`}
                          </span>
                        </td>
                        <td>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 650 }}>
                            <Star size={14} color="#2563eb" fill="#2563eb" />
                            {Number(product.rating || 0).toFixed(1)}
                            <small style={{ color: '#94a3b8' }}>({product.reviewCount || 0})</small>
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'inline-flex', gap: 6, flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              className={`adm-badge ${
                                product.isFeatured ? 'adm-badge--blue' : 'adm-badge--neutral'
                              }`}
                              style={{ cursor: 'pointer' }}
                              disabled={togglingId === product._id}
                              onClick={() => handleToggleFeatured(product)}
                              title="Toggle featured status"
                            >
                              {togglingId === product._id
                                ? 'Saving...'
                                : product.isFeatured
                                  ? 'Featured'
                                  : 'Standard'}
                            </button>
                            {product.isActive === false && (
                              <span className="adm-badge adm-badge--danger">Inactive</span>
                            )}
                          </div>
                        </td>
                        <td style={{ fontSize: 12.5, color: '#64748b' }}>
                          {formatDateShort(product.updatedAt || product.createdAt)}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <div className="adm-row-actions">
                            <button
                              type="button"
                              className="adm-icon-btn"
                              title="Edit product"
                              aria-label={`Edit ${product.name}`}
                              onClick={() => navigate(`/admin/products/edit/${product._id}`)}
                            >
                              <Edit3 size={15} />
                            </button>
                            <button
                              type="button"
                              className="adm-icon-btn adm-icon-btn--danger"
                              title="Delete product"
                              aria-label={`Delete ${product.name}`}
                              onClick={() => setDeleteTarget(product)}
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
                Page {pagination.page} of {Math.max(1, pagination.totalPages || 1)} • {totalProducts}{' '}
                total active products
              </span>
              <div className="adm-pagination-controls">
                <button
                  type="button"
                  className="adm-btn adm-btn--secondary adm-btn--sm"
                  disabled={!pagination.hasPrevPage}
                  onClick={() => setFilters((prev) => ({ ...prev, page: prev.page - 1 }))}
                >
                  <ChevronLeft size={15} /> Previous
                </button>
                <button
                  type="button"
                  className="adm-btn adm-btn--secondary adm-btn--sm"
                  disabled={!pagination.hasNextPage}
                  onClick={() => setFilters((prev) => ({ ...prev, page: prev.page + 1 }))}
                >
                  Next <ChevronRight size={15} />
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete product"
        message={`Permanently delete "${deleteTarget?.name || ''}" from MongoDB? This action cannot be undone.`}
        confirmLabel="Delete Product"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => !deleting && setDeleteTarget(null)}
      />
    </div>
  )
}

export default AdminProductsPage
