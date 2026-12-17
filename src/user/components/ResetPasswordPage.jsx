import { useState } from 'react'
import { motion } from 'framer-motion'
import AuthLayout, { PasswordField } from '../layouts/AuthLayout'

function ResetPasswordPage({ onNavigate }) {
  const [status, setStatus] = useState({ type: '', message: '' })

  const handleSubmit = (event) => {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const password = String(formData.get('password') || '')
    const confirmPassword = String(formData.get('confirmPassword') || '')

    if (password.length < 8) {
      setStatus({
        type: 'error',
        message: 'Password must be at least 8 characters long.',
      })
      return
    }

    if (password !== confirmPassword) {
      setStatus({
        type: 'error',
        message: 'Passwords do not match. Please re-enter both fields.',
      })
      return
    }

    setStatus({
      type: 'success',
      message: 'Your new password passes validation. You can now return to sign in.',
    })
  }

  return (
    <AuthLayout onNavigate={onNavigate} variant="login">
      <div className="auth-heading">
        <span className="auth-eyebrow">CREATE NEW PASSWORD</span>
        <h2>Reset your password</h2>
        <p>Choose a strong password you haven’t used recently.</p>
      </div>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <PasswordField
          id="reset-new-password"
          name="password"
          label="New password"
          autoComplete="new-password"
          placeholder="Minimum 8 characters"
        />

        <PasswordField
          id="reset-confirm-password"
          name="confirmPassword"
          label="Confirm password"
          autoComplete="new-password"
          placeholder="Re-enter your new password"
        />

        {status.message && (
          <motion.div
            className={`auth-status-banner auth-status-banner--${status.type}`}
            role={status.type === 'error' ? 'alert' : 'status'}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22 }}
          >
            <span className="auth-status-icon" aria-hidden="true">
              {status.type === 'success' ? '✓' : '!'}
            </span>
            <div>
              <strong>{status.type === 'success' ? 'Password updated' : 'Check your password'}</strong>
              <p>{status.message}</p>
            </div>
          </motion.div>
        )}

        <motion.button
          className="auth-submit"
          type="submit"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          Reset Password <span aria-hidden="true">→</span>
        </motion.button>
      </form>

      <p className="auth-switch">
        Ready to continue?{' '}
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

export default ResetPasswordPage
