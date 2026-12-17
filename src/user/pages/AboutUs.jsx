import { useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import WhyChooseUs from '../components/WhyChooseUs'
import {
  animate3DReveal,
  animateCardsStagger,
  animateFadeUp,
  animateScrollImageScale,
  animateSubtleParallax,
  attach3DTilt,
  attachMagneticButton,
  gsap,
} from '../utils/gsapSetup'
import './AboutUs.css'

const heroStagger = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.12, delayChildren: 0.08 },
  },
}

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
  },
}

const highlights = [
  { value: 'Curated', label: 'Every piece thoughtfully picked' },
  { value: '24/7', label: 'Dedicated customer support' },
  { value: '100%', label: 'Secure checkout experience' },
]

function AboutUs({ onNavigate }) {
  const aboutRef = useRef(null)

  useEffect(() => {
    const scope = aboutRef.current
    if (!scope) return undefined

    const ctx = gsap.context(() => {
      animateSubtleParallax('.about-hero-bg', '.about-hero', 12)
      animateSubtleParallax('.about-closing-glow', '.about-closing', -14)
      animateScrollImageScale('.about-image-frame img', '.about-story-section', 1.09, 1)

      animate3DReveal('.about-story-copy > *', '.about-story-copy', {
        y: 24,
        rotateX: 6,
        stagger: 0.09,
        duration: 0.72,
      })

      animateFadeUp('.about-story-pillars > div', '.about-story-pillars', {
        y: 16,
        stagger: 0.1,
        duration: 0.6,
      })

      animateCardsStagger('.about-purpose-card', '.about-purpose', {
        y: 30,
        rotateX: 8,
        scale: 0.97,
        stagger: 0.14,
        duration: 0.76,
      })

      animate3DReveal('.about-closing', '.about-closing-wrap', {
        y: 28,
        rotateX: 6,
        duration: 0.75,
      })
    }, aboutRef)

    const cleanups = [
      attach3DTilt(scope.querySelectorAll('.about-purpose-card, .about-stat-card'), {
        maxTilt: 5.5,
        liftY: -6,
        scale: 1.015,
      }),
      attach3DTilt(scope.querySelectorAll('.about-image-frame'), {
        maxTilt: 5,
        liftY: -4,
        scale: 1.01,
      }),
      attachMagneticButton(scope.querySelectorAll('.about-btn'), 0.22),
    ]

    return () => {
      cleanups.forEach((fn) => fn())
      ctx.revert()
    }
  }, [])

  return (
    <main className="about-page" ref={aboutRef}>
      {/* ANIMATED HERO SECTION */}
      <section className="about-hero">
        <div
          className="about-hero-bg"
          style={{
            backgroundImage:
              'linear-gradient(115deg, rgba(15, 23, 42, 0.9) 0%, rgba(23, 37, 84, 0.78) 50%, rgba(37, 99, 235, 0.42) 100%), url("https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1800&q=85")',
          }}
          aria-hidden="true"
        />
        <motion.div
          className="about-hero-orb about-hero-orb--one"
          aria-hidden="true"
          animate={{ y: [0, -18, 0], scale: [1, 1.06, 1] }}
          transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="about-hero-orb about-hero-orb--two"
          aria-hidden="true"
          animate={{ y: [0, 14, 0], x: [0, -10, 0] }}
          transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
        />

        <div className="about-hero-inner">
          <motion.div
            className="about-hero-content"
            variants={heroStagger}
            initial="hidden"
            animate="visible"
          >
            <motion.span className="about-pill" variants={fadeUp}>
              <span className="about-pill-dot" />
              A LITTLE ABOUT SHOPPIX
            </motion.span>

            <motion.h1 variants={fadeUp}>
              Good finds.
              <br />
              <span>Good feeling.</span>
            </motion.h1>

            <motion.p variants={fadeUp}>
              We make discovering everyday style feel thoughtful, seamless, and entirely your own—bringing
              curated fashion, essentials, and modern lifestyle picks into one inspiring destination.
            </motion.p>

            <motion.div className="about-hero-actions" variants={fadeUp}>
              <motion.button
                type="button"
                className="about-btn about-btn--primary"
                whileHover={{ y: -3, boxShadow: '0 16px 32px rgba(37, 99, 235, 0.35)' }}
                whileTap={{ scale: 0.97 }}
                onClick={() => onNavigate('/#categories')}
              >
                Explore the collection <span aria-hidden="true">→</span>
              </motion.button>
              <motion.button
                type="button"
                className="about-btn about-btn--ghost"
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => onNavigate('/contact')}
              >
                Get in touch
              </motion.button>
            </motion.div>
          </motion.div>

          <motion.div
            className="about-hero-stats"
            initial={{ opacity: 0, y: 26 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            {highlights.map((item) => (
              <div className="about-stat-card" key={item.value}>
                <strong>{item.value}</strong>
                <span>{item.label}</span>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* OUR STORY SECTION */}
      <section className="about-story-section">
        <div className="about-content about-story-grid">
          <motion.div
            className="about-story-media"
            initial={{ opacity: 0, x: -28 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="about-image-frame">
              <img
                src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=85"
                alt="Curated lifestyle and fashion showroom"
                loading="lazy"
              />
              <div className="about-image-overlay" />
            </div>
            <motion.div
              className="about-story-badge"
              animate={{ y: [0, -6, 0] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
            >
              <span className="about-story-mark">S.</span>
              <div>
                <strong>Crafted for Today</strong>
                <small>Curated everyday essentials</small>
              </div>
            </motion.div>
          </motion.div>

          <div className="about-story-copy">
            <span className="about-eyebrow">OUR STORY</span>
            <h2>Shopping should feel inspiring, not overwhelming.</h2>
            <p>
              SHOPPIX brings fashion, electronics, footwear, and everyday accessories together in one
              considered destination. Instead of endless clutter, we focus on versatile, dependable
              pieces that fit naturally into your routine and elevate your personal style.
            </p>
            <p>
              From clean product presentation to fast, transparent checkout, every detail of our
              platform is built to make browsing effortless and rewarding.
            </p>
            <div className="about-story-pillars">
              <div>
                <span aria-hidden="true">✦</span>
                <strong>Thoughtful Curation</strong>
              </div>
              <div>
                <span aria-hidden="true">✦</span>
                <strong>Modern Aesthetics</strong>
              </div>
              <div>
                <span aria-hidden="true">✦</span>
                <strong>Customer-First Care</strong>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* MISSION & VISION SECTION */}
      <section className="about-purpose-section">
        <div className="about-content about-purpose">
          <article className="about-purpose-card">
            <span className="about-purpose-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="8" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            </span>
            <span className="about-eyebrow">OUR MISSION</span>
            <h2>Make everyday discovery easier.</h2>
            <p>
              We aim to create a clear, welcoming shopping experience with a thoughtful mix of
              products and useful details, so finding your next favorite always feels simple and
              enjoyable.
            </p>
          </article>

          <article className="about-purpose-card about-purpose-card--blue">
            <span className="about-purpose-icon about-purpose-icon--light" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M2 12s3.8-6 10-6 10 6 10 6-3.8 6-10 6-10-6-10-6Z" />
                <circle cx="12" cy="12" r="2.8" />
              </svg>
            </span>
            <span className="about-eyebrow">OUR VISION</span>
            <h2>A more personal way to shop.</h2>
            <p>
              We imagine a destination where good design, everyday usefulness, and individual style
              come together in a way that feels seamless, trustworthy, and accessible to everyone.
            </p>
          </article>
        </div>
      </section>

      {/* WHY CHOOSE US */}
      <WhyChooseUs
        id="about-why-choose-us"
        eyebrow="THE SHOPPIX DIFFERENCE"
        title="Why Choose Us"
        subtitle="A considered experience from first click to doorstep delivery—built on quality, transparency, and care."
      />

      {/* CLOSING CTA SECTION */}
      <section className="about-closing-wrap">
        <section className="about-closing">
          <div className="about-closing-glow" aria-hidden="true" />
          <span className="about-eyebrow">YOUR STYLE, YOUR STORY</span>
          <h2>Find the pieces that feel like you.</h2>
          <p>
            Browse our latest arrivals and signature categories tailored for modern living.
          </p>
          <div className="about-closing-actions">
            <motion.button
              type="button"
              className="about-btn about-btn--white"
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => onNavigate('/')}
            >
              Start Shopping <span aria-hidden="true">→</span>
            </motion.button>
            <motion.button
              type="button"
              className="about-btn about-btn--outline-light"
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => onNavigate('/contact')}
            >
              Contact Support
            </motion.button>
          </div>
        </section>
      </section>
    </main>
  )
}

export default AboutUs
