import { useEffect, useState } from 'react'
import axios from 'axios'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import './ProfilePage.css'

const profileUrl = 'http://localhost:5000/api/users/profile'

function ProfilePage({ onNavigate }) {
  const [profile, setProfile] = useState(null)
  const [draft, setDraft] = useState({ name: '', email: '', phone: '' })
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('token')))
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState(() => window.location.hash === '#settings')
  const [requiresLogin, setRequiresLogin] = useState(() => !localStorage.getItem('token'))
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    const syncSectionFromHash = () => {
      const hash = window.location.hash
      if (hash === '#settings') {
        setEditing(true)
        setTimeout(() => {
          document.getElementById('settings')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }, 120)
      } else if (hash === '#orders') {
        setTimeout(() => {
          document.getElementById('orders')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }, 120)
      }
    }

    syncSectionFromHash()
    window.addEventListener('hashchange', syncSectionFromHash)
    return () => window.removeEventListener('hashchange', syncSectionFromHash)
  }, [loading])

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) return undefined

    let cancelled = false
    axios.get(profileUrl, {
      headers: { Authorization: `Bearer ${token}` },
    }).then(({ data }) => {
      if (cancelled) return
      if (!data?.user) throw new Error('The server did not return profile information.')
      setProfile(data.user)
      localStorage.setItem('user', JSON.stringify(data.user))
      window.dispatchEvent(new Event('shoppix-auth-change'))
      setDraft({
        name: data.user.name || '',
        email: data.user.email || '',
        phone: data.user.phone || '',
      })
    }).catch((requestError) => {
      if (cancelled) return
      if (requestError.response?.status === 401) {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        window.dispatchEvent(new Event('shoppix-auth-change'))
        setRequiresLogin(true)
        setError('Your session has expired. Please log in again.')
        return
      }
      setError(
        requestError.response?.data?.message ||
        requestError.message ||
        'Unable to load your profile. Please try again.'
      )
    }).finally(() => {
      if (!cancelled) setLoading(false)
    })

    return () => {
      cancelled = true
    }
  }, [])

  const handleEdit = () => {
    setDraft({
      name: profile.name || '',
      email: profile.email || '',
      phone: profile.phone || '',
    })
    setEditing(true)
    setError('')
    setNotice('')
  }

  const handleCancel = () => {
    setDraft({
      name: profile.name || '',
      email: profile.email || '',
      phone: profile.phone || '',
    })
    setEditing(false)
    setError('')
  }

  const handleSave = async (event) => {
    event.preventDefault()
    const token = localStorage.getItem('token')
    if (!token) {
      setRequiresLogin(true)
      return
    }

    setSaving(true)
    setError('')
    setNotice('')
    try {
      const { data } = await axios.put(profileUrl, {
        name: draft.name.trim(),
        email: draft.email.trim(),
        phone: draft.phone.trim(),
      }, {
        headers: { Authorization: `Bearer ${token}` },
      })

      setProfile(data.user)
      localStorage.setItem('user', JSON.stringify(data.user))
      window.dispatchEvent(new Event('shoppix-auth-change'))
      setDraft({
        name: data.user.name || '',
        email: data.user.email || '',
        phone: data.user.phone || '',
      })
      setEditing(false)
      const successMsg = data.message || 'Profile updated successfully.'
      setNotice(successMsg)
      toast.success(successMsg)
    } catch (requestError) {
      if (requestError.response?.status === 401) {
        localStorage.removeItem('token')
        setRequiresLogin(true)
      }
      setError(
        requestError.response?.data?.message ||
        'Unable to save profile changes. Please try again.'
      )
    } finally {
      setSaving(false)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    window.dispatchEvent(new Event('shoppix-auth-change'))
    onNavigate('/login')
  }

  if (loading) {
    return (
      <main className="profile-page">
        <div className="profile-state" role="status">Loading your account...</div>
      </main>
    )
  }

  if (requiresLogin || !profile) {
    return (
      <main className="profile-page">
        <section className="profile-login-prompt">
          <span className="profile-eyebrow">MY ACCOUNT</span>
          <h1>Sign in to view your account</h1>
          <p>{error || 'Log in to see and update your profile information.'}</p>
          <button type="button" className="profile-primary-button" onClick={() => onNavigate('/login')}>
            Go to Login <span aria-hidden="true">→</span>
          </button>
        </section>
      </main>
    )
  }

  const initials = profile.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('')
    .toUpperCase()

  return (
    <main className="profile-page">
      <div className="profile-container">
        <motion.header
          className="profile-header"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
        >
          <div>
            <span className="profile-eyebrow">SHOPPIX ACCOUNT</span>
            <h1>My Account</h1>
            <p>Manage your personal information and account access.</p>
          </div>
          <button type="button" className="profile-logout-button" onClick={handleLogout}>
            Log Out
          </button>
        </motion.header>

        <section className="profile-layout">
          <aside className="profile-summary-card">
            <div className="profile-avatar" role="img" aria-label={`${initials || 'U'} profile initials`}>
              {initials || 'U'}
            </div>
            <h2>{profile.name}</h2>
            <p>{profile.email}</p>
            <span className="profile-account-label">SHOPPIX Member</span>
          </aside>

          <section className="profile-details-card" id="settings">
            <div className="profile-card-heading">
              <div>
                <span className="profile-eyebrow">PERSONAL DETAILS</span>
                <h2>Profile Information</h2>
              </div>
              {!editing && (
                <button type="button" className="profile-edit-button" onClick={handleEdit}>
                  Edit Profile
                </button>
              )}
            </div>

            {notice && <p className="profile-notice" role="status">{notice}</p>}
            {error && <p className="profile-error" role="alert">{error}</p>}

            {editing ? (
              <form className="profile-form" onSubmit={handleSave}>
                <label>
                  Full name
                  <input
                    type="text"
                    autoComplete="name"
                    value={draft.name}
                    onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                    minLength={2}
                    maxLength={100}
                    required
                  />
                </label>
                <label>
                  Email address
                  <input
                    type="email"
                    autoComplete="email"
                    value={draft.email}
                    onChange={(event) => setDraft({ ...draft, email: event.target.value })}
                    maxLength={254}
                    required
                  />
                </label>
                <label>
                  Phone number <span className="profile-optional">(optional)</span>
                  <input
                    type="tel"
                    autoComplete="tel"
                    value={draft.phone}
                    onChange={(event) => setDraft({ ...draft, phone: event.target.value })}
                    maxLength={20}
                  />
                </label>
                <div className="profile-form-actions">
                  <button type="button" className="profile-cancel-button" onClick={handleCancel} disabled={saving}>
                    Cancel
                  </button>
                  <button type="submit" className="profile-primary-button" disabled={saving} aria-busy={saving}>
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            ) : (
              <dl className="profile-field-list">
                <div>
                  <dt>Full name</dt>
                  <dd>{profile.name}</dd>
                </div>
                <div>
                  <dt>Email address</dt>
                  <dd>{profile.email}</dd>
                </div>
                <div>
                  <dt>Phone number</dt>
                  <dd>{profile.phone || 'Not provided'}</dd>
                </div>
              </dl>
            )}
          </section>
        </section>

        <section className="profile-orders-card" id="orders">
          <div className="profile-card-heading">
            <div>
              <span className="profile-eyebrow">PURCHASE HISTORY</span>
              <h2>My Orders</h2>
            </div>
          </div>
          <div className="profile-orders-empty">
            <span aria-hidden="true">▤</span>
            <h3>Order history is not available yet</h3>
            <p>The current SHOPPIX backend does not track orders, so there are no order records to show.</p>
          </div>
        </section>
      </div>
    </main>
  )
}

export default ProfilePage
