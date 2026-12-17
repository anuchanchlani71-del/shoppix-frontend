import { useCallback, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Database,
  Edit3,
  Eye,
  FileText,
  Globe,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import toast from 'react-hot-toast'
import StatCard from '../components/StatCard'
import ConfirmModal from '../components/ConfirmModal'
import { extractApiError } from '../services/adminApi'
import {
  createAdminCmsItem,
  deleteAdminCmsItem,
  fetchAdminCmsItems,
  toggleAdminCmsStatus,
  updateAdminCmsItem,
} from '../services/adminCmsService'
import { formatDateShort } from '../utils/adminFormatters'

const CONTENT_TYPES = [
  'HERO_BANNER',
  'PROMO_BANNER',
  'HOMEPAGE_SECTION',
  'FEATURED_COLLECTION',
  'ABOUT',
  'CONTACT',
  'FAQ',
  'PRIVACY_POLICY',
  'TERMS_CONDITIONS',
  'SHIPPING_POLICY',
  'RETURN_POLICY',
  'FOOTER',
  'SOCIAL_LINKS',
]

const PAGE_SIZE = 10

const EMPTY_FORM = {
  title: '',
  slug: '',
  contentKey: '',
  contentType: 'HERO_BANNER',
  subtitle: '',
  content: '',
  image: '',
  imageAlt: '',
  buttonText: '',
  buttonLink: '',
  displayOrder: '0',
  isPublished: false,
}

function AdminContentPage() {
  const [items, setItems] = useState([])
  const [summary, setSummary] = useState({
    totalItems: 0,
    publishedItems: 0,
    draftItems: 0,
    bannerItems: 0,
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
  const [typeFilter, setTypeFilter] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [sortBy, setSortBy] = useState('order')
  const [page, setPage] = useState(1)

  const [modalOpen, setModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  const [previewItem, setPreviewItem] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim())
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [searchInput])

  const loadContent = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await fetchAdminCmsItems({
        page,
        limit: PAGE_SIZE,
        search,
        contentType: typeFilter,
        status: statusFilter,
        sort: sortBy,
      })
      setItems(Array.isArray(data.items) ? data.items : [])
      if (data.summary) setSummary(data.summary)
      if (data.pagination) setPagination(data.pagination)
    } catch (err) {
      setError(extractApiError(err, 'Unable to load website content from MongoDB.'))
    } finally {
      setLoading(false)
    }
  }, [page, search, typeFilter, statusFilter, sortBy])

  useEffect(() => {
    let active = true
    fetchAdminCmsItems({
      page,
      limit: PAGE_SIZE,
      search,
      contentType: typeFilter,
      status: statusFilter,
      sort: sortBy,
    })
      .then((data) => {
        if (!active) return
        setItems(Array.isArray(data.items) ? data.items : [])
        if (data.summary) setSummary(data.summary)
        if (data.pagination) setPagination(data.pagination)
        setError('')
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Unable to load website content from MongoDB.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [page, search, typeFilter, statusFilter, sortBy])

  const openCreateModal = () => {
    setEditingItem(null)
    setForm(EMPTY_FORM)
    setFormError('')
    setModalOpen(true)
  }

  const openEditModal = (item) => {
    setEditingItem(item)
    setForm({
      title: item.title || '',
      slug: item.slug || '',
      contentKey: item.contentKey || '',
      contentType: item.contentType || 'HERO_BANNER',
      subtitle: item.subtitle || '',
      content: item.content || '',
      image: item.image || '',
      imageAlt: item.imageAlt || '',
      buttonText: item.buttonText || '',
      buttonLink: item.buttonLink || '',
      displayOrder: String(item.displayOrder ?? 0),
      isPublished: Boolean(item.isPublished),
    })
    setFormError('')
    setModalOpen(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!form.title.trim()) {
      setFormError('Title is required.')
      return
    }
    setFormError('')
    setSaving(true)
    try {
      const payload = {
        ...form,
        displayOrder: Number(form.displayOrder || 0),
      }
      if (editingItem) {
        const data = await updateAdminCmsItem(editingItem._id, payload)
        toast.success(data.message || 'CMS entry updated')
      } else {
        const data = await createAdminCmsItem(payload)
        toast.success(data.message || 'CMS entry created')
      }
      setModalOpen(false)
      loadContent()
    } catch (err) {
      setFormError(extractApiError(err, 'Failed to save CMS content'))
    } finally {
      setSaving(false)
    }
  }

  const handleTogglePublish = async (item) => {
    try {
      const data = await toggleAdminCmsStatus(item._id, !item.isPublished)
      toast.success(data.message || 'Publication status updated')
      loadContent()
    } catch (err) {
      toast.error(extractApiError(err, 'Unable to change publication status'))
    }
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      const data = await deleteAdminCmsItem(deleteTarget._id)
      toast.success(data.message || 'CMS entry deleted')
      setDeleteTarget(null)
      loadContent()
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to delete CMS entry'))
    } finally {
      setDeleting(false)
    }
  }

  const clearFilters = () => {
    setSearchInput('')
    setSearch('')
    setTypeFilter('ALL')
    setStatusFilter('ALL')
    setSortBy('order')
    setPage(1)
  }

  const hasActiveFilters =
    Boolean(search) || typeFilter !== 'ALL' || statusFilter !== 'ALL' || sortBy !== 'order'

  return (
    <div>
      <header className="adm-page-head">
        <div>
          <span className="adm-eyebrow">
            <Globe size={13} /> STOREFRONT CMS
          </span>
          <h1 className="adm-page-title">Website Content Management</h1>
          <p className="adm-page-subtitle">
            Manage sanitized hero banners, homepage sections, FAQs, and legal policy pages stored in MongoDB.
          </p>
        </div>
        <div className="adm-head-actions">
          <span className="adm-badge adm-badge--success">
            <Database size={12} /> Live MongoDB Data
          </span>
          <button
            type="button"
            className="adm-btn adm-btn--secondary adm-btn--sm"
            onClick={loadContent}
            disabled={loading}
          >
            <RefreshCw size={14} /> Refresh
          </button>
          <button type="button" className="adm-btn adm-btn--primary" onClick={openCreateModal}>
            <Plus size={16} /> Add Content
          </button>
        </div>
      </header>

      <section className="adm-kpi-grid adm-kpi-grid--4">
        <StatCard
          label="Total Entries"
          value={summary.totalItems}
          icon={FileText}
          subtitle="Structured CMS blocks"
        />
        <StatCard
          label="Published Live"
          value={summary.publishedItems}
          icon={Globe}
          tone="success"
          subtitle="Exposed on public CMS APIs"
        />
        <StatCard
          label="Drafts"
          value={summary.draftItems}
          icon={Edit3}
          tone="warning"
          subtitle="Hidden from storefront"
        />
        <StatCard
          label="Banners"
          value={summary.bannerItems}
          icon={FileText}
          subtitle="Hero & promotional creatives"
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
                placeholder="Search title, slug, or content key..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                aria-label="Search CMS entries"
              />
            </div>

            <select
              className="adm-select"
              style={{ width: 'auto', minWidth: 185 }}
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value)
                setPage(1)
              }}
              aria-label="Filter by content type"
            >
              <option value="ALL">All Content Types</option>
              {CONTENT_TYPES.map((ct) => (
                <option key={ct} value={ct}>
                  {ct.replace(/_/g, ' ')}
                </option>
              ))}
            </select>

            <select
              className="adm-select"
              style={{ width: 'auto', minWidth: 145 }}
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value)
                setPage(1)
              }}
              aria-label="Filter by publication status"
            >
              <option value="ALL">All Statuses</option>
              <option value="PUBLISHED">Published</option>
              <option value="DRAFT">Draft</option>
            </select>

            <select
              className="adm-select"
              style={{ width: 'auto', minWidth: 150 }}
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value)
                setPage(1)
              }}
              aria-label="Sort CMS items"
            >
              <option value="order">Display Order</option>
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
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
            {[0, 1, 2, 3].map((slot) => (
              <div key={slot} className="adm-skeleton" style={{ height: 60 }} />
            ))}
          </div>
        ) : error ? (
          <div className="adm-empty-state">
            <span className="adm-empty-icon">
              <AlertTriangle size={24} />
            </span>
            <h3>Failed to load CMS content</h3>
            <p>{error}</p>
            <button type="button" className="adm-btn adm-btn--primary" onClick={loadContent}>
              Try Again
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="adm-empty-state">
            <span className="adm-empty-icon">
              <FileText size={24} />
            </span>
            <h3>{hasActiveFilters ? 'No content matches your filters' : 'No CMS entries yet'}</h3>
            <p>
              {hasActiveFilters
                ? 'Clear your filters to see all content.'
                : 'Create hero banners, storefront sections, FAQs, or policy pages.'}
            </p>
            {hasActiveFilters ? (
              <button type="button" className="adm-btn adm-btn--secondary" onClick={clearFilters}>
                Reset Filters
              </button>
            ) : (
              <button type="button" className="adm-btn adm-btn--primary" onClick={openCreateModal}>
                <Plus size={16} /> Create First Entry
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Title & Slug</th>
                    <th>Type</th>
                    <th>Order</th>
                    <th>Status</th>
                    <th>Updated</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item._id}>
                      <td>
                        <strong style={{ display: 'block', fontSize: 13.5 }}>{item.title}</strong>
                        <span style={{ fontSize: 11.5, color: '#64748b' }}>
                          /{item.slug} • key: {item.contentKey}
                        </span>
                      </td>
                      <td>
                        <span className="adm-badge adm-badge--blue">
                          {item.contentType.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td>{item.displayOrder}</td>
                      <td>
                        <button
                          type="button"
                          className={`adm-badge ${
                            item.isPublished ? 'adm-badge--success' : 'adm-badge--warning'
                          }`}
                          style={{ cursor: 'pointer' }}
                          onClick={() => handleTogglePublish(item)}
                        >
                          {item.isPublished ? 'Published' : 'Draft'}
                        </button>
                      </td>
                      <td style={{ fontSize: 12.5, color: '#64748b' }}>
                        {formatDateShort(item.updatedAt)}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div className="adm-row-actions">
                          <button
                            type="button"
                            className="adm-icon-btn"
                            title="Preview content"
                            onClick={() => setPreviewItem(item)}
                          >
                            <Eye size={15} />
                          </button>
                          <button
                            type="button"
                            className="adm-icon-btn"
                            title="Edit content"
                            onClick={() => openEditModal(item)}
                          >
                            <Edit3 size={15} />
                          </button>
                          {!item.isSystemContent && (
                            <button
                              type="button"
                              className="adm-icon-btn adm-icon-btn--danger"
                              title="Delete content"
                              onClick={() => setDeleteTarget(item)}
                            >
                              <Trash2 size={15} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="adm-pagination">
              <span className="adm-pagination-info">
                Page {pagination.page} of {pagination.totalPages} • {pagination.total} CMS entries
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

      {/* CREATE / EDIT MODAL */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            className="adm-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setModalOpen(false)}
          >
            <motion.div
              className="adm-modal adm-modal--lg"
              role="dialog"
              aria-modal="true"
              aria-labelledby="adm-cms-modal-title"
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="adm-modal-head">
                <h3 id="adm-cms-modal-title">
                  {editingItem ? `Edit "${editingItem.title}"` : 'Add Website Content'}
                </h3>
                <button
                  type="button"
                  className="adm-icon-btn"
                  aria-label="Close CMS modal"
                  onClick={() => setModalOpen(false)}
                >
                  <X size={16} />
                </button>
              </div>

              <form onSubmit={handleSave}>
                <div className="adm-modal-body adm-form-stack">
                  <div className="adm-form-grid-2">
                    <label className="adm-field">
                      <span>Title *</span>
                      <input
                        type="text"
                        className="adm-input"
                        value={form.title}
                        onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                        required
                      />
                    </label>
                    <label className="adm-field">
                      <span>Content Type *</span>
                      <select
                        className="adm-select"
                        value={form.contentType}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, contentType: e.target.value }))
                        }
                      >
                        {CONTENT_TYPES.map((ct) => (
                          <option key={ct} value={ct}>
                            {ct.replace(/_/g, ' ')}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <div className="adm-form-grid-2">
                    <label className="adm-field">
                      <span>Slug (auto-derived if empty)</span>
                      <input
                        type="text"
                        className="adm-input"
                        placeholder="e.g. winter-sale-hero"
                        value={form.slug}
                        onChange={(e) => setForm((prev) => ({ ...prev, slug: e.target.value }))}
                      />
                    </label>
                    <label className="adm-field">
                      <span>Unique Content Key (auto if empty)</span>
                      <input
                        type="text"
                        className="adm-input"
                        placeholder="e.g. hero-banner-1"
                        value={form.contentKey}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, contentKey: e.target.value }))
                        }
                      />
                    </label>
                  </div>

                  <label className="adm-field">
                    <span>Subtitle</span>
                    <input
                      type="text"
                      className="adm-input"
                      value={form.subtitle}
                      onChange={(e) => setForm((prev) => ({ ...prev, subtitle: e.target.value }))}
                    />
                  </label>

                  <label className="adm-field">
                    <span>Body Content (plain sanitized text)</span>
                    <textarea
                      className="adm-textarea"
                      rows={4}
                      value={form.content}
                      onChange={(e) => setForm((prev) => ({ ...prev, content: e.target.value }))}
                    />
                  </label>

                  <div className="adm-form-grid-2">
                    <label className="adm-field">
                      <span>Image URL (http/https)</span>
                      <input
                        type="url"
                        className="adm-input"
                        value={form.image}
                        onChange={(e) => setForm((prev) => ({ ...prev, image: e.target.value }))}
                      />
                    </label>
                    <label className="adm-field">
                      <span>Image Alt Text</span>
                      <input
                        type="text"
                        className="adm-input"
                        value={form.imageAlt}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, imageAlt: e.target.value }))
                        }
                      />
                    </label>
                  </div>

                  <div className="adm-form-grid-2">
                    <label className="adm-field">
                      <span>CTA Button Text</span>
                      <input
                        type="text"
                        className="adm-input"
                        value={form.buttonText}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, buttonText: e.target.value }))
                        }
                      />
                    </label>
                    <label className="adm-field">
                      <span>CTA Link (/path or https://...)</span>
                      <input
                        type="text"
                        className="adm-input"
                        value={form.buttonLink}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, buttonLink: e.target.value }))
                        }
                      />
                    </label>
                  </div>

                  <div className="adm-form-grid-2">
                    <label className="adm-field">
                      <span>Display Order</span>
                      <input
                        type="number"
                        min="0"
                        className="adm-input"
                        value={form.displayOrder}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, displayOrder: e.target.value }))
                        }
                      />
                    </label>
                    <div style={{ display: 'flex', alignItems: 'center', paddingTop: 22 }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                        <input
                          type="checkbox"
                          checked={form.isPublished}
                          onChange={(e) =>
                            setForm((prev) => ({ ...prev, isPublished: e.target.checked }))
                          }
                        />
                        Publish on public CMS endpoints immediately
                      </label>
                    </div>
                  </div>

                  {formError && <div className="adm-login-error">{formError}</div>}
                </div>

                <div className="adm-modal-foot">
                  <button
                    type="button"
                    className="adm-btn adm-btn--secondary"
                    onClick={() => setModalOpen(false)}
                    disabled={saving}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="adm-btn adm-btn--primary" disabled={saving}>
                    {saving ? 'Saving...' : editingItem ? 'Save Changes' : 'Create Entry'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* PREVIEW MODAL */}
      <AnimatePresence>
        {previewItem && (
          <motion.div
            className="adm-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setPreviewItem(null)}
          >
            <motion.div
              className="adm-modal"
              role="dialog"
              aria-modal="true"
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="adm-modal-head">
                <h3>Preview: {previewItem.title}</h3>
                <button
                  type="button"
                  className="adm-icon-btn"
                  onClick={() => setPreviewItem(null)}
                >
                  <X size={16} />
                </button>
              </div>
              <div className="adm-modal-body adm-form-stack">
                {previewItem.image && (
                  <img
                    src={previewItem.image}
                    alt={previewItem.imageAlt || previewItem.title}
                    style={{ width: '100%', maxHeight: 200, objectFit: 'cover', borderRadius: 12 }}
                  />
                )}
                {previewItem.subtitle && (
                  <p style={{ margin: 0, fontWeight: 700, color: '#2563eb' }}>{previewItem.subtitle}</p>
                )}
                <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.6, color: '#334155', whiteSpace: 'pre-wrap' }}>
                  {previewItem.content || 'No body copy.'}
                </p>
                {previewItem.buttonText && (
                  <div style={{ fontSize: 12.5, color: '#64748b' }}>
                    CTA: <strong>{previewItem.buttonText}</strong> → {previewItem.buttonLink || '/'}
                  </div>
                )}
              </div>
              <div className="adm-modal-foot">
                <button
                  type="button"
                  className="adm-btn adm-btn--primary"
                  onClick={() => setPreviewItem(null)}
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete CMS Content"
        tone="danger"
        loading={deleting}
        message={`Delete "${deleteTarget?.title || ''}" (/${deleteTarget?.slug || ''}) permanently?`}
        confirmLabel="Delete"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}

export default AdminContentPage
