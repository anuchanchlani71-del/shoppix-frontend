import { useCallback, useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertTriangle,
  CheckSquare,
  Database,
  Edit3,
  KeyRound,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  UserCog,
  Users,
  X,
} from 'lucide-react'
import toast from 'react-hot-toast'
import StatCard from '../components/StatCard'
import ConfirmModal from '../components/ConfirmModal'
import { extractApiError } from '../services/adminApi'
import {
  assignAdminUserRole,
  createAdminRole,
  deleteAdminRole,
  fetchAdminRoles,
  fetchAdminStaffUsers,
  toggleAdminRoleStatus,
  updateAdminRole,
} from '../services/adminRoleService'
import { getInitials } from '../utils/adminFormatters'

function AdminRolesPage() {
  const [roles, setRoles] = useState([])
  const [permissionCatalog, setPermissionCatalog] = useState([])
  const [staff, setStaff] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [activeTab, setActiveTab] = useState('roles')
  const [staffSearch, setStaffSearch] = useState('')

  const [roleModalOpen, setRoleModalOpen] = useState(false)
  const [editingRole, setEditingRole] = useState(null)
  const [roleForm, setRoleForm] = useState({
    name: '',
    description: '',
    isActive: true,
    permissions: [],
  })
  const [roleError, setRoleError] = useState('')
  const [saving, setSaving] = useState(false)

  const [confirmAction, setConfirmAction] = useState(null)

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [rolesData, staffData] = await Promise.all([
        fetchAdminRoles(),
        fetchAdminStaffUsers({ search: staffSearch.trim() }),
      ])
      setRoles(Array.isArray(rolesData.roles) ? rolesData.roles : [])
      setPermissionCatalog(
        Array.isArray(rolesData.permissionCatalog) ? rolesData.permissionCatalog : []
      )
      setStaff(Array.isArray(staffData.users) ? staffData.users : [])
    } catch (err) {
      setError(extractApiError(err, 'Unable to load roles and permissions from MongoDB.'))
    } finally {
      setLoading(false)
    }
  }, [staffSearch])

  useEffect(() => {
    let active = true
    Promise.all([fetchAdminRoles(), fetchAdminStaffUsers({ search: staffSearch.trim() })])
      .then(([rolesData, staffData]) => {
        if (!active) return
        setRoles(Array.isArray(rolesData.roles) ? rolesData.roles : [])
        setPermissionCatalog(
          Array.isArray(rolesData.permissionCatalog) ? rolesData.permissionCatalog : []
        )
        setStaff(Array.isArray(staffData.users) ? staffData.users : [])
        setError('')
      })
      .catch((err) => {
        if (active) {
          setError(extractApiError(err, 'Unable to load roles and permissions from MongoDB.'))
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [staffSearch])

  const groupedCatalog = useMemo(() => {
    const groups = new Map()
    permissionCatalog.forEach((p) => {
      const list = groups.get(p.group) || []
      list.push(p)
      groups.set(p.group, list)
    })
    return Array.from(groups.entries())
  }, [permissionCatalog])

  const stats = useMemo(
    () => ({
      totalRoles: roles.length,
      activeRoles: roles.filter((r) => r.isActive).length,
      totalStaff: staff.length,
      totalPermissions: permissionCatalog.length,
    }),
    [roles, staff, permissionCatalog]
  )

  const openCreateRole = () => {
    setEditingRole(null)
    setRoleForm({
      name: '',
      description: '',
      isActive: true,
      permissions: ['dashboard.view'],
    })
    setRoleError('')
    setRoleModalOpen(true)
  }

  const openEditRole = (role) => {
    setEditingRole(role)
    setRoleForm({
      name: role.name || '',
      description: role.description || '',
      isActive: Boolean(role.isActive),
      permissions: Array.isArray(role.permissions) ? [...role.permissions] : [],
    })
    setRoleError('')
    setRoleModalOpen(true)
  }

  const togglePermissionKey = (key) => {
    setRoleForm((prev) => {
      const exists = prev.permissions.includes(key)
      return {
        ...prev,
        permissions: exists
          ? prev.permissions.filter((p) => p !== key)
          : [...prev.permissions, key],
      }
    })
  }

  const handleSaveRole = async (e) => {
    e.preventDefault()
    if (!roleForm.name.trim()) {
      setRoleError('Role name is required.')
      return
    }
    setRoleError('')
    setSaving(true)
    try {
      if (editingRole) {
        const data = await updateAdminRole(editingRole._id, roleForm)
        toast.success(data.message || 'Role updated')
      } else {
        const data = await createAdminRole(roleForm)
        toast.success(data.message || 'Role created')
      }
      setRoleModalOpen(false)
      loadData()
    } catch (err) {
      setRoleError(extractApiError(err, 'Failed to save role'))
    } finally {
      setSaving(false)
    }
  }

  const handleAssignStaffRole = (member, nextRoleId) => {
    const targetRole = roles.find((r) => r._id === nextRoleId)
    if (!targetRole) return
    setConfirmAction({
      title: 'Confirm Privilege Role Assignment',
      tone: targetRole.slug === 'SUPER_ADMIN' ? 'danger' : 'primary',
      message: `Assign role "${targetRole.name}" (${targetRole.slug}) to ${member.name} (${member.email})? Only Super Administrators can modify privileged roles.`,
      confirmLabel: 'Assign Role',
      onConfirm: async () => {
        setSaving(true)
        try {
          const data = await assignAdminUserRole(member._id, { roleId: nextRoleId })
          toast.success(data.message || 'Role assigned')
          setConfirmAction(null)
          loadData()
        } catch (err) {
          toast.error(extractApiError(err, 'Unable to assign role'))
        } finally {
          setSaving(false)
        }
      },
    })
  }

  return (
    <div>
      <header className="adm-page-head">
        <div>
          <span className="adm-eyebrow">
            <ShieldCheck size={13} /> ACCESS GOVERNANCE (RBAC)
          </span>
          <h1 className="adm-page-title">Roles & Permissions</h1>
          <p className="adm-page-subtitle">
            Define granular permissions backed by MongoDB and govern administrative staff role assignments.
          </p>
        </div>
        <div className="adm-head-actions">
          <span className="adm-badge adm-badge--success">
            <Database size={12} /> Live MongoDB Data
          </span>
          <button
            type="button"
            className="adm-btn adm-btn--secondary adm-btn--sm"
            onClick={loadData}
            disabled={loading}
          >
            <RefreshCw size={14} /> Refresh
          </button>
          <button type="button" className="adm-btn adm-btn--primary" onClick={openCreateRole}>
            <Plus size={16} /> Create Role
          </button>
        </div>
      </header>

      <section className="adm-kpi-grid adm-kpi-grid--4">
        <StatCard
          label="Configured Roles"
          value={stats.totalRoles}
          icon={KeyRound}
          subtitle={`${stats.activeRoles} active`}
        />
        <StatCard
          label="Permission Catalog"
          value={stats.totalPermissions}
          icon={CheckSquare}
          tone="blue"
          subtitle="Enforced on API routes"
        />
        <StatCard
          label="Admin Accounts"
          value={stats.totalStaff}
          icon={Users}
          tone="success"
          subtitle="Governed by RBAC"
        />
        <StatCard
          label="Audit Protection"
          value="Strict"
          icon={ShieldCheck}
          subtitle="All changes logged"
        />
      </section>

      <div className="adm-tabs" role="tablist" aria-label="RBAC sections">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'roles'}
          className={`adm-tab-btn ${activeTab === 'roles' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('roles')}
        >
          <KeyRound size={15} /> Roles & Matrix ({roles.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'staff'}
          className={`adm-tab-btn ${activeTab === 'staff' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('staff')}
        >
          <UserCog size={15} /> Staff Assignments ({staff.length})
        </button>
      </div>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {[0, 1, 2, 3].map((slot) => (
            <div key={slot} className="adm-skeleton" style={{ height: 64 }} />
          ))}
        </div>
      ) : error ? (
        <div className="adm-empty-state">
          <span className="adm-empty-icon">
            <AlertTriangle size={24} />
          </span>
          <h3>RBAC Access Notice</h3>
          <p>{error}</p>
        </div>
      ) : activeTab === 'roles' ? (
        <section className="adm-card adm-card--glass">
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Role</th>
                  <th>Permissions</th>
                  <th>Assigned Admins</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {roles.map((role) => (
                  <tr key={role._id}>
                    <td>
                      <strong style={{ display: 'block', fontSize: 13.5 }}>
                        {role.name}{' '}
                        {role.isSystemRole && (
                          <span className="adm-badge adm-badge--blue" style={{ marginLeft: 6 }}>
                            System
                          </span>
                        )}
                      </strong>
                      <span style={{ fontSize: 11.5, color: '#64748b' }}>
                        {role.slug} — {role.description}
                      </span>
                    </td>
                    <td>
                      <strong>{role.permissions?.length || 0}</strong> / {permissionCatalog.length}
                    </td>
                    <td>{role.assignedUsersCount || 0}</td>
                    <td>
                      <button
                        type="button"
                        className={`adm-badge ${
                          role.isActive ? 'adm-badge--success' : 'adm-badge--danger'
                        }`}
                        style={{ cursor: role.slug === 'SUPER_ADMIN' ? 'default' : 'pointer' }}
                        disabled={role.slug === 'SUPER_ADMIN'}
                        onClick={() =>
                          setConfirmAction({
                            title: role.isActive ? 'Deactivate Role' : 'Activate Role',
                            tone: role.isActive ? 'danger' : 'primary',
                            message: `${role.isActive ? 'Deactivate' : 'Activate'} role ${role.name}?`,
                            confirmLabel: role.isActive ? 'Deactivate' : 'Activate',
                            onConfirm: async () => {
                              setSaving(true)
                              try {
                                const data = await toggleAdminRoleStatus(role._id, !role.isActive)
                                toast.success(data.message || 'Status updated')
                                setConfirmAction(null)
                                loadData()
                              } catch (err) {
                                toast.error(extractApiError(err, 'Failed to update role status'))
                              } finally {
                                setSaving(false)
                              }
                            },
                          })
                        }
                      >
                        {role.isActive ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div className="adm-row-actions">
                        <button
                          type="button"
                          className="adm-icon-btn"
                          title="Edit role & permissions"
                          onClick={() => openEditRole(role)}
                        >
                          <Edit3 size={15} />
                        </button>
                        {!role.isSystemRole && (
                          <button
                            type="button"
                            className="adm-icon-btn adm-icon-btn--danger"
                            title="Delete custom role"
                            onClick={() =>
                              setConfirmAction({
                                title: 'Delete Custom Role',
                                tone: 'danger',
                                message: `Delete custom role "${role.name}"? Assigned users must be reassigned first.`,
                                confirmLabel: 'Delete Role',
                                onConfirm: async () => {
                                  setSaving(true)
                                  try {
                                    const data = await deleteAdminRole(role._id)
                                    toast.success(data.message || 'Role deleted')
                                    setConfirmAction(null)
                                    loadData()
                                  } catch (err) {
                                    toast.error(extractApiError(err, 'Unable to delete role'))
                                  } finally {
                                    setSaving(false)
                                  }
                                },
                              })
                            }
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
        </section>
      ) : (
        <section className="adm-card adm-card--glass">
          <div className="adm-toolbar">
            <div className="adm-toolbar-search">
              <Search size={16} />
              <input
                type="search"
                className="adm-input"
                placeholder="Search admin name or email..."
                value={staffSearch}
                onChange={(e) => setStaffSearch(e.target.value)}
                aria-label="Search admin staff"
              />
            </div>
          </div>

          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Administrator</th>
                  <th>Current Role</th>
                  <th>Super Admin</th>
                  <th>Assign RBAC Role</th>
                </tr>
              </thead>
              <tbody>
                {staff.map((member) => (
                  <tr key={member._id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span className="adm-avatar">{getInitials(member.name)}</span>
                        <div>
                          <strong style={{ display: 'block', fontSize: 13.5 }}>{member.name}</strong>
                          <span style={{ fontSize: 11.5, color: '#64748b' }}>{member.email}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="adm-badge adm-badge--blue">
                        {member.adminRole?.name || (member.isSuperAdmin ? 'Super Admin' : 'Legacy Admin')}
                      </span>
                    </td>
                    <td>{member.isSuperAdmin ? 'Yes' : 'No'}</td>
                    <td>
                      <select
                        className="adm-select"
                        style={{ minWidth: 190 }}
                        value={member.adminRole?._id || ''}
                        onChange={(e) => {
                          if (e.target.value) handleAssignStaffRole(member, e.target.value)
                        }}
                        aria-label={`Assign role to ${member.name}`}
                      >
                        <option value="">-- Select Role --</option>
                        {roles
                          .filter((r) => r.isActive)
                          .map((r) => (
                            <option key={r._id} value={r._id}>
                              {r.name} ({r.slug})
                            </option>
                          ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ROLE EDITOR MODAL */}
      <AnimatePresence>
        {roleModalOpen && (
          <motion.div
            className="adm-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setRoleModalOpen(false)}
          >
            <motion.div
              className="adm-modal adm-modal--lg"
              role="dialog"
              aria-modal="true"
              aria-labelledby="adm-role-modal-title"
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="adm-modal-head">
                <h3 id="adm-role-modal-title">
                  {editingRole ? `Edit Role: ${editingRole.name}` : 'Create Custom Role'}
                </h3>
                <button
                  type="button"
                  className="adm-icon-btn"
                  onClick={() => setRoleModalOpen(false)}
                >
                  <X size={16} />
                </button>
              </div>

              <form onSubmit={handleSaveRole}>
                <div className="adm-modal-body adm-form-stack">
                  <div className="adm-form-grid-2">
                    <label className="adm-field">
                      <span>Role Name *</span>
                      <input
                        type="text"
                        className="adm-input"
                        value={roleForm.name}
                        onChange={(e) =>
                          setRoleForm((prev) => ({ ...prev, name: e.target.value }))
                        }
                        required
                      />
                    </label>
                    <label className="adm-field">
                      <span>Description</span>
                      <input
                        type="text"
                        className="adm-input"
                        value={roleForm.description}
                        onChange={(e) =>
                          setRoleForm((prev) => ({ ...prev, description: e.target.value }))
                        }
                      />
                    </label>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ fontSize: 13 }}>
                      Permissions ({roleForm.permissions.length} / {permissionCatalog.length})
                    </strong>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        type="button"
                        className="adm-btn adm-btn--secondary adm-btn--sm"
                        onClick={() =>
                          setRoleForm((prev) => ({
                            ...prev,
                            permissions: permissionCatalog.map((p) => p.key),
                          }))
                        }
                      >
                        Select All
                      </button>
                      <button
                        type="button"
                        className="adm-btn adm-btn--secondary adm-btn--sm"
                        onClick={() => setRoleForm((prev) => ({ ...prev, permissions: [] }))}
                      >
                        Clear All
                      </button>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
                    {groupedCatalog.map(([group, perms]) => (
                      <div key={group} className="adm-card" style={{ padding: 12 }}>
                        <div style={{ fontSize: 11, fontWeight: 800, color: '#2563eb', marginBottom: 8 }}>
                          {group.toUpperCase()}
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                          {perms.map((p) => (
                            <label
                              key={p.key}
                              style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5 }}
                            >
                              <input
                                type="checkbox"
                                checked={roleForm.permissions.includes(p.key)}
                                onChange={() => togglePermissionKey(p.key)}
                              />
                              <span>{p.label}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>

                  {roleError && <div className="adm-login-error">{roleError}</div>}
                </div>

                <div className="adm-modal-foot">
                  <button
                    type="button"
                    className="adm-btn adm-btn--secondary"
                    onClick={() => setRoleModalOpen(false)}
                    disabled={saving}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="adm-btn adm-btn--primary" disabled={saving}>
                    {saving ? 'Saving...' : editingRole ? 'Save Role' : 'Create Role'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmModal
        open={Boolean(confirmAction)}
        title={confirmAction?.title || 'Confirm Action'}
        tone={confirmAction?.tone || 'primary'}
        loading={saving}
        message={confirmAction?.message || ''}
        confirmLabel={confirmAction?.confirmLabel || 'Confirm'}
        onConfirm={() => confirmAction?.onConfirm?.()}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  )
}

export default AdminRolesPage
