import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)

export const canUsePointer3D = () =>
  typeof window !== 'undefined' &&
  !prefersReducedMotion() &&
  Boolean(window.matchMedia?.('(hover: hover) and (pointer: fine)').matches)

export const refreshAdminScrollTrigger = () => {
  requestAnimationFrame(() => {
    ScrollTrigger.refresh()
  })
}

export const animateDashboardEntrance = (targets, options = {}) => {
  if (!targets || prefersReducedMotion()) return null
  const { y = 22, duration = 0.62, stagger = 0.07, delay = 0 } = options
  return gsap.from(targets, {
    y,
    opacity: 0,
    duration,
    stagger,
    delay,
    ease: 'power3.out',
    clearProps: 'transform,opacity',
  })
}

export const animateAdminCardsReveal = (targets, trigger, options = {}) => {
  if (!targets || prefersReducedMotion()) return null
  const { y = 26, scale = 0.97, duration = 0.65, stagger = 0.08, start = 'top 88%' } = options
  return gsap.from(targets, {
    y,
    scale,
    opacity: 0,
    duration,
    stagger,
    ease: 'power3.out',
    clearProps: 'transform,opacity',
    scrollTrigger: trigger
      ? {
          trigger,
          start,
          once: true,
        }
      : undefined,
  })
}

export const animateCounter = (el, endValue, formatter = (v) => Math.round(v), duration = 1.05) => {
  if (!el) return null
  const numericEnd = Number(endValue) || 0

  if (prefersReducedMotion()) {
    el.textContent = formatter(numericEnd)
    return null
  }

  const counter = { val: 0 }
  return gsap.to(counter, {
    val: numericEnd,
    duration,
    ease: 'power2.out',
    onUpdate: () => {
      el.textContent = formatter(counter.val)
    },
    onComplete: () => {
      el.textContent = formatter(numericEnd)
    },
  })
}

export const animateChartBars = (targets, trigger) => {
  if (!targets || prefersReducedMotion()) return null
  return gsap.from(targets, {
    scaleY: 0,
    transformOrigin: 'bottom center',
    duration: 0.72,
    stagger: 0.06,
    ease: 'power3.out',
    clearProps: 'transform',
    scrollTrigger: trigger
      ? {
          trigger,
          start: 'top 88%',
          once: true,
        }
      : undefined,
  })
}

export const attachAdminCardTilt = (elements, options = {}) => {
  if (!canUsePointer3D()) return () => {}
  const list = gsap.utils.toArray(elements)
  if (list.length === 0) return () => {}

  const { maxTilt = 4.5, liftY = -4, scale = 1.01, perspective = 900, duration = 0.34 } = options

  const cleanups = list.map((el) => {
    gsap.set(el, { transformPerspective: perspective, transformStyle: 'preserve-3d' })
    const setRx = gsap.quickTo(el, 'rotateX', { duration, ease: 'power3.out' })
    const setRy = gsap.quickTo(el, 'rotateY', { duration, ease: 'power3.out' })
    const setY = gsap.quickTo(el, 'y', { duration, ease: 'power3.out' })
    const setScale = gsap.quickTo(el, 'scale', { duration, ease: 'power3.out' })

    const onMove = (e) => {
      const rect = el.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      const px = (e.clientX - rect.left) / rect.width
      const py = (e.clientY - rect.top) / rect.height
      setRx((0.5 - py) * maxTilt * 2)
      setRy((px - 0.5) * maxTilt * 2)
      setY(liftY)
      setScale(scale)
    }

    const onLeave = () => {
      setRx(0)
      setRy(0)
      setY(0)
      setScale(1)
    }

    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerleave', onLeave)

    return () => {
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerleave', onLeave)
      gsap.set(el, { clearProps: 'rotateX,rotateY,y,scale,transformPerspective,transformStyle' })
    }
  })

  return () => {
    cleanups.forEach((fn) => fn())
  }
}

export { gsap, ScrollTrigger }
