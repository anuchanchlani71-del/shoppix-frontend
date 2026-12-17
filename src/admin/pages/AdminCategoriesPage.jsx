import { useCallback, useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Edit3, FolderTree, Layers, Plus, Search, Trash2, X } from 'lucide-react'
import toast from 'react-hot-toast'
import {
  createAdminCategory,
  deleteAdminCategory,
  fetchAdminCategories,
  updateAdminCategory,
} from '../services/adminCategoryService'
import {
  createAdminSubcategory,
  deleteAdminSubcategory,
  fetchAdminSubcategories,
  updateAdminSubcategory,
} from '../services/adminSubcategoryService'
import { extractApiError } from '../services/adminApi'
import { useAdminUI } from '../context/adminContexts'
import ConfirmModal from '../components/ConfirmModal'

const FALLBACK_CAT_IMAGE =
  'https://images.unsplash.com/photo-1472851294608-062f824d29cc?auto=format&fit=crop&w=900&q=85'

function AdminCategoriesPage() {
  const { catalogSnapshot, refreshCatalogSnapshot } = useAdminUI()
  const [activeTab, setActiveTab] = useState('categories')
  const [categories, setCategories] = useState([])
  const [subcategories, setSubcategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Category modal state
  const [modalOpen, setModalOpen] = useState(false)
  const [editingCat, setEditingCat] = useState(null)
  const [form, setForm] = useState({
    name: '',
    description: '',
    image: '',
    isActive: true,
  })
  const [saving, setSaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  // Subcategories state (Live Backend API)
  const [subSearch, setSubSearch] = useState('')
  const [subParentFilter, setSubParentFilter] = useState('')
  const [subModalOpen, setSubModalOpen] = useState(false)
  const [editingSub, setEditingSub] = useState(null)
  const [subForm, setSubForm] = useState({
    name: '',
    categoryId: '',
    description: '',
    image: '',
    isActive: true,
  })
  const [savingSub, setSavingSub] = useState(false)
  const [deleteSubTarget, setDeleteSubTarget] = useState(null)
  const [deletingSub, setDeletingSub] = useState(false)

  const loadAll = useCallback(async () => {
    try {
      const [catRes, subRes] = await Promise.all([
        fetchAdminCategories({ includeInactive: true }),
        fetchAdminSubcategories({ includeInactive: true }),
      ])
      setCategories(Array.isArray(catRes?.data) ? catRes.data : [])
      setSubcategories(Array.isArray(subRes?.data) ? subRes.data : [])
      setError('')
    } catch (err) {
      setError(extractApiError(err, 'Unable to load categories and subcategories.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    Promise.all([
      fetchAdminCategories({ includeInactive: true }),
      fetchAdminSubcategories({ includeInactive: true }),
    ])
      .then(([catRes, subRes]) => {
        if (!active) return
        setCategories(Array.isArray(catRes?.data) ? catRes.data : [])
        setSubcategories(Array.isArray(subRes?.data) ? subRes.data : [])
        setError('')
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Unable to load categories and subcategories.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const productCountByCat = useMemo(() => {
    const counts = new Map()
    catalogSnapshot.products.forEach((p) => {
      const key = p.categoryId?._id
        ? String(p.categoryId._id)
        : p.categoryId
          ? String(p.categoryId)
          : p.category?.toLowerCase()
      if (key) {
        counts.set(key, (counts.get(key) || 0) + 1)
      }
    })
    return counts
  }, [catalogSnapshot.products])

  const productCountBySub = useMemo(() => {
    const counts = new Map()
    catalogSnapshot.products.forEach((p) => {
      const key = p.subcategoryId?._id
        ? String(p.subcategoryId._id)
        : p.subcategoryId
          ? String(p.subcategoryId)
          : ''
      if (key) {
        counts.set(key, (counts.get(key) || 0) + 1)
      }
    })
    return counts
  }, [catalogSnapshot.products])

  const filteredSubcategories = useMemo(() => {
    const q = subSearch.trim().toLowerCase()
    return subcategories.filter((sub) => {
      const parentId = sub.categoryId?._id ? String(sub.categoryId._id) : String(sub.categoryId || '')
      const parentName = sub.categoryId?.name || ''
      if (subParentFilter && parentId !== subParentFilter) return false
      if (
        q &&
        !sub.name?.toLowerCase().includes(q) &&
        !parentName.toLowerCase().includes(q)
      ) {
        return false
      }
      return true
    })
  }, [subcategories, subSearch, subParentFilter])

  const openCreateModal = () => {
    setEditingCat(null)
    setForm({ name: '', description: '', image: '', isActive: true })
    setModalOpen(true)
  }

  const openEditModal = (cat) => {
    setEditingCat(cat)
    setForm({
      name: cat.name || '',
      description: cat.description || '',
      image: cat.image || '',
      isActive: cat.isActive !== false,
    })
    setModalOpen(true)
  }

  const handleSave = async (event) => {
    event.preventDefault()
    if (!form.name.trim()) {
      toast.error('Category name is required')
      return
    }
    setSaving(true)
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        image: form.image.trim(),
        isActive: Boolean(form.isActive),
      }
      if (editingCat) {
        await updateAdminCategory(editingCat._id, payload)
        toast.success(`Updated "${payload.name}"`)
      } else {
        await createAdminCategory(payload)
        toast.success(`Created "${payload.name}"`)
      }
      setModalOpen(false)
      await Promise.all([loadAll(), refreshCatalogSnapshot()])
    } catch (err) {
      toast.error(extractApiError(err, 'Unable to save category.'))
    } finally {
      setSaving(false)
    }
  }

  const handleToggleActive = async (cat) => {
    try {
      await updateAdminCategory(cat._id, { isActive: cat.isActive === false })
      toast.success(
        cat.isActive === false ? `"${cat.name}" activated` : `"${cat.name}" deactivated`
      )
      await Promise.all([loadAll(), refreshCatalogSnapshot()])
    } catch (err) {
      toast.error(extractApiError(err, 'Unable to update category status.'))
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await deleteAdminCategory(deleteTarget._id)
      toast.success(`Deleted "${deleteTarget.name}"`)
      setDeleteTarget(null)
      await Promise.all([loadAll(), refreshCatalogSnapshot()])
    } catch (err) {
      toast.error(extractApiError(err, 'Unable to delete category.'))
    } finally {
      setDeleting(false)
    }
  }

  // Subcategory Live CRUD Handlers
  const openCreateSubModal = () => {
    setEditingSub(null)
    setSubForm({
      name: '',
      categoryId: categories[0]?._id ? String(categories[0]._id) : '',
      description: '',
      image: '',
      isActive: true,
    })
    setSubModalOpen(true)
  }

  const openEditSubModal = (sub) => {
    setEditingSub(sub)
    setSubForm({
      name: sub.name || '',
      categoryId: sub.categoryId?._id ? String(sub.categoryId._id) : String(sub.categoryId || ''),
      description: sub.description || '',
      image: sub.image || '',
      isActive: sub.isActive !== false,
    })
    setSubModalOpen(true)
  }

  const handleSaveSubcategory = async (event) => {
    event.preventDefault()
    const trimmed = subForm.name.trim()
    if (trimmed.length < 2) {
      toast.error('Subcategory name must be at least 2 characters')
      return
    }
    if (!subForm.categoryId) {
      toast.error('Select a parent category')
      return
    }

    setSavingSub(true)
    try {
      const payload = {
        name: trimmed,
        categoryId: subForm.categoryId,
        description: subForm.description.trim(),
        image: subForm.image.trim(),
        isActive: Boolean(subForm.isActive),
      }
      if (editingSub) {
        await updateAdminSubcategory(editingSub._id, payload)
        toast.success(`Updated subcategory "${trimmed}"`)
      } else {
        await createAdminSubcategory(payload)
        toast.success(`Created subcategory "${trimmed}"`)
      }
      setSubModalOpen(false)
      await Promise.all([loadAll(), refreshCatalogSnapshot()])
    } catch (err) {
      toast.error(extractApiError(err, 'Unable to save subcategory.'))
    } finally {
      setSavingSub(false)
    }
  }

  const handleToggleSubActive = async (sub) => {
    try {
      await updateAdminSubcategory(sub._id, { isActive: sub.isActive === false })
      toast.success(
        `Subcategory "${sub.name}" ${sub.isActive === false ? 'activated' : 'deactivated'}`
      )
      await Promise.all([loadAll(), refreshCatalogSnapshot()])
    } catch (err) {
      toast.error(extractApiError(err, 'Unable to update subcategory status.'))
    }
  }

  const handleConfirmDeleteSub = async () => {
    if (!deleteSubTarget) return
    setDeletingSub(true)
    try {
      await deleteAdminSubcategory(deleteSubTarget._id)
      toast.success(`Deleted subcategory "${deleteSubTarget.name}"`)
      setDeleteSubTarget(null)
      await Promise.all([loadAll(), refreshCatalogSnapshot()])
    } catch (err) {
      toast.error(extractApiError(err, 'Unable to delete subcategory.'))
    } finally {
      setDeletingSub(false)
    }
  }

  return (
    <div>
      <header className="adm-page-head">
        <div>
          <span className="adm-eyebrow">
            <FolderTree size={13} /> TAXONOMY & COLLECTIONS
          </span>
          <h1 className="adm-page-title">
            {activeTab === 'categories'
              ? `Categories (${categories.length})`
              : `Subcategories (${subcategories.length})`}
          </h1>
          <p className="adm-page-subtitle">
            Manage storefront top-level categories and nested subcategories in MongoDB.
          </p>
        </div>

        <div className="adm-head-actions">
          {activeTab === 'categories' ? (
            <motion.button
              type="button"
              className="adm-btn adm-btn--primary"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={openCreateModal}
            >
              <Plus size={16} /> New Category
            </motion.button>
          ) : (
            <motion.button
              type="button"
              className="adm-btn adm-btn--primary"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={openCreateSubModal}
              disabled={categories.length === 0}
            >
              <Plus size={16} /> New Subcategory
            </motion.button>
          )}
        </div>
      </header>

      <div className="adm-tabs" role="tablist" aria-label="Category taxonomy tabs">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'categories'}
          className={`adm-tab-btn ${activeTab === 'categories' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('categories')}
        >
          <FolderTree size={15} /> Categories ({categories.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'subcategories'}
          className={`adm-tab-btn ${activeTab === 'subcategories' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('subcategories')}
        >
          <Layers size={15} /> Subcategories ({subcategories.length})
        </button>
      </div>

      {error && (
        <div className="adm-login-error" style={{ marginBottom: 16 }}>
          {error}
        </div>
      )}

      {activeTab === 'categories' ? (
        loading ? (
          <div className="adm-cat-grid">
            {[0, 1, 2, 3, 4, 5].map((slot) => (
              <div key={slot} className="adm-skeleton" style={{ height: 280 }} />
            ))}
          </div>
        ) : categories.length === 0 ? (
          <div className="adm-card adm-empty-state">
            <span className="adm-empty-icon">
              <FolderTree size={24} />
            </span>
            <h3>No categories created yet</h3>
            <p>Organize your SHOPPIX catalog by creating your first category.</p>
            <button type="button" className="adm-btn adm-btn--primary" onClick={openCreateModal}>
              <Plus size={16} /> Add Category
            </button>
          </div>
        ) : (
          <div className="adm-cat-grid">
            {categories.map((cat) => {
              const count =
                productCountByCat.get(String(cat._id)) ||
                productCountByCat.get(cat.name?.toLowerCase()) ||
                0
              const active = cat.isActive !== false
              return (
                <motion.article
                  key={cat._id}
                  className="adm-card adm-card--glass adm-cat-card"
                  whileHover={{ y: -4, transition: { duration: 0.2 } }}
                >
                  <div className="adm-cat-cover">
                    <img
                      src={cat.image || FALLBACK_CAT_IMAGE}
                      alt={cat.name}
                      onError={(e) => {
                        e.currentTarget.src = FALLBACK_CAT_IMAGE
                      }}
                    />
                    <button
                      type="button"
                      className={`adm-badge adm-cat-status ${
                        active ? 'adm-badge--success' : 'adm-badge--neutral'
                      }`}
                      style={{ cursor: 'pointer' }}
                      onClick={() => handleToggleActive(cat)}
                      title="Click to toggle active status"
                    >
                      {active ? 'Active' : 'Inactive'}
                    </button>
                  </div>

                  <div className="adm-cat-body">
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 8,
                      }}
                    >
                      <h3 style={{ fontSize: 17, fontWeight: 750, color: '#172554' }}>
                        {cat.name}
                      </h3>
                      <span className="adm-badge adm-badge--blue">{count} SKUs</span>
                    </div>
                    <div style={{ fontSize: 11.5, color: '#94a3b8' }}>/{cat.slug}</div>
                    <p style={{ fontSize: 13, color: '#64748b', lineHeight: 1.55 }}>
                      {cat.description || 'No description provided.'}
                    </p>

                    <div className="adm-cat-foot">
                      <button
                        type="button"
                        className="adm-btn adm-btn--secondary adm-btn--sm"
                        onClick={() => openEditModal(cat)}
                      >
                        <Edit3 size={14} /> Edit
                      </button>
                      <button
                        type="button"
                        className="adm-icon-btn adm-icon-btn--danger"
                        aria-label={`Delete ${cat.name}`}
                        onClick={() => setDeleteTarget(cat)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </motion.article>
              )
            })}
          </div>
        )
      ) : (
        <section className="adm-card adm-card--glass">
          <div className="adm-toolbar">
            <div className="adm-toolbar-group">
              <div className="adm-toolbar-search">
                <Search size={16} />
                <input
                  type="search"
                  className="adm-input"
                  placeholder="Search subcategories..."
                  value={subSearch}
                  onChange={(e) => setSubSearch(e.target.value)}
                />
              </div>

              <select
                className="adm-select"
                style={{ width: 'auto', minWidth: 190 }}
                value={subParentFilter}
                onChange={(e) => setSubParentFilter(e.target.value)}
                aria-label="Filter by parent category"
              >
                <option value="">All Parent Categories</option>
                {categories.map((cat) => (
                  <option key={cat._id} value={cat._id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {filteredSubcategories.length === 0 ? (
            <div className="adm-empty-state">
              <span className="adm-empty-icon">
                <Layers size={24} />
              </span>
              <h3>No subcategories found</h3>
              <p>Create a subcategory linked to an existing parent category.</p>
              <button
                type="button"
                className="adm-btn adm-btn--primary"
                onClick={openCreateSubModal}
                disabled={categories.length === 0}
              >
                <Plus size={16} /> Add Subcategory
              </button>
            </div>
          ) : (
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Subcategory</th>
                    <th>Parent Category</th>
                    <th>Slug</th>
                    <th>Linked SKUs</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSubcategories.map((sub) => {
                    const active = sub.isActive !== false
                    const linkedCount = productCountBySub.get(String(sub._id)) || 0
                    return (
                      <tr key={sub._id}>
                        <td style={{ fontWeight: 700 }}>{sub.name}</td>
                        <td>
                          <span className="adm-badge adm-badge--blue">
                            {sub.categoryId?.name || 'Parent Category'}
                          </span>
                        </td>
                        <td style={{ fontSize: 12.5, color: '#64748b' }}>/{sub.slug}</td>
                        <td>{linkedCount} items</td>
                        <td>
                          <button
                            type="button"
                            className={`adm-badge ${
                              active ? 'adm-badge--success' : 'adm-badge--neutral'
                            }`}
                            style={{ cursor: 'pointer' }}
                            onClick={() => handleToggleSubActive(sub)}
                          >
                            {active ? 'Active' : 'Inactive'}
                          </button>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <div className="adm-row-actions">
                            <button
                              type="button"
                              className="adm-icon-btn"
                              title="Edit subcategory"
                              onClick={() => openEditSubModal(sub)}
                            >
                              <Edit3 size={15} />
                            </button>
                            <button
                              type="button"
                              className="adm-icon-btn adm-icon-btn--danger"
                              title="Delete subcategory"
                              onClick={() => setDeleteSubTarget(sub)}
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
          )}
        </section>
      )}

      {/* CATEGORY CREATE / EDIT MODAL */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            className="adm-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !saving && setModalOpen(false)}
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
                <h3>{editingCat ? `Edit "${editingCat.name}"` : 'Create Category'}</h3>
                <button
                  type="button"
                  className="adm-icon-btn"
                  onClick={() => !saving && setModalOpen(false)}
                >
                  <X size={16} />
                </button>
              </div>

              <form onSubmit={handleSave}>
                <div className="adm-modal-body adm-form-stack">
                  <div className="adm-field">
                    <label className="adm-label" htmlFor="cat-name">
                      Category Name *
                    </label>
                    <input
                      id="cat-name"
                      className="adm-input"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="e.g. Footwear"
                      required
                    />
                  </div>

                  <div className="adm-field">
                    <label className="adm-label" htmlFor="cat-desc">
                      Description
                    </label>
                    <textarea
                      id="cat-desc"
                      className="adm-textarea"
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      placeholder="Short collection summary shown on category cards..."
                    />
                  </div>

                  <div className="adm-field">
                    <label className="adm-label" htmlFor="cat-img">
                      Cover Image URL (http/https)
                    </label>
                    <input
                      id="cat-img"
                      className="adm-input"
                      type="url"
                      value={form.image}
                      onChange={(e) => setForm({ ...form, image: e.target.value })}
                      placeholder="https://images.unsplash.com/..."
                    />
                  </div>

                  <div className="adm-toggle-row">
                    <div>
                      <strong>Active Category</strong>
                      <span>Visible on the SHOPPIX customer storefront</span>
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
                    {saving ? 'Saving...' : editingCat ? 'Save Category' : 'Create Category'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* SUBCATEGORY CREATE / EDIT MODAL */}
      <AnimatePresence>
        {subModalOpen && (
          <motion.div
            className="adm-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !savingSub && setSubModalOpen(false)}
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
                <h3>{editingSub ? `Edit "${editingSub.name}"` : 'Create Subcategory'}</h3>
                <button
                  type="button"
                  className="adm-icon-btn"
                  onClick={() => !savingSub && setSubModalOpen(false)}
                >
                  <X size={16} />
                </button>
              </div>

              <form onSubmit={handleSaveSubcategory}>
                <div className="adm-modal-body adm-form-stack">
                  <div className="adm-field">
                    <label className="adm-label" htmlFor="sub-parent">
                      Parent Category *
                    </label>
                    <select
                      id="sub-parent"
                      className="adm-select"
                      value={subForm.categoryId}
                      onChange={(e) => setSubForm({ ...subForm, categoryId: e.target.value })}
                      required
                    >
                      <option value="">Select parent category...</option>
                      {categories.map((cat) => (
                        <option key={cat._id} value={cat._id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="adm-field">
                    <label className="adm-label" htmlFor="sub-name">
                      Subcategory Name *
                    </label>
                    <input
                      id="sub-name"
                      className="adm-input"
                      value={subForm.name}
                      onChange={(e) => setSubForm({ ...subForm, name: e.target.value })}
                      placeholder="e.g. Denim Jackets"
                      required
                    />
                  </div>

                  <div className="adm-field">
                    <label className="adm-label" htmlFor="sub-desc">
                      Description
                    </label>
                    <textarea
                      id="sub-desc"
                      className="adm-textarea"
                      style={{ minHeight: 74 }}
                      value={subForm.description}
                      onChange={(e) => setSubForm({ ...subForm, description: e.target.value })}
                    />
                  </div>

                  <div className="adm-field">
                    <label className="adm-label" htmlFor="sub-img">
                      Image URL (http/https)
                    </label>
                    <input
                      id="sub-img"
                      className="adm-input"
                      type="url"
                      value={subForm.image}
                      onChange={(e) => setSubForm({ ...subForm, image: e.target.value })}
                      placeholder="https://images.unsplash.com/..."
                    />
                  </div>

                  <div className="adm-toggle-row">
                    <div>
                      <strong>Active Subcategory</strong>
                      <span>Available for product assignment</span>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={subForm.isActive}
                      className={`adm-switch ${subForm.isActive ? 'is-on' : ''}`}
                      onClick={() =>
                        setSubForm((prev) => ({ ...prev, isActive: !prev.isActive }))
                      }
                    >
                      <span className="adm-switch-thumb" />
                    </button>
                  </div>
                </div>

                <div className="adm-modal-foot">
                  <button
                    type="button"
                    className="adm-btn adm-btn--secondary"
                    onClick={() => setSubModalOpen(false)}
                    disabled={savingSub}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="adm-btn adm-btn--primary" disabled={savingSub}>
                    {savingSub ? 'Saving...' : editingSub ? 'Save Subcategory' : 'Add Subcategory'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete category"
        message={`Delete "${deleteTarget?.name || ''}"? Products referencing this category may need reassignment.`}
        confirmLabel="Delete Category"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => !deleting && setDeleteTarget(null)}
      />

      <ConfirmModal
        open={Boolean(deleteSubTarget)}
        title="Delete subcategory"
        message={`Permanently delete subcategory "${deleteSubTarget?.name || ''}"? Linked products will be detached cleanly.`}
        confirmLabel="Delete Subcategory"
        loading={deletingSub}
        onConfirm={handleConfirmDeleteSub}
        onCancel={() => !deletingSub && setDeleteSubTarget(null)}
      />
    </div>
  )
}

export default AdminCategoriesPage
