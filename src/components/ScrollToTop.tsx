import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

/**
 * Starts every new route at the top, the way a native app does, instead of
 * inheriting the previous page's scroll position. Renders nothing.
 */
function ScrollToTop() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return null
}

export default ScrollToTop
