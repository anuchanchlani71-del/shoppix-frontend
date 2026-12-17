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

export const refreshScrollTrigger = () => {
  requestAnimationFrame(() => {
    ScrollTrigger.refresh()
  })
}

export const animateFadeUp = (targets, trigger, options = {}) => {
  if (!targets || prefersReducedMotion()) return null

  const {
    y = 26,
    duration = 0.72,
    stagger = 0.1,
    delay = 0,
    start = 'top 86%',
    ease = 'power3.out',
  } = options

  return gsap.from(targets, {
    y,
    opacity: 0,
    duration,
    stagger,
    delay,
    ease,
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

export const animate3DReveal = (targets, trigger, options = {}) => {
  if (!targets || prefersReducedMotion()) return null

  const {
    y = 32,
    rotateX = 7,
    scale = 0.98,
    duration = 0.8,
    stagger = 0.1,
    start = 'top 86%',
    ease = 'power3.out',
  } = options

  return gsap.from(targets, {
    y,
    rotateX,
    scale,
    opacity: 0,
    transformPerspective: 950,
    transformOrigin: 'center bottom',
    duration,
    stagger,
    ease,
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

export const animateCardsStagger = (targets, trigger, options = {}) => {
  if (!targets || prefersReducedMotion()) return null

  const {
    y = 34,
    rotateX = 8,
    scale = 0.96,
    duration = 0.76,
    stagger = 0.1,
    start = 'top 85%',
    ease = 'power3.out',
  } = options

  return gsap.from(targets, {
    y,
    rotateX,
    scale,
    opacity: 0,
    transformPerspective: 950,
    transformOrigin: 'center bottom',
    duration,
    stagger,
    ease,
    clearProps: 'transform,opacity',
    scrollTrigger: {
      trigger,
      start,
      once: true,
    },
  })
}

export const animateSubtleParallax = (target, trigger, yPercent = -8) => {
  if (!target || !trigger || prefersReducedMotion()) return null

  return gsap.to(target, {
    yPercent,
    ease: 'none',
    scrollTrigger: {
      trigger,
      start: 'top bottom',
      end: 'bottom top',
      scrub: 0.65,
    },
  })
}

export const animateScrollImageScale = (target, trigger, fromScale = 1.08, toScale = 1) => {
  if (!target || !trigger || prefersReducedMotion()) return null

  return gsap.fromTo(
    target,
    { scale: fromScale },
    {
      scale: toScale,
      ease: 'none',
      scrollTrigger: {
        trigger,
        start: 'top bottom',
        end: 'bottom top',
        scrub: 0.7,
      },
    }
  )
}

export const attach3DTilt = (elements, options = {}) => {
  if (!canUsePointer3D()) return () => {}

  const list = gsap.utils.toArray(elements)
  if (list.length === 0) return () => {}

  const {
    maxTilt = 6.5,
    liftY = -6,
    scale = 1.018,
    perspective = 950,
    duration = 0.38,
  } = options

  const cleanups = list.map((el) => {
    gsap.set(el, { transformPerspective: perspective, transformStyle: 'preserve-3d' })

    const setRotateX = gsap.quickTo(el, 'rotateX', { duration, ease: 'power3.out' })
    const setRotateY = gsap.quickTo(el, 'rotateY', { duration, ease: 'power3.out' })
    const setY = gsap.quickTo(el, 'y', { duration, ease: 'power3.out' })
    const setScale = gsap.quickTo(el, 'scale', { duration, ease: 'power3.out' })

    const onMove = (event) => {
      const rect = el.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      const px = (event.clientX - rect.left) / rect.width
      const py = (event.clientY - rect.top) / rect.height
      const rx = (0.5 - py) * maxTilt * 2
      const ry = (px - 0.5) * maxTilt * 2

      setRotateX(rx)
      setRotateY(ry)
      setY(liftY)
      setScale(scale)

      el.style.setProperty('--glow-x', `${(px * 100).toFixed(1)}%`)
      el.style.setProperty('--glow-y', `${(py * 100).toFixed(1)}%`)
      el.style.setProperty('--glow-opacity', '1')
    }

    const onLeave = () => {
      setRotateX(0)
      setRotateY(0)
      setY(0)
      setScale(1)
      el.style.setProperty('--glow-opacity', '0')
    }

    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerleave', onLeave)

    return () => {
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerleave', onLeave)
      el.style.removeProperty('--glow-x')
      el.style.removeProperty('--glow-y')
      el.style.removeProperty('--glow-opacity')
      gsap.set(el, { clearProps: 'rotateX,rotateY,y,scale,transformPerspective,transformStyle' })
    }
  })

  return () => {
    cleanups.forEach((fn) => fn())
  }
}

export const attachMagneticButton = (elements, strength = 0.24) => {
  if (!canUsePointer3D()) return () => {}

  const list = gsap.utils.toArray(elements)
  if (list.length === 0) return () => {}

  const cleanups = list.map((el) => {
    const setX = gsap.quickTo(el, 'x', { duration: 0.32, ease: 'power3.out' })
    const setY = gsap.quickTo(el, 'y', { duration: 0.32, ease: 'power3.out' })

    const onMove = (event) => {
      const rect = el.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      const offsetX = (event.clientX - (rect.left + rect.width / 2)) * strength
      const offsetY = (event.clientY - (rect.top + rect.height / 2)) * strength
      setX(Math.max(-12, Math.min(12, offsetX)))
      setY(Math.max(-9, Math.min(9, offsetY)))
    }

    const onLeave = () => {
      setX(0)
      setY(0)
    }

    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerleave', onLeave)

    return () => {
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerleave', onLeave)
      gsap.set(el, { clearProps: 'x,y' })
    }
  })

  return () => {
    cleanups.forEach((fn) => fn())
  }
}

export const attachHero3DParallax = (heroEl) => {
  if (!heroEl || !canUsePointer3D()) return () => {}

  const visual = heroEl.querySelector('.hero-visual')
  const backdrop = heroEl.querySelector('.hero-image-backdrop')
  const badge = heroEl.querySelector('.hero-season-badge')
  const floating = heroEl.querySelector('.hero-floating-card')
  const shapeOne = heroEl.querySelector('.hero-soft-shape--one')
  const shapeTwo = heroEl.querySelector('.hero-soft-shape--two')

  const controllers = []

  if (visual) {
    gsap.set(visual, { transformPerspective: 1200, transformStyle: 'preserve-3d' })
    controllers.push({
      rx: gsap.quickTo(visual, 'rotateX', { duration: 0.55, ease: 'power3.out' }),
      ry: gsap.quickTo(visual, 'rotateY', { duration: 0.55, ease: 'power3.out' }),
      x: gsap.quickTo(visual, 'x', { duration: 0.55, ease: 'power3.out' }),
      y: gsap.quickTo(visual, 'y', { duration: 0.55, ease: 'power3.out' }),
      type: 'visual',
    })
  }

  const addLayer = (node, multX, multY) => {
    if (!node) return
    controllers.push({
      x: gsap.quickTo(node, 'x', { duration: 0.6, ease: 'power3.out' }),
      y: gsap.quickTo(node, 'y', { duration: 0.6, ease: 'power3.out' }),
      multX,
      multY,
      type: 'layer',
    })
  }

  addLayer(backdrop, -14, -10)
  addLayer(badge, 18, 14)
  addLayer(floating, 16, 0) // x only so Framer Motion keeps smooth vertical y float
  addLayer(shapeOne, -20, -14)
  addLayer(shapeTwo, 18, 12)

  const onMove = (event) => {
    const rect = heroEl.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const nx = (event.clientX - rect.left) / rect.width - 0.5
    const ny = (event.clientY - rect.top) / rect.height - 0.5

    controllers.forEach((ctrl) => {
      if (ctrl.type === 'visual') {
        ctrl.rx(-ny * 7)
        ctrl.ry(nx * 8)
        ctrl.x(nx * 10)
        ctrl.y(ny * 8)
      } else {
        ctrl.x(nx * ctrl.multX)
        if (ctrl.multY !== 0) ctrl.y(ny * ctrl.multY)
      }
    })
  }

  const onLeave = () => {
    controllers.forEach((ctrl) => {
      if (ctrl.type === 'visual') {
        ctrl.rx(0)
        ctrl.ry(0)
      }
      ctrl.x(0)
      if (ctrl.type === 'visual' || ctrl.multY !== 0) {
        ctrl.y(0)
      }
    })
  }

  heroEl.addEventListener('pointermove', onMove)
  heroEl.addEventListener('pointerleave', onLeave)

  return () => {
    heroEl.removeEventListener('pointermove', onMove)
    heroEl.removeEventListener('pointerleave', onLeave)
    ;[visual, backdrop, badge, floating, shapeOne, shapeTwo].forEach((node) => {
      if (node) gsap.set(node, { clearProps: 'x,y,rotateX,rotateY,transformPerspective,transformStyle' })
    })
  }
}

export { gsap, ScrollTrigger }
