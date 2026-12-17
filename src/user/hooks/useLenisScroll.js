import { useCallback, useEffect, useRef } from 'react'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { gsap, ScrollTrigger, prefersReducedMotion } from '../utils/gsapSetup'

export function useLenisScroll() {
  const lenisRef = useRef(null)

  useEffect(() => {
    if (prefersReducedMotion()) {
      lenisRef.current = null
      return undefined
    }

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.4,
      allowNestedScroll: true,
      anchors: { offset: -86 },
      prevent: (node) =>
        Boolean(
          node?.closest?.(
            '.nav-categories-scroll, .nav-search-results, .mobile-drawer-inner, .mobile-category-list, .mobile-sublinks'
          )
        ),
    })

    lenisRef.current = lenis
    lenis.on('scroll', ScrollTrigger.update)

    const tick = (time) => {
      lenis.raf(time * 1000)
    }

    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)

    return () => {
      gsap.ticker.remove(tick)
      lenis.off('scroll', ScrollTrigger.update)
      lenis.destroy()
      lenisRef.current = null
    }
  }, [])

  const scrollTo = useCallback((target, options = {}) => {
    const instance = lenisRef.current
    const defaultOffset = typeof target === 'number' ? 0 : -86
    if (instance) {
      instance.scrollTo(target, {
        offset: defaultOffset,
        duration: 1.1,
        ...options,
      })
      return
    }

    if (typeof target === 'number') {
      window.scrollTo({ top: target, behavior: options.immediate ? 'auto' : 'smooth' })
    } else if (target && typeof target.scrollIntoView === 'function') {
      target.scrollIntoView({ behavior: options.immediate ? 'auto' : 'smooth', block: 'start' })
    }
  }, [])

  return { lenisRef, scrollTo }
}
