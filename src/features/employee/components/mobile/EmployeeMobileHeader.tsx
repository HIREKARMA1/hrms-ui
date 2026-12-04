import { Bell, LogOut } from 'lucide-react'

import { useAuthenticatedUser } from '@/features/auth/hooks/useAuthenticatedUser'
import { useSignOut } from '@/features/auth/hooks/useSignOut'
import { getUserDisplayName, getUserInitials } from '@/features/auth/utils/authUser'
import { useOwnEmployeeProfile } from '@/features/employees/hooks/useOwnEmployeeProfile'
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
  const { signOut, isSigningOut } = useSignOut()
  const profile = useOwnEmployeeProfile()
  const profileName = [
    profile.record?.profile.firstName?.trim(),
    profile.record?.profile.lastName?.trim(),
  ]
    .filter(Boolean)
    .join(' ')
  const displayName =
    profileName || (user ? getUserDisplayName(user) : 'Employee')
  const initials = user ? getUserInitials(user) : 'U'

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
          <p className="truncate text-[15px] font-semibold text-white">{displayName}</p>
        </div>
        <button
          type="button"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-white"
          aria-label="Notifications"
        >
          <Bell className="h-[18px] w-[18px]" strokeWidth={1.8} />
        </button>
        <button
          type="button"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-white disabled:opacity-60"
          aria-label="Log out"
          disabled={isSigningOut}
          onClick={() => void signOut()}
        >
          <LogOut className="h-[18px] w-[18px]" strokeWidth={1.8} />
        </button>
      </div>
    </header>
  )
}
