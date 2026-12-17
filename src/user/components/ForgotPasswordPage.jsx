import { useState } from 'react'
import { motion } from 'framer-motion'
import AuthLayout from '../layouts/AuthLayout'

function ForgotPasswordPage({ onNavigate }) {
  const [email, setEmail] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [validationMessage, setValidationMessage] = useState('')

  const handleSubmit = (event) => {
    event.preventDefault()
    const trimmed = email.trim()

    if (!trimmed) {
      setValidationMessage('Please enter your registered email address.')
      setSubmitted(false)
      return
    }

    setValidationMessage('')
    setSubmitted(true)
  }

  return (
    <AuthLayout onNavigate={onNavigate} variant="login">
      <div className="auth-heading">
        <span className="auth-eyebrow">ACCOUNT RECOVERY</span>
        <h2>Forgot your password?</h2>
        <p>Enter the email linked to your account and we’ll send a reset link.</p>
      </div>

      {submitted ? (
        <motion.div
          className="auth-status-banner auth-status-banner--success"
          role="status"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28 }}
        >
          <span className="auth-status-icon" aria-hidden="true">✓</span>
          <div>
            <strong>Reset link ready</strong>
            <p>
              If an account exists for <span>{email.trim()}</span>, password reset instructions have
              been prepared.
            </p>
            <div className="auth-status-links">
              <button
                type="button"
                className="auth-inline-action"
                onClick={() => setSubmitted(false)}
              >
                Use a different email
              </button>
              <a
                className="auth-link"
                href="/reset-password"
                onClick={(event) => {
                  event.preventDefault()
                  onNavigate('/reset-password')
                }}
              >
                Open Reset Password UI →
              </a>
            </div>
          </div>
        </motion.div>
      ) : (
        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="auth-field">
            <label htmlFor="forgot-email">Email address</label>
            <input
              id="forgot-email"
              name="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
          </div>

          {validationMessage && (
            <p className="auth-status-banner auth-status-banner--error" role="alert">
              {validationMessage}
            </p>
          )}

          <motion.button
            className="auth-submit"
            type="submit"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            Send Reset Link <span aria-hidden="true">→</span>
          </motion.button>
        </form>
      )}

      <p className="auth-switch">
        Remembered your password?{' '}
        <a
          href="/login"
          onClick={(event) => {
            event.preventDefault()
            onNavigate('/login')
          }}
        >
          Back to Login
        </a>
      </p>
    </AuthLayout>
  )
}

export default ForgotPasswordPage
