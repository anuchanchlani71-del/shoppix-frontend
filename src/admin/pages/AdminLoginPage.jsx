import { Component, lazy, Suspense, useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAdminAuth } from '../context/adminContexts'
import { extractApiError } from '../services/adminApi'

const ShoppixBagScene = lazy(() => import('../components/three/ShoppixBagScene'))

class ThreeErrorBoundary extends Component {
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
            <ShieldCheck size={34} />
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

function AdminLoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { isAuthenticated, login } = useAdminAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const redirectTarget = location.state?.from || '/admin/dashboard'

  useEffect(() => {
    if (isAuthenticated) {
      navigate(redirectTarget, { replace: true })
    }
  }, [isAuthenticated, navigate, redirectTarget])

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')

    if (!email.trim() || !password) {
      setError('Enter your administrator email and password.')
      return
    }

    setLoading(true)
    try {
      await login({ email: email.trim(), password })
      toast.success('Welcome to SHOPPIX Admin')
      navigate(redirectTarget, { replace: true })
    } catch (err) {
      setError(extractApiError(err, 'Unable to sign in to admin console.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="adm-login-page">
      <motion.div
        className="adm-login-shell"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="adm-login-visual">
          <a href="/" className="adm-login-visual-brand">
            SHOP<span>PIX.</span>
          </a>

          <div className="adm-login-visual-copy">
            <span className="adm-badge" style={{ background: 'rgba(255,255,255,0.14)', color: '#fff', borderColor: 'rgba(255,255,255,0.24)' }}>
              <ShieldCheck size={13} /> ADMIN CONSOLE
            </span>
            <h1>Manage your storefront with clarity.</h1>
            <p>
              Real-time product catalog, categories, inventory health, and analytics
              powered by your SHOPPIX backend.
            </p>
          </div>

          <div className="adm-login-3d-stage">
            <ThreeErrorBoundary>
              <Suspense
                fallback={
                  <div className="adm-3d-fallback" aria-hidden="true">
                    <div className="adm-3d-fallback-bag">
                      <ShieldCheck size={34} />
                    </div>
                  </div>
                }
              >
                <ShoppixBagScene variant="login" enabled />
              </Suspense>
            </ThreeErrorBoundary>
          </div>
        </div>

        <div className="adm-login-form-pane">
          <div className="adm-login-form-head">
            <span className="adm-eyebrow">
              <Lock size={13} /> PROTECTED ACCESS
            </span>
            <h2>Admin Sign In</h2>
            <p>Sign in with an account holding administrator role privileges.</p>
          </div>

          <form className="adm-login-form" onSubmit={handleSubmit}>
            <div className="adm-field">
              <label className="adm-label" htmlFor="adm-login-email">
                Administrator Email
              </label>
              <input
                id="adm-login-email"
                className="adm-input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@shoppix.com"
                autoComplete="email"
                required
              />
            </div>

            <div className="adm-field">
              <label className="adm-label" htmlFor="adm-login-password">
                Password
              </label>
              <div className="adm-password-wrap">
                <input
                  id="adm-login-password"
                  className="adm-input"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="adm-password-toggle"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="adm-login-error" role="alert">
                {error}
              </div>
            )}

            <motion.button
              type="submit"
              className="adm-btn adm-btn--primary"
              style={{ width: '100%', minHeight: 46, marginTop: 4 }}
              disabled={loading}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
            >
              {loading ? 'Signing in...' : 'Access Admin Panel'}
              <ArrowRight size={16} />
            </motion.button>
          </form>

          <div
            style={{
              marginTop: 26,
              paddingTop: 18,
              borderTop: '1px solid #f1f5f9',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: 13,
              color: '#64748b',
            }}
          >
            <span>Customer looking to shop?</span>
            <a href="/" style={{ color: '#2563eb', fontWeight: 700, textDecoration: 'none' }}>
              Return to Storefront →
            </a>
          </div>
        </div>
      </motion.div>
    </div>
  )
}

export default AdminLoginPage
