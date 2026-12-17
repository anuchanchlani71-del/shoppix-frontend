import { useEffect, useRef } from 'react'
import {
  animate3DReveal,
  animateCardsStagger,
  attach3DTilt,
  gsap,
} from '../utils/gsapSetup'
import './WhyChooseUs.css'

const reasons = [
  {
    title: 'Premium Quality',
    text: 'Thoughtfully selected products made for everyday comfort, style and lasting value.',
    icon: '✦',
  },
  {
    title: 'Fast Delivery',
    text: 'Reliable shipping and careful packaging to get your favorites to your doorstep.',
    icon: '◆',
  },
  {
    title: 'Easy Returns',
    text: 'Shop confidently with a simple and customer-friendly returns experience.',
    icon: '↻',
  },
]

function WhyChooseUs({
  id,
  eyebrow = 'THE SHOPPIX DIFFERENCE',
  title = 'Why Choose Us',
  subtitle = 'A considered shopping experience built around quality, convenience and care.',
}) {
  const sectionRef = useRef(null)

  useEffect(() => {
    const scope = sectionRef.current
    if (!scope) return undefined

    const ctx = gsap.context(() => {
      animate3DReveal('.why-choose-heading > *', scope, {
        y: 22,
        rotateX: 6,
        stagger: 0.09,
        duration: 0.7,
      })

      animateCardsStagger('.why-choose-card', '.why-choose-grid', {
        y: 32,
        rotateX: 9,
        scale: 0.96,
        stagger: 0.12,
        duration: 0.76,
      })
    }, sectionRef)

    const cleanupTilt = attach3DTilt(scope.querySelectorAll('.why-choose-card'), {
      maxTilt: 7,
      liftY: -7,
      scale: 1.02,
    })

    return () => {
      cleanupTilt()
      ctx.revert()
    }
  }, [])

  return (
    <section className="why-choose-us" id={id} ref={sectionRef}>
      <div className="why-choose-heading">
        <span>{eyebrow}</span>
        <h2>{title}</h2>
        <p>{subtitle}</p>
      </div>
      <div className="why-choose-grid">
        {reasons.map((reason) => (
          <article className="why-choose-card" key={reason.title}>
            <span className="why-choose-icon" aria-hidden="true">{reason.icon}</span>
            <h3>{reason.title}</h3>
            <p>{reason.text}</p>
          </article>
        ))}
      </div>
    </section>
  )
}

export default WhyChooseUs
