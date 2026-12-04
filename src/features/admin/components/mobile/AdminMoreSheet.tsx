import { LogOut } from 'lucide-react'
import { useLocation } from 'react-router-dom'

import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { useSignOut } from '@/features/auth/hooks/useSignOut'
import {
  EMP_MOBILE_NAV_HEIGHT,
  EMP_MOBILE_SHEET_ROW,
} from '@/features/employee/components/mobile/employeeMobileUi'
import { MobileRoleNavSheetList } from '@/features/employee/components/mobile/MobileRoleNavSheetList'
import { useMobileMoreNavItems } from '@/features/employee/components/mobile/useMobileMoreNavItems'

type AdminMoreSheetProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  prefix: '/hradmin' | '/superadmin' | '/manager'
  includeSystemAdmin?: boolean
}

export function AdminMoreSheet({
  open,
  onOpenChange,
}: AdminMoreSheetProps) {
  const { pathname } = useLocation()
  const items = useMobileMoreNavItems()
  const { signOut, isSigningOut } = useSignOut()

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="max-h-[78vh] gap-0 overflow-y-auto rounded-t-[1.75rem] border-0 p-0 [&>button]:hidden"
        style={{ bottom: EMP_MOBILE_NAV_HEIGHT }}
      >
        <div className="flex justify-center pt-3 pb-1">
          <span className="h-1 w-10 rounded-full bg-[#D0D5DD]" aria-hidden />
        </div>
        <SheetHeader className="px-5 pb-2 pt-1">
          <SheetTitle className="text-left text-[22px] font-bold text-[#17213A]">
            More
          </SheetTitle>
        </SheetHeader>
        <div className="space-y-3 px-4 pb-6">
          {items.length === 0 ? (
            <p className="rounded-2xl bg-[#F3F4F8] px-4 py-6 text-center text-sm text-[#667085]">
              No additional pages available.
            </p>
          ) : (
            <MobileRoleNavSheetList
              items={items}
              pathname={pathname}
              onNavigate={() => onOpenChange(false)}
            />
          )}
          <button
            type="button"
            disabled={isSigningOut}
            onClick={() => {
              onOpenChange(false)
              void signOut()
            }}
            className={`${EMP_MOBILE_SHEET_ROW} w-full text-left text-[#B42318]`}
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#B42318]">
              <LogOut className="h-5 w-5" strokeWidth={1.9} />
            </span>
            <span className="min-w-0 flex-1 text-[14.5px] font-semibold">
              {isSigningOut ? 'Signing out…' : 'Log out'}
            </span>
          </button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
