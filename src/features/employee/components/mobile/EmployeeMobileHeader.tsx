import { Bell } from 'lucide-react'

import { useAuthenticatedUser } from '@/features/auth/hooks/useAuthenticatedUser'
import { getUserDisplayName, getUserInitials } from '@/features/auth/utils/authUser'
import { cn } from '@/lib/utils'

type EmployeeMobileHeaderProps = {
  className?: string
  /** Extra bottom padding so a hero card can overlap the navy band. */
  overlap?: boolean
}

export function EmployeeMobileHeader({
  className,
  overlap = false,
}: EmployeeMobileHeaderProps) {
  const { user } = useAuthenticatedUser()
  const initials = user ? getUserInitials(user) : 'U'
  const email = user?.email ?? (user ? getUserDisplayName(user) : 'Employee')

  return (
    <header
      className={cn(
        'relative z-0 bg-[#17213A] px-5 pt-[max(0.85rem,env(safe-area-inset-top))]',
        overlap ? 'pb-14' : 'pb-5',
        'rounded-b-[1.75rem]',
        className,
      )}
    >
      <div className="flex items-center gap-3">
        <div
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#CCFBF1] text-[15px] font-bold text-[#0F766E]"
          aria-hidden
        >
          {initials.slice(0, 1).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-medium text-white/65">Welcome back</p>
          <p className="truncate text-[15px] font-semibold text-white">{email}</p>
        </div>
        <button
          type="button"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-white"
          aria-label="Notifications"
        >
          <Bell className="h-[18px] w-[18px]" strokeWidth={1.8} />
        </button>
      </div>
    </header>
  )
}
