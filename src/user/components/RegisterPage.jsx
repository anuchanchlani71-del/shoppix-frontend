import { useState } from 'react'
import axios from 'axios'
import { motion } from 'framer-motion'
import AuthLayout, { PasswordField } from '../layouts/AuthLayout'
import toast from 'react-hot-toast'

function RegisterPage({ onNavigate }) {
  const [feedback, setFeedback] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()

    const formData = new FormData(event.currentTarget)
    const password = formData.get('password')
    const confirmPassword = formData.get('confirmPassword')

    if (password !== confirmPassword) {
      setFeedback('Your passwords don’t match. Please check and try again.')
      return
    }

    setFeedback('')
    setLoading(true)
try {
  const { data } = await axios.post(
    'http://localhost:5000/api/users/register',
    {
      name: String(formData.get('fullName') || '').trim(),
      email: String(formData.get('email') || '').trim(),
      phone: String(formData.get('phone') || '').trim(),
      password,
      confirmPassword,
    }
  )

  toast.success(data?.message || 'Registration successful!')

  setTimeout(() => {
    onNavigate('/')
  }, 1000)

} catch (error) {

  toast.error(
    error.response?.data?.message ||
    'Unable to connect to the server. Please try again.'
  )

} finally {
  setLoading(false)
}
  }

  return (
    <AuthLayout onNavigate={onNavigate} variant="register">
      <div className="auth-heading">
        <span className="auth-eyebrow">JOIN THE COMMUNITY</span>
        <h2>Create your account</h2>
        <p>Save your favorites and make checkout a breeze.</p>
      </div>

      <form className="auth-form auth-form--register" onSubmit={handleSubmit}>
        <div className="auth-field">
          <label htmlFor="register-name">Full name</label>
          <input
            id="register-name"
            name="fullName"
            type="text"
            placeholder="Your full name"
            autoComplete="name"
            minLength={2}
            required
          />
        </div>

        <div className="auth-field">
          <label htmlFor="register-email">Email address</label>
          <input
            id="register-email"
            name="email"
            type="email"
            placeholder="you@example.com"
            autoComplete="email"
            required
          />
        </div>

        <div className="auth-field">
          <label htmlFor="register-phone">Phone number</label>
          <input
            id="register-phone"
            name="phone"
            type="tel"
            placeholder="+91 98765 43210"
            autoComplete="tel"
            minLength={7}
            maxLength={20}
            required
          />
        </div>

        <PasswordField
          id="register-password"
          name="password"
          label="Password"
          autoComplete="new-password"
        />

        <PasswordField
          id="register-confirm-password"
          name="confirmPassword"
          label="Confirm password"
          autoComplete="new-password"
          placeholder="Re-enter your password"
        />

        <label className="auth-checkbox auth-terms">
          <input type="checkbox" name="terms" required />
          <span>I agree to the Terms &amp; Conditions.</span>
        </label>

        <motion.button
          className="auth-submit"
          type="submit"
          disabled={loading}
          aria-busy={loading}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          {loading ? 'Creating Account...' : 'Create Account'} <span aria-hidden="true">→</span>
        </motion.button>

        {feedback && <p className="auth-feedback" role="status">{feedback}</p>}
      </form>

      <p className="auth-switch">
        Already have an account?{' '}
        <a
          href="/login"
          onClick={(event) => {
            event.preventDefault()
            onNavigate('/login')
          }}
        >
          Sign in
        </a>
      </p>
    </AuthLayout>
  )
}

export default RegisterPage
