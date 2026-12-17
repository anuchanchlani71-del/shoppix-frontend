import { useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { animateCounter } from '../utils/adminGsap'

function StatCard({
  label,
  value,
  formatter = (v) => Math.round(v).toLocaleString('en-IN'),
  icon: Icon,
  tone = 'primary',
  subtitle,
  badge,
}) {
  const valueRef = useRef(null)

  useEffect(() => {
    const el = valueRef.current
    if (!el) return undefined

    if (typeof value === 'number') {
      const tween = animateCounter(el, value, formatter, 0.95)
      return () => {
        if (tween) tween.kill()
      }
    }

    el.textContent = value
    return undefined
  }, [value, formatter])

  const iconToneClass =
    tone === 'success'
      ? 'adm-stat-icon--success'
      : tone === 'warning'
        ? 'adm-stat-icon--warning'
        : tone === 'danger'
          ? 'adm-stat-icon--danger'
          : ''

  return (
    <motion.article
      className="adm-stat-card"
      whileHover={{ y: -4, transition: { duration: 0.22, ease: 'easeOut' } }}
    >
      <div className="adm-stat-top">
        <span className="adm-stat-label">{label}</span>
        {Icon && (
          <span className={`adm-stat-icon ${iconToneClass}`}>
            <Icon size={20} strokeWidth={2.1} />
          </span>
        )}
      </div>

      <div ref={valueRef} className="adm-stat-value">
        {typeof value === 'number' ? formatter(0) : value}
      </div>

      {(subtitle || badge) && (
        <div className="adm-stat-foot">
          <span>{subtitle}</span>
          {badge}
        </div>
      )}
    </motion.article>
  )
}

export default StatCard
