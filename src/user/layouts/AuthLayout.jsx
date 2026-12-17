import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { attach3DTilt, attachMagneticButton } from '../utils/gsapSetup'
import './Auth.css'

function AuthLayout({ children, onNavigate, variant }) {
  const isRegister = variant === 'register'
  const shellRef = useRef(null)

  useEffect(() => {
    const scope = shellRef.current
    if (!scope) return undefined

    const cleanups = [
      attach3DTilt(scope.querySelectorAll('.auth-visual-art'), {
        maxTilt: 5,
        liftY: -4,
        scale: 1.015,
      }),
      attachMagneticButton(scope.querySelectorAll('.auth-submit'), 0.2),
    ]

    return () => {
      cleanups.forEach((fn) => fn())
    }
  }, [variant])

  return (
    <motion.main
      className="auth-page"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
    >
      <div className="auth-shell" ref={shellRef}>
        <aside className="auth-visual">
          <a
            className="auth-brand"
            href="/"
            onClick={(event) => {
              event.preventDefault()
              onNavigate('/')
            }}
          >
            SHOP<span>PIX.</span>
          </a>

          <div className="auth-visual-copy">
            <span className="auth-eyebrow">YOUR STYLE, YOUR STORY</span>
            <h1>
              {isRegister ? (
                <>A little closer to your next favorite.</>
              ) : (
                <>Good taste.<br />Great finds.</>
              )}
            </h1>
            <p>
              Discover thoughtfully picked essentials and make every day a little more you.
            </p>
          </div>

          <div className="auth-visual-art">
            <img
              src="https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1000&auto=format&fit=crop&q=85"
              alt="A curated fashion collection"
            />
            <div className="auth-art-caption">
              <span>THE SHOPPIX EDIT</span>
              <strong>Find your next favorite</strong>
            </div>
          </div>

          <p className="auth-visual-foot">A better kind of everyday shopping.</p>
        </aside>

        <motion.section
          className="auth-card"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
        >
          {children}
        </motion.section>
      </div>
    </motion.main>
  )
}

export function PasswordField({
  id,
  label,
  name,
  autoComplete,
  placeholder = 'Enter your password',
}) {
  const [isVisible, setIsVisible] = useState(false)

  return (
    <div className="auth-field">
      <label htmlFor={id}>{label}</label>
      <div className="auth-password-wrap">
        <input
          id={id}
          name={name}
          type={isVisible ? 'text' : 'password'}
          placeholder={placeholder}
          autoComplete={autoComplete}
          minLength={8}
          required
        />
        <button
          className="auth-password-toggle"
          type="button"
          aria-label={isVisible ? 'Hide password' : 'Show password'}
          aria-pressed={isVisible}
          onClick={() => setIsVisible((visible) => !visible)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M2.5 12s3.2-6 9.5-6 9.5 6 9.5 6-3.2 6-9.5 6-9.5-6-9.5-6Z" />
            <circle cx="12" cy="12" r="2.6" />
            {isVisible && <path d="m4 4 16 16" />}
          </svg>
        </button>
      </div>
    </div>
  )
}

export default AuthLayout
