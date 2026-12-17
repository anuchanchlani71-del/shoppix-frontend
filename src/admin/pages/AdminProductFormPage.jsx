import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowLeft, Image as ImageIcon, Plus, Save, Star, X } from 'lucide-react'
import toast from 'react-hot-toast'
import {
  createAdminProduct,
  fetchAdminProductById,
  updateAdminProduct,
} from '../services/adminProductService'
import { fetchAdminCategories } from '../services/adminCategoryService'
import { fetchAdminSubcategories } from '../services/adminSubcategoryService'
import { extractApiError } from '../services/adminApi'
import { useAdminUI } from '../context/adminContexts'
import { formatINR } from '../utils/adminFormatters'

const FALLBACK_IMG =
  'https://images.unsplash.com/photo-1472851294608-062f824d29cc?auto=format&fit=crop&w=900&q=85'

function AdminProductFormPage() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const { refreshCatalogSnapshot } = useAdminUI()

  const [categories, setCategories] = useState([])
  const [subcategories, setSubcategories] = useState([])
  const [loading, setLoading] = useState(isEdit)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const [form, setForm] = useState({
    name: '',
    slug: '',
    description: '',
    categoryId: '',
    category: '',
    subcategoryId: '',
    subcategory: '',
    price: '',
    originalPrice: '',
    discountPercent: '0',
    stock: '10',
    image: '',
    images: [],
    colors: [],
    sizes: [],
    rating: '4.5',
    reviewCount: '0',
    isFeatured: false,
    isActive: true,
  })

  const [galleryInput, setGalleryInput] = useState('')
  const [colorName, setColorName] = useState('')
  const [colorHex, setColorHex] = useState('#2563eb')
  const [sizeInput, setSizeInput] = useState('')

  useEffect(() => {
    let active = true
    const loadData = async () => {
      try {
        const [catRes, subRes] = await Promise.all([
          fetchAdminCategories({ includeInactive: true }),
          fetchAdminSubcategories({ includeInactive: true }),
        ])
        const catList = Array.isArray(catRes?.data) ? catRes.data : []
        const subList = Array.isArray(subRes?.data) ? subRes.data : []
        if (!active) return
        setCategories(catList)
        setSubcategories(subList)

        if (isEdit) {
          const prodRes = await fetchAdminProductById(id)
          const p = prodRes?.product
          if (!p) throw new Error('Product not found')
          if (!active) return

          const matchedCatId = p.categoryId?._id || p.categoryId || ''
          const matchedSubId = p.subcategoryId?._id || p.subcategoryId || ''
          setForm({
            name: p.name || '',
            slug: p.slug || '',
            description: p.description || '',
            categoryId: matchedCatId ? String(matchedCatId) : '',
            category: p.category || '',
            subcategoryId: matchedSubId ? String(matchedSubId) : '',
            subcategory: p.subcategory || '',
            price: p.price != null ? String(p.price) : '',
            originalPrice: p.originalPrice != null ? String(p.originalPrice) : '',
            discountPercent: p.discountPercent != null ? String(p.discountPercent) : '0',
            stock: p.stock != null ? String(p.stock) : '0',
            image: p.image || '',
            images: Array.isArray(p.images) ? p.images : [],
            colors: Array.isArray(p.colors) ? p.colors : [],
            sizes: Array.isArray(p.sizes) ? p.sizes : [],
            rating: p.rating != null ? String(p.rating) : '0',
            reviewCount: p.reviewCount != null ? String(p.reviewCount) : '0',
            isFeatured: Boolean(p.isFeatured),
            isActive: p.isActive !== false,
          })
        } else if (catList.length > 0) {
          setForm((prev) => ({
            ...prev,
            categoryId: String(catList[0]._id),
            category: catList[0].name,
          }))
        }
      } catch (err) {
        if (active) setError(extractApiError(err, 'Unable to load product details.'))
      } finally {
        if (active) setLoading(false)
      }
    }

    loadData()
    return () => {
      active = false
    }
  }, [id, isEdit])

  const handleCategoryChange = (selectedId) => {
    const found = categories.find((c) => String(c._id) === String(selectedId))
    setForm((prev) => ({
      ...prev,
      categoryId: selectedId,
      category: found ? found.name : prev.category,
      subcategoryId: '',
      subcategory: '',
    }))
  }

  const handleSubcategoryChange = (selectedSubId) => {
    const found = subcategories.find((s) => String(s._id) === String(selectedSubId))
    setForm((prev) => ({
      ...prev,
      subcategoryId: selectedSubId,
      subcategory: found ? found.name : '',
    }))
  }

  const filteredSubcategories = subcategories.filter((s) => {
    const parentId = s.categoryId?._id ? String(s.categoryId._id) : String(s.categoryId || '')
    return form.categoryId && parentId === String(form.categoryId)
  })

  const addGalleryUrl = () => {
    const trimmed = galleryInput.trim()
    if (!trimmed) return
    if (form.images.includes(trimmed)) {
      toast.error('Image URL already in gallery')
      return
    }
    setForm((prev) => ({ ...prev, images: [...prev.images, trimmed] }))
    setGalleryInput('')
  }

  const addColor = () => {
    const trimmed = colorName.trim()
    if (!trimmed) return
    setForm((prev) => ({
      ...prev,
      colors: [...prev.colors, { name: trimmed, hex: colorHex }],
    }))
    setColorName('')
  }

  const addSize = () => {
    const trimmed = sizeInput.trim()
    if (!trimmed) return
    if (form.sizes.includes(trimmed)) return
    setForm((prev) => ({ ...prev, sizes: [...prev.sizes, trimmed] }))
    setSizeInput('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')

    if (!form.name.trim() || !form.description.trim() || !form.image.trim()) {
      setError('Product name, description, and primary image URL are required.')
      return
    }
    if (!form.categoryId && !form.category.trim()) {
      setError('Select a category for this product.')
      return
    }

    const numericPrice = Number(form.price)
    if (!Number.isFinite(numericPrice) || numericPrice < 0) {
      setError('Price must be a valid non-negative number.')
      return
    }

    const payload = {
      name: form.name.trim(),
      ...(form.slug.trim() && { slug: form.slug.trim() }),
      description: form.description.trim(),
      price: numericPrice,
      originalPrice: form.originalPrice !== '' ? Number(form.originalPrice) : null,
      discountPercent: Number(form.discountPercent) || 0,
      category: form.category.trim(),
      ...(form.categoryId && { categoryId: form.categoryId }),
      subcategory: form.subcategory.trim(),
      subcategoryId: form.subcategoryId || null,
      stock: Math.max(0, Math.floor(Number(form.stock) || 0)),
      image: form.image.trim(),
      images: form.images.length > 0 ? form.images : [form.image.trim()],
      colors: form.colors,
      sizes: form.sizes,
      rating: Math.min(5, Math.max(0, Number(form.rating) || 0)),
      reviewCount: Math.max(0, Math.floor(Number(form.reviewCount) || 0)),
      isFeatured: Boolean(form.isFeatured),
      isActive: Boolean(form.isActive),
    }

    setSaving(true)
    try {
      if (isEdit) {
        await updateAdminProduct(id, payload)
        toast.success('Product updated successfully')
      } else {
        await createAdminProduct(payload)
        toast.success('Product added to catalog')
      }
      await refreshCatalogSnapshot()
      navigate('/admin/products')
    } catch (err) {
      setError(extractApiError(err, 'Unable to save product.'))
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="adm-skeleton" style={{ height: 54, width: 280 }} />
        <div className="adm-skeleton" style={{ height: 420 }} />
      </div>
    )
  }

  return (
    <div>
      <header className="adm-page-head">
        <div>
          <span className="adm-eyebrow">CATALOG EDITOR</span>
          <h1 className="adm-page-title">{isEdit ? 'Edit Product' : 'Add New Product'}</h1>
          <p className="adm-page-subtitle">
            {isEdit
              ? 'Update product pricing, stock, media, variants, and storefront visibility.'
              : 'Create a new product record directly in your MongoDB catalog.'}
          </p>
        </div>

        <div className="adm-head-actions">
          <button
            type="button"
            className="adm-btn adm-btn--secondary"
            onClick={() => navigate('/admin/products')}
          >
            <ArrowLeft size={16} /> Back to Products
          </button>
        </div>
      </header>

      {error && (
        <div className="adm-login-error" style={{ marginBottom: 18 }}>
          {error}
        </div>
      )}

      <form className="adm-form-layout" onSubmit={handleSubmit}>
        <div className="adm-form-stack">
          {/* GENERAL INFO */}
          <section className="adm-card adm-card--glass">
            <div className="adm-card-head">
              <div>
                <h2 className="adm-card-title">General Information</h2>
                <p className="adm-card-desc">Core storefront title, category, and copy</p>
              </div>
            </div>

            <div className="adm-form-stack">
              <div className="adm-form-grid-2">
                <div className="adm-field">
                  <label className="adm-label" htmlFor="prod-name">
                    Product Name *
                  </label>
                  <input
                    id="prod-name"
                    className="adm-input"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Tailored Wool Overcoat"
                    required
                  />
                </div>

                <div className="adm-field">
                  <label className="adm-label" htmlFor="prod-slug">
                    URL Slug <span className="adm-label-hint">(auto-generated if blank)</span>
                  </label>
                  <input
                    id="prod-slug"
                    className="adm-input"
                    value={form.slug}
                    onChange={(e) => setForm({ ...form, slug: e.target.value })}
                    placeholder="tailored-wool-overcoat"
                  />
                </div>
              </div>

              <div className="adm-form-grid-2">
                <div className="adm-field">
                  <label className="adm-label" htmlFor="prod-category">
                    Category *
                  </label>
                  <select
                    id="prod-category"
                    className="adm-select"
                    value={form.categoryId}
                    onChange={(e) => handleCategoryChange(e.target.value)}
                    required
                  >
                    <option value="">Select category...</option>
                    {categories.map((cat) => (
                      <option key={cat._id} value={cat._id}>
                        {cat.name} {cat.isActive === false ? '(Inactive)' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="adm-field">
                  <label className="adm-label" htmlFor="prod-subcategory">
                    Subcategory <span className="adm-label-hint">(optional)</span>
                  </label>
                  <select
                    id="prod-subcategory"
                    className="adm-select"
                    value={form.subcategoryId}
                    onChange={(e) => handleSubcategoryChange(e.target.value)}
                    disabled={filteredSubcategories.length === 0}
                  >
                    <option value="">
                      {filteredSubcategories.length === 0
                        ? 'No subcategories for category'
                        : 'Select subcategory...'}
                    </option>
                    {filteredSubcategories.map((sub) => (
                      <option key={sub._id} value={sub._id}>
                        {sub.name} {sub.isActive === false ? '(Inactive)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="adm-field">
                <label className="adm-label" htmlFor="prod-desc">
                  Description *
                </label>
                <textarea
                  id="prod-desc"
                  className="adm-textarea"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Describe craftsmanship, fit, materials, and highlights..."
                  required
                />
              </div>
            </div>
          </section>

          {/* PRICING & INVENTORY */}
          <section className="adm-card adm-card--glass">
            <div className="adm-card-head">
              <div>
                <h2 className="adm-card-title">Pricing, Stock & Ratings</h2>
                <p className="adm-card-desc">INR pricing, discount percentage, and inventory count</p>
              </div>
            </div>

            <div className="adm-form-grid-3">
              <div className="adm-field">
                <label className="adm-label" htmlFor="prod-price">
                  Selling Price (₹) *
                </label>
                <input
                  id="prod-price"
                  className="adm-input"
                  type="number"
                  min="0"
                  step="1"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  required
                />
              </div>

              <div className="adm-field">
                <label className="adm-label" htmlFor="prod-orig-price">
                  Original MRP (₹)
                </label>
                <input
                  id="prod-orig-price"
                  className="adm-input"
                  type="number"
                  min="0"
                  step="1"
                  value={form.originalPrice}
                  onChange={(e) => setForm({ ...form, originalPrice: e.target.value })}
                  placeholder="Optional"
                />
              </div>

              <div className="adm-field">
                <label className="adm-label" htmlFor="prod-discount">
                  Discount (%)
                </label>
                <input
                  id="prod-discount"
                  className="adm-input"
                  type="number"
                  min="0"
                  max="100"
                  value={form.discountPercent}
                  onChange={(e) => setForm({ ...form, discountPercent: e.target.value })}
                />
              </div>

              <div className="adm-field">
                <label className="adm-label" htmlFor="prod-stock">
                  Stock Quantity *
                </label>
                <input
                  id="prod-stock"
                  className="adm-input"
                  type="number"
                  min="0"
                  step="1"
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                  required
                />
              </div>

              <div className="adm-field">
                <label className="adm-label" htmlFor="prod-rating">
                  Rating (0 – 5)
                </label>
                <input
                  id="prod-rating"
                  className="adm-input"
                  type="number"
                  min="0"
                  max="5"
                  step="0.1"
                  value={form.rating}
                  onChange={(e) => setForm({ ...form, rating: e.target.value })}
                />
              </div>

              <div className="adm-field">
                <label className="adm-label" htmlFor="prod-reviews">
                  Review Count
                </label>
                <input
                  id="prod-reviews"
                  className="adm-input"
                  type="number"
                  min="0"
                  step="1"
                  value={form.reviewCount}
                  onChange={(e) => setForm({ ...form, reviewCount: e.target.value })}
                />
              </div>
            </div>
          </section>

          {/* MEDIA */}
          <section className="adm-card adm-card--glass">
            <div className="adm-card-head">
              <div>
                <h2 className="adm-card-title">Product Media</h2>
                <p className="adm-card-desc">Primary cover image and optional gallery URLs</p>
              </div>
            </div>

            <div className="adm-form-stack">
              <div className="adm-field">
                <label className="adm-label" htmlFor="prod-image">
                  Primary Image URL *
                </label>
                <input
                  id="prod-image"
                  className="adm-input"
                  type="url"
                  value={form.image}
                  onChange={(e) => setForm({ ...form, image: e.target.value })}
                  placeholder="https://images.unsplash.com/..."
                  required
                />
              </div>

              <div className="adm-field">
                <label className="adm-label">Additional Gallery Images</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    className="adm-input"
                    type="url"
                    value={galleryInput}
                    onChange={(e) => setGalleryInput(e.target.value)}
                    placeholder="Paste gallery image URL and click Add"
                  />
                  <button
                    type="button"
                    className="adm-btn adm-btn--secondary"
                    onClick={addGalleryUrl}
                  >
                    <Plus size={15} /> Add
                  </button>
                </div>

                {form.images.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 10 }}>
                    {form.images.map((url, idx) => (
                      <div
                        key={`${url}-${idx}`}
                        style={{
                          position: 'relative',
                          width: 68,
                          height: 68,
                          borderRadius: 10,
                          overflow: 'hidden',
                          border: '1px solid var(--adm-border)',
                        }}
                      >
                        <img
                          src={url}
                          alt={`Gallery ${idx + 1}`}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                        <button
                          type="button"
                          aria-label="Remove gallery image"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              images: prev.images.filter((_, i) => i !== idx),
                            }))
                          }
                          style={{
                            position: 'absolute',
                            top: 3,
                            right: 3,
                            width: 20,
                            height: 20,
                            borderRadius: '50%',
                            border: 'none',
                            background: 'rgba(15,23,42,0.72)',
                            color: '#fff',
                            cursor: 'pointer',
                            display: 'grid',
                            placeItems: 'center',
                          }}
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* VARIANTS & VISIBILITY */}
          <section className="adm-card adm-card--glass">
            <div className="adm-card-head">
              <div>
                <h2 className="adm-card-title">Variants & Storefront Visibility</h2>
                <p className="adm-card-desc">Colors, sizes, featured status, and active state</p>
              </div>
            </div>

            <div className="adm-form-stack">
              <div className="adm-form-grid-2">
                <div className="adm-field">
                  <label className="adm-label">Color Swatches</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input
                      className="adm-input"
                      value={colorName}
                      onChange={(e) => setColorName(e.target.value)}
                      placeholder="Color name (e.g. Navy)"
                    />
                    <input
                      type="color"
                      value={colorHex}
                      onChange={(e) => setColorHex(e.target.value)}
                      style={{
                        width: 44,
                        height: 42,
                        borderRadius: 10,
                        border: '1px solid #cbd5e1',
                        padding: 3,
                        cursor: 'pointer',
                        background: '#fff',
                      }}
                    />
                    <button
                      type="button"
                      className="adm-btn adm-btn--secondary"
                      onClick={addColor}
                    >
                      Add
                    </button>
                  </div>
                  {form.colors.length > 0 && (
                    <div className="adm-chip-list">
                      {form.colors.map((c, idx) => (
                        <span className="adm-chip" key={`${c.name}-${idx}`}>
                          <span className="adm-swatch-dot" style={{ background: c.hex }} />
                          {c.name}
                          <button
                            type="button"
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                colors: prev.colors.filter((_, i) => i !== idx),
                              }))
                            }
                          >
                            <X size={13} />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="adm-field">
                  <label className="adm-label">Available Sizes</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input
                      className="adm-input"
                      value={sizeInput}
                      onChange={(e) => setSizeInput(e.target.value)}
                      placeholder="e.g. M, L, XL or 9"
                    />
                    <button
                      type="button"
                      className="adm-btn adm-btn--secondary"
                      onClick={addSize}
                    >
                      Add
                    </button>
                  </div>
                  {form.sizes.length > 0 && (
                    <div className="adm-chip-list">
                      {form.sizes.map((s, idx) => (
                        <span className="adm-chip" key={`${s}-${idx}`}>
                          {s}
                          <button
                            type="button"
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                sizes: prev.sizes.filter((_, i) => i !== idx),
                              }))
                            }
                          >
                            <X size={13} />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="adm-toggle-row">
                <div>
                  <strong>Featured Product</strong>
                  <span>Highlight in storefront featured section and priority listings</span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={form.isFeatured}
                  className={`adm-switch ${form.isFeatured ? 'is-on' : ''}`}
                  onClick={() => setForm((prev) => ({ ...prev, isFeatured: !prev.isFeatured }))}
                >
                  <span className="adm-switch-thumb" />
                </button>
              </div>

              <div className="adm-toggle-row">
                <div>
                  <strong>Active Catalog Listing</strong>
                  <span>
                    Inactive products stay visible to Admins and are hidden on the public storefront
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={form.isActive}
                  className={`adm-switch ${form.isActive ? 'is-on' : ''}`}
                  onClick={() => setForm((prev) => ({ ...prev, isActive: !prev.isActive }))}
                >
                  <span className="adm-switch-thumb" />
                </button>
              </div>
            </div>
          </section>
        </div>

        {/* LIVE PREVIEW & SUBMIT */}
        <aside className="adm-card adm-card--glass adm-preview-card">
          <div className="adm-card-head">
            <div>
              <h2 className="adm-card-title">Live Storefront Preview</h2>
              <p className="adm-card-desc">How this SKU appears in SHOPPIX</p>
            </div>
          </div>

          <div className="adm-preview-image">
            {form.image ? (
              <img
                src={form.image}
                alt={form.name || 'Preview'}
                onError={(e) => {
                  e.currentTarget.src = FALLBACK_IMG
                }}
              />
            ) : (
              <div
                style={{
                  height: '100%',
                  display: 'grid',
                  placeItems: 'center',
                  color: '#2563eb',
                }}
              >
                <ImageIcon size={34} />
              </div>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span className="adm-badge adm-badge--blue">{form.category || 'Category'}</span>
            {form.isFeatured && <span className="adm-badge adm-badge--warning">Featured</span>}
          </div>

          <h3 style={{ fontSize: 17, fontWeight: 750, color: '#172554', marginBottom: 6 }}>
            {form.name || 'Untitled Product'}
          </h3>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10, fontSize: 12.5, color: '#64748b' }}>
            <Star size={14} color="#2563eb" fill="#2563eb" />
            <strong style={{ color: '#172554' }}>{Number(form.rating || 0).toFixed(1)}</strong>
            <span>({form.reviewCount || 0} reviews)</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 18 }}>
            <strong style={{ fontSize: 22, fontWeight: 850, color: '#2563eb' }}>
              {formatINR(form.price || 0)}
            </strong>
            {Number(form.originalPrice) > Number(form.price || 0) && (
              <del style={{ fontSize: 13.5, color: '#94a3b8' }}>
                {formatINR(form.originalPrice)}
              </del>
            )}
          </div>

          <motion.button
            type="submit"
            className="adm-btn adm-btn--primary"
            style={{ width: '100%', minHeight: 46 }}
            disabled={saving}
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
          >
            <Save size={16} />
            {saving ? 'Saving Product...' : isEdit ? 'Save Changes' : 'Publish Product'}
          </motion.button>
        </aside>
      </form>
    </div>
  )
}

export default AdminProductFormPage
