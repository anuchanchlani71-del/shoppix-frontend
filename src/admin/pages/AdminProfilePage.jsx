import { useState } from 'react'
import { motion } from 'framer-motion'
import { Eye, EyeOff, KeyRound, Lock, RotateCcw, Save, ShieldCheck, UserCog } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAdminAuth } from '../context/adminContexts'
import { getInitials } from '../utils/adminFormatters'

const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim())

function AdminProfileForm({ admin, saveProfile }) {
  const [draft, setDraft] = useState({
    name: admin?.name || '',
    email: admin?.email || '',
    phone: admin?.phone || '',
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleReset = () => {
    setDraft({
      name: admin?.name || '',
      email: admin?.email || '',
      phone: admin?.phone || '',
    })
    setError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')

    const name = draft.name.trim()
    const email = draft.email.trim()
    const phone = draft.phone.trim()

    if (name.length < 2) {
      setError('Full name must be at least 2 characters.')
      return
    }
    if (!isValidEmail(email)) {
      setError('Enter a valid email address.')
      return
    }
    if (phone && (phone.length < 7 || phone.length > 20)) {
      setError('Phone number must be between 7 and 20 characters.')
      return
    }

    setSaving(true)
    try {
      const res = await saveProfile({ name, email, phone })
      toast.success(res?.message || 'Admin profile updated')
    } catch (err) {
      setError(err.message || 'Unable to update profile')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="adm-form-stack" onSubmit={handleSubmit}>
      <div className="adm-field">
        <label className="adm-label" htmlFor="adm-prof-name">
          Full Name *
        </label>
        <input
          id="adm-prof-name"
          className="adm-input"
          value={draft.name}
          onChange={(e) => setDraft({ ...draft, name: e.target.value })}
          required
        />
      </div>

      <div className="adm-field">
        <label className="adm-label" htmlFor="adm-prof-email">
          Email Address *
        </label>
        <input
          id="adm-prof-email"
          className="adm-input"
          type="email"
          value={draft.email}
          onChange={(e) => setDraft({ ...draft, email: e.target.value })}
          required
        />
      </div>

      <div className="adm-field">
        <label className="adm-label" htmlFor="adm-prof-phone">
          Phone Number <span className="adm-label-hint">(optional, 7–20 chars)</span>
        </label>
        <input
          id="adm-prof-phone"
          className="adm-input"
          type="tel"
          value={draft.phone}
          onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
          placeholder="+91 98765 43210"
        />
      </div>

      {error && <div className="adm-login-error">{error}</div>}

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <motion.button
          type="submit"
          className="adm-btn adm-btn--primary"
          disabled={saving}
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
        >
          <Save size={16} />
          {saving ? 'Saving Changes...' : 'Save Profile'}
        </motion.button>
        <button
          type="button"
          className="adm-btn adm-btn--secondary"
          onClick={handleReset}
          disabled={saving}
        >
          <RotateCcw size={15} /> Reset
        </button>
      </div>
    </form>
  )
}

function ChangePasswordSampleForm() {
  const [form, setForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = (event) => {
    event.preventDefault()
    setError('')

    if (!form.currentPassword) {
      setError('Enter your current password.')
      return
    }
    if (form.newPassword.length < 8) {
      setError('New password must be at least 8 characters.')
      return
    }
    if (form.newPassword !== form.confirmPassword) {
      setError('New password and confirmation do not match.')
      return
    }
    if (form.newPassword === form.currentPassword) {
      setError('New password must differ from current password.')
      return
    }

    toast.success('Password validation passed (Sample UI Preview — backend unchanged)')
    setForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
  }

  return (
    <form className="adm-form-stack" onSubmit={handleSubmit}>
      <div className="adm-field">
        <label className="adm-label" htmlFor="adm-cur-pw">
          Current Password *
        </label>
        <div className="adm-password-wrap">
          <input
            id="adm-cur-pw"
            className="adm-input"
            type={showCurrent ? 'text' : 'password'}
            value={form.currentPassword}
            onChange={(e) => setForm({ ...form, currentPassword: e.target.value })}
            placeholder="Enter current password"
            autoComplete="current-password"
          />
          <button
            type="button"
            className="adm-password-toggle"
            aria-label={showCurrent ? 'Hide current password' : 'Show current password'}
            onClick={() => setShowCurrent((p) => !p)}
          >
            {showCurrent ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
      </div>

      <div className="adm-form-grid-2">
        <div className="adm-field">
          <label className="adm-label" htmlFor="adm-new-pw">
            New Password *
          </label>
          <div className="adm-password-wrap">
            <input
              id="adm-new-pw"
              className="adm-input"
              type={showNew ? 'text' : 'password'}
              value={form.newPassword}
              onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
              placeholder="Min 8 characters"
              autoComplete="new-password"
            />
            <button
              type="button"
              className="adm-password-toggle"
              aria-label={showNew ? 'Hide new password' : 'Show new password'}
              onClick={() => setShowNew((p) => !p)}
            >
              {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <div className="adm-field">
          <label className="adm-label" htmlFor="adm-conf-pw">
            Confirm New Password *
          </label>
          <input
            id="adm-conf-pw"
            className="adm-input"
            type={showNew ? 'text' : 'password'}
            value={form.confirmPassword}
            onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
            placeholder="Repeat new password"
            autoComplete="new-password"
          />
        </div>
      </div>

      {error && <div className="adm-login-error">{error}</div>}

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
        <button type="submit" className="adm-btn adm-btn--secondary">
          <KeyRound size={15} /> Validate Password Change (UI Preview)
        </button>
        <span className="adm-badge adm-badge--warning">Sample UI Only • No API Call</span>
      </div>
    </form>
  )
}

function AdminProfilePage() {
  const { admin, saveProfile } = useAdminAuth()

  return (
    <div>
      <header className="adm-page-head">
        <div>
          <span className="adm-eyebrow">
            <UserCog size={13} /> ACCOUNT MANAGEMENT
          </span>
          <h1 className="adm-page-title">Admin Profile</h1>
          <p className="adm-page-subtitle">
            Manage your live administrator profile synced with{' '}
            <span className="adm-code-pill">PUT /api/users/profile</span> and preview password security controls.
          </p>
        </div>
      </header>

      <div className="adm-settings-grid" style={{ marginBottom: 20 }}>
        <section
          className="adm-card adm-card--glass"
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            padding: 36,
          }}
        >
          <div
            className="adm-avatar"
            style={{ width: 88, height: 88, fontSize: 28, borderRadius: 24, marginBottom: 16 }}
          >
            {getInitials(admin?.name)}
          </div>
          <h2 style={{ fontSize: 22, fontWeight: 800, color: '#172554', marginBottom: 4 }}>
            {admin?.name || 'Administrator'}
          </h2>
          <p style={{ fontSize: 13.5, color: '#64748b', marginBottom: 6 }}>{admin?.email}</p>
          <p style={{ fontSize: 12.5, color: '#94a3b8', marginBottom: 14 }}>
            {admin?.phone || 'No phone number added'}
          </p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
            <span className="adm-badge adm-badge--blue">
              <ShieldCheck size={14} /> Role: {admin?.role || 'admin'}
            </span>
            <span className="adm-badge adm-badge--success">Live MongoDB Profile</span>
          </div>
        </section>

        <section className="adm-card adm-card--glass">
          <div className="adm-card-head">
            <div>
              <h2 className="adm-card-title">Edit Personal Details</h2>
              <p className="adm-card-desc">Validated changes save directly to MongoDB</p>
            </div>
            <span className="adm-badge adm-badge--success">Live API</span>
          </div>

          <AdminProfileForm
            key={`${admin?.id || 'anon'}-${admin?.name || ''}-${admin?.email || ''}`}
            admin={admin}
            saveProfile={saveProfile}
          />
        </section>
      </div>

      <section className="adm-card adm-card--glass">
        <div className="adm-card-head">
          <div>
            <h2 className="adm-card-title">
              <Lock size={16} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />
              Change Password
            </h2>
            <p className="adm-card-desc">
              Frontend password validation preview — backend password-change route is not connected
            </p>
          </div>
          <span className="adm-badge adm-badge--warning">Sample UI Mode</span>
        </div>

        <ChangePasswordSampleForm />
      </section>
    </div>
  )
}

export default AdminProfilePage
