import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

import { scrollToOverviewSection } from '@/components/navigation/OverviewStatLink'

/** Scroll to `#section` after landing on overview pages with hash deep links. */
export function useScrollToLocationHash() {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    if (!hash) return
    const id = hash.replace(/^#/, '')
    requestAnimationFrame(() => scrollToOverviewSection(id))
  }, [pathname, hash])
}