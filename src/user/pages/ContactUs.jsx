import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { animate3DReveal, attach3DTilt, attachMagneticButton, gsap } from '../utils/gsapSetup'
import './ContactUs.css'

const supportEmail = 'support@shoppix.com'

const faqs = [
  {
    q: 'How long does shipping take?',
    a: 'Standard orders are dispatched within 1–2 business days and typically arrive within 3–5 business days depending on your location.',
  },
  {
    q: 'Do you offer free shipping?',
    a: 'Yes! Orders over ₹999 qualify for complimentary shipping across our serviceable locations.',
  },
  {
    q: 'What is your return and exchange policy?',
    a: 'We offer easy, hassle-free returns and exchanges on eligible items in unused condition with original tags and packaging.',
  },
  {
    q: 'How can I contact customer support?',
    a: 'Reach our support team anytime at support@shoppix.com or use the contact form above—our email support is available 24/7.',
  },
]

function ContactUs() {
  const [notice, setNotice] = useState('')
  const [openFaq, setOpenFaq] = useState(0)
  const contactRef = useRef(null)

  useEffect(() => {
    const scope = contactRef.current
    if (!scope) return undefined

    const ctx = gsap.context(() => {
      animate3DReveal('.contact-form', '.contact-content', {
        y: 26,
        rotateX: 5,
        duration: 0.72,
      })
    }, contactRef)

    const cleanups = [
      attach3DTilt(scope.querySelectorAll('.contact-info-card'), {
        maxTilt: 4.5,
        liftY: -4,
        scale: 1.015,
      }),
      attachMagneticButton(scope.querySelectorAll('.contact-submit'), 0.2),
    ]

    return () => {
      cleanups.forEach((fn) => fn())
      ctx.revert()
    }
  }, [])

  const handleSubmit = (event) => {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const name = String(formData.get('name') || '').trim()
    const email = String(formData.get('email') || '').trim()
    const subject = String(formData.get('subject') || '').trim()
    const message = String(formData.get('message') || '').trim()
    const body = `Name: ${name}\nEmail: ${email}\n\n${message}`

    setNotice('If an email app is configured, a draft will open for you to review and send.')
    toast.success('Email draft prepared!')
    window.location.href = `mailto:${supportEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
  }

  return (
    <main className="contact-page" ref={contactRef}>
      <motion.section
        className="contact-hero"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <span className="contact-eyebrow">WE’RE HERE TO HELP</span>
        <h1>Let’s talk.</h1>
        <p>Questions, feedback or a little help finding the right thing? Send us a message.</p>
      </motion.section>

      <section className="contact-content" id="support">
        <div className="contact-information">
          <span className="contact-eyebrow">HELP &amp; SUPPORT</span>
          <h2>Get in touch</h2>
          <p className="contact-intro">
            Reach our support team by email. Phone and postal address details have not been
            provided for this store.
          </p>

          <div className="contact-info-card">
            <span className="contact-info-icon" aria-hidden="true">@</span>
            <div>
              <strong>Email</strong>
              <a href={`mailto:${supportEmail}`}>{supportEmail}</a>
            </div>
          </div>
          <div className="contact-info-card">
            <span className="contact-info-icon" aria-hidden="true">☎</span>
            <div>
              <strong>Phone</strong>
              <span>Phone support details are not listed.</span>
            </div>
          </div>
          <div className="contact-info-card">
            <span className="contact-info-icon" aria-hidden="true">⌖</span>
            <div>
              <strong>Address</strong>
              <span>No public business address is listed.</span>
            </div>
          </div>

          <div className="contact-support-note">
            <span aria-hidden="true">✦</span>
            <p>Our existing store information lists email support as available 24/7.</p>
          </div>
        </div>

        <form className="contact-form" onSubmit={handleSubmit}>
          <div className="contact-form-heading">
            <span className="contact-eyebrow">SEND A MESSAGE</span>
            <h2>How can we help?</h2>
            <p>Complete the fields below and your email app will prepare a message to our team.</p>
          </div>

          <div className="contact-form-row">
            <label>
              Name
              <input name="name" type="text" autoComplete="name" required maxLength={100} />
            </label>
            <label>
              Email
              <input name="email" type="email" autoComplete="email" required maxLength={254} />
            </label>
          </div>
          <label>
            Subject
            <input name="subject" type="text" required maxLength={150} />
          </label>
          <label>
            Message
            <textarea name="message" rows="5" required maxLength={3000} />
          </label>
          <button type="submit" className="contact-submit">
            Prepare Email <span aria-hidden="true">→</span>
          </button>
          {notice && <p className="contact-notice" role="status">{notice}</p>}
        </form>
      </section>

      <section className="contact-faqs" id="faqs">
        <div className="contact-faqs-heading">
          <span className="contact-eyebrow">FREQUENTLY ASKED QUESTIONS</span>
          <h2>Quick answers for you</h2>
          <p>Everything you need to know about orders, shipping, and shopping with SHOPPIX.</p>
        </div>

        <div className="contact-faq-list">
          {faqs.map((item, index) => {
            const isOpen = openFaq === index
            return (
              <div key={item.q} className={`contact-faq-item ${isOpen ? 'is-open' : ''}`}>
                <button
                  type="button"
                  className="contact-faq-trigger"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaq(isOpen ? -1 : index)}
                >
                  <span>{item.q}</span>
                  <span className="contact-faq-plus" aria-hidden="true">
                    {isOpen ? '−' : '+'}
                  </span>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      className="contact-faq-body"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <p>{item.a}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )
          })}
        </div>
      </section>
    </main>
  )
}

export default ContactUs
