import { useState } from 'react'
import axios from 'axios'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import AuthLayout, { PasswordField } from '../layouts/AuthLayout'
import { syncWishlistFromBackend } from '../services/wishlistService'

function LoginPage({ onNavigate }) {
  const [feedback, setFeedback] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setFeedback('')

    const formData = new FormData(event.currentTarget)
    const email = String(formData.get('email') || '').trim()
    const password = formData.get('password')

    setLoading(true)
    try {
      const { data } = await axios.post('http://localhost:5000/api/users/login', {
        email,
        password,
      })

      if (!data?.token) {
        setFeedback(data?.message || 'Login response did not include a token.')
        return
      }

      localStorage.setItem('token', data.token)
      if (data?.user) {
        localStorage.setItem('user', JSON.stringify(data.user))
      }
      await syncWishlistFromBackend()
      window.dispatchEvent(new Event('shoppix-auth-change'))
   toast.success(data?.message || 'Login successful!')

setTimeout(() => {
  onNavigate('/')
}, 1000)
    } catch (error) {
      setFeedback(
        error.response?.data?.message ||
        'Unable to connect to the server. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout onNavigate={onNavigate} variant="login">
      <div className="auth-heading">
        <span className="auth-eyebrow">WELCOME BACK</span>
        <h2>Sign in to your account</h2>
        <p>Pick up where you left off and find something you love.</p>
      </div>

      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="auth-field">
          <label htmlFor="login-email">Email address</label>
          <input
            id="login-email"
            name="email"
            type="email"
            placeholder="you@example.com"
            autoComplete="email"
            required
          />
        </div>

        <PasswordField
          id="login-password"
          name="password"
          label="Password"
          autoComplete="current-password"
        />

        <div className="auth-form-options">
          <label className="auth-checkbox">
            <input type="checkbox" name="rememberMe" />
            <span>Remember me</span>
          </label>
          <a
            className="auth-link"
            href="/forgot-password"
            onClick={(event) => {
              event.preventDefault()
              onNavigate('/forgot-password')
            }}
          >
            Forgot password?
          </a>
        </div>

        <motion.button
          className="auth-submit"
          type="submit"
          disabled={loading}
          aria-busy={loading}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          {loading ? 'Signing In...' : 'Sign In'} <span aria-hidden="true">→</span>
        </motion.button>

        {feedback && <p className="auth-feedback" role="status">{feedback}</p>}
      </form>

      <p className="auth-switch">
        Don’t have an account?{' '}
        <a
          href="/register"
          onClick={(event) => {
            event.preventDefault()
            onNavigate('/register')
          }}
        >
          Create one
        </a>
      </p>
    </AuthLayout>
  )
}

export default LoginPage
