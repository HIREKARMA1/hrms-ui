import { ChevronRight, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'

import {
  EMP_MOBILE_MUTED,
  EMP_MOBILE_SHEET_ROW,
} from '@/features/employee/components/mobile/employeeMobileUi'
import { cn } from '@/lib/utils'

type AdminMobileSheetRowProps = {
  to: string
  title: string
  subtitle: string
  icon: LucideIcon
  onNavigate?: () => void
}

export function AdminMobileSheetRow({
  to,
  title,
  subtitle,
  icon: Icon,
  onNavigate,
}: AdminMobileSheetRowProps) {
  return (
    <Link
      to={to}
      onClick={onNavigate}
      className={cn(EMP_MOBILE_SHEET_ROW, 'no-underline')}
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#0F766E]">
        <Icon className="h-5 w-5" strokeWidth={1.9} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[14.5px] font-semibold text-[#17213A]">{title}</span>
        <span className={cn(EMP_MOBILE_MUTED, 'block')}>{subtitle}</span>
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-[#98A2B3]" aria-hidden />
    </Link>
  )
}
