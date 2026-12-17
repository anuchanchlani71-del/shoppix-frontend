import { useCallback, useEffect, useRef } from 'react'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { gsap, ScrollTrigger, prefersReducedMotion } from '../utils/adminGsap'

export function useAdminLenis(enabled = true) {
  const lenisRef = useRef(null)

  useEffect(() => {
    if (!enabled || prefersReducedMotion()) {
      lenisRef.current = null
      return undefined
    }

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.3,
      allowNestedScroll: true,
      prevent: (node) =>
        Boolean(
          node?.closest?.(
            '.adm-table-wrap, .adm-modal-body, .adm-dropdown-menu, .adm-sidebar-nav, .adm-select-list, textarea, select'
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
  }, [enabled])

  const scrollToTop = useCallback(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true })
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' })
    }
  }, [])

  return { lenisRef, scrollToTop }
}
