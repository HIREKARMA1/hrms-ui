import { ChevronDown, ChevronRight, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'

import { cn } from '@/lib/utils'

import { EMP_MOBILE_MUTED, EMP_MOBILE_SHEET_ROW } from './employeeMobileUi'

export type MobileNavChildLink = {
  title: string
  path: string
  isSectionLabel?: boolean
}

type MobileNavExpandableGroupProps = {
  title: string
  subtitle?: string
  icon: LucideIcon
  children: MobileNavChildLink[]
  defaultOpen?: boolean
  onNavigate?: () => void
}

export function MobileNavExpandableGroup({
  title,
  subtitle,
  icon: Icon,
  children,
  defaultOpen = false,
  onNavigate,
}: MobileNavExpandableGroupProps) {
  const [open, setOpen] = useState(defaultOpen)
  const links = children.filter((child) => !child.isSectionLabel)

  return (
    <div className="overflow-hidden rounded-2xl bg-[#F3F4F8]">
      <button
        type="button"
        className={cn(EMP_MOBILE_SHEET_ROW, 'w-full rounded-none bg-transparent text-left')}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#0F766E]">
          <Icon className="h-5 w-5" strokeWidth={1.9} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[14.5px] font-semibold text-[#17213A]">{title}</span>
          {subtitle ? <span className={cn(EMP_MOBILE_MUTED, 'block')}>{subtitle}</span> : null}
        </span>
        <ChevronDown
          className={cn(
            'h-4 w-4 shrink-0 text-[#98A2B3] transition-transform',
            open && 'rotate-180',
          )}
          aria-hidden
        />
      </button>

      {open ? (
        <ul className="space-y-1 border-t border-[#E8EAF0] px-2 py-2">
          {links.map((child) => (
            <li key={child.path}>
              <Link
                to={child.path}
                onClick={onNavigate}
                className="flex items-center gap-2 rounded-xl px-3 py-2.5 no-underline active:bg-[#E8EAF0]"
              >
                <span className="min-w-0 flex-1 text-[13.5px] font-semibold text-[#17213A]">
                  {child.title}
                </span>
                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#98A2B3]" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
