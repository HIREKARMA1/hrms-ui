import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'

import { cn } from '@/lib/utils'

function splitTo(to: string): { pathname: string; hash: string } {
  const hashIndex = to.indexOf('#')
  if (hashIndex === -1) return { pathname: to, hash: '' }
  return { pathname: to.slice(0, hashIndex), hash: to.slice(hashIndex + 1) }
}

export function scrollToOverviewSection(hash: string) {
  const id = hash.replace(/^#/, '')
  if (!id) return
  const el = document.getElementById(id)
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

type OverviewStatLinkProps = {
  to: string
  className?: string
  'aria-label'?: string
  children: ReactNode
}

/** Stat card link: deep routes + smooth scroll when the target is a hash on the current page. */
export function OverviewStatLink({ to, className, children, 'aria-label': ariaLabel }: OverviewStatLinkProps) {
  const location = useLocation()
  const { pathname: targetPath, hash: targetHash } = splitTo(to)
  const pathMatches =
    location.pathname === targetPath || location.pathname === `${targetPath}/`

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!targetHash || !pathMatches) return
    const currentHash = location.hash.replace(/^#/, '')
    if (currentHash === targetHash) {
      e.preventDefault()
      scrollToOverviewSection(targetHash)
      return
    }
    window.setTimeout(() => scrollToOverviewSection(targetHash), 0)
  }

  return (
    <Link
      to={to}
      onClick={handleClick}
      className={cn(className)}
      aria-label={ariaLabel}
    >
      {children}
    </Link>
  )
}