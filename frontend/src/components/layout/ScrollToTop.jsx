import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

/**
 * Scroll window to top whenever the route pathname changes.
 */
export function ScrollToTop() {
  const { pathname } = useLocation()

  useEffect(() => {
    if (typeof window.scrollTo === 'function') {
      try {
        window.scrollTo(0, 0)
      } catch {
        // JSDOM may not implement window.scrollTo
      }
    }
  }, [pathname])

  return null
}
