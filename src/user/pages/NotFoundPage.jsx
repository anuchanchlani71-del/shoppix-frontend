import { useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { attachMagneticButton } from '../utils/gsapSetup'
import './NotFoundPage.css'

function NotFoundPage({ onNavigate }) {
  const pageRef = useRef(null)

  useEffect(() => {
    const scope = pageRef.current
    if (!scope) return undefined
    const cleanup = attachMagneticButton(scope.querySelectorAll('.not-found-btn'), 0.2)
    return () => cleanup()
  }, [])

  return (
    <main className="not-found-page" ref={pageRef}>
      <div className="not-found-orb not-found-orb--one" aria-hidden="true" />
      <div className="not-found-orb not-found-orb--two" aria-hidden="true" />

      <motion.section
        className="not-found-card"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="not-found-illustration" aria-hidden="true">
          <svg viewBox="0 0 220 170" fill="none">
            <rect x="28" y="24" width="164" height="122" rx="24" fill="#EFF6FF" />
            <circle cx="164" cy="48" r="18" fill="#DBEAFE" />
            <circle cx="58" cy="122" r="12" fill="#DBEAFE" />
            <path
              d="M84 68V59C84 44.6406 95.6406 33 110 33C124.359 33 136 44.6406 136 59V68"
              stroke="#2563EB"
              strokeWidth="6"
              strokeLinecap="round"
            />
            <path
              d="M66 68H154L146.5 130C145.7 136.6 140.1 141.5 133.5 141.5H86.5C79.9 141.5 74.3 136.6 73.5 130L66 68Z"
              fill="#FFFFFF"
              stroke="#172554"
              strokeWidth="5"
              strokeLinejoin="round"
            />
            <circle cx="96" cy="96" r="4" fill="#172554" />
            <circle cx="124" cy="96" r="4" fill="#172554" />
            <path
              d="M99 116C104 110 116 110 121 116"
              stroke="#2563EB"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
          </svg>
        </div>

        <span className="not-found-eyebrow">PAGE NOT FOUND</span>
        <h1 className="not-found-code">404</h1>
        <h2 className="not-found-title">This page wandered off the rack.</h2>
        <p className="not-found-text">
          The page you’re looking for may have been moved, removed, or the link might be mistyped.
          Let’s take you back to the collection.
        </p>

        <div className="not-found-actions">
          <button
            type="button"
            className="not-found-btn not-found-btn--primary"
            onClick={() => onNavigate('/')}
          >
            <span aria-hidden="true">←</span> Back to Home
          </button>
          <button
            type="button"
            className="not-found-btn not-found-btn--secondary"
            onClick={() => onNavigate('/shop')}
          >
            Browse Shop <span aria-hidden="true">→</span>
          </button>
        </div>
      </motion.section>
    </main>
  )
}

export default NotFoundPage
