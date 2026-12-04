import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { getRoleUiConfig } from '@/features/rbac/config/roleNavigation'
import { useRbacSession } from '@/features/rbac/hooks/useRbacSession'
import { filterNavigation } from '@/features/rbac/utils/filterNavigation'
import { resolveNavIcon } from '@/features/rbac/utils/navIcons'

import { EmployeeMobileSheetRow } from './EmployeeMobileSheetRow'
import { EMP_MOBILE_NAV_HEIGHT } from './employeeMobileUi'

type EmployeeNavChildrenSheetProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Exact parent path from role navigation, e.g. `/employee/leave` */
  parentPath: string
  title: string
}

export function EmployeeNavChildrenSheet({
  open,
  onOpenChange,
  parentPath,
  title,
}: EmployeeNavChildrenSheetProps) {
  const { roleCode, session } = useRbacSession()
  const config = getRoleUiConfig(roleCode)
  const parent =
    filterNavigation(config.navigation, roleCode, session.permissions).find(
      (item) => item.path === parentPath,
    ) ?? null

  const children = (parent?.children ?? []).filter((child) => !child.isSectionLabel)
  const Icon = resolveNavIcon(parent?.iconName ?? 'LayoutDashboard')

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="max-h-[70vh] gap-0 overflow-y-auto rounded-t-[1.75rem] border-0 p-0 [&>button]:hidden"
        style={{ bottom: EMP_MOBILE_NAV_HEIGHT }}
      >
        <div className="flex justify-center pt-3 pb-1">
          <span className="h-1 w-10 rounded-full bg-[#D0D5DD]" aria-hidden />
        </div>
        <SheetHeader className="px-5 pb-3 pt-1">
          <SheetTitle className="text-left text-[18px] font-bold text-[#17213A]">
            {title}
          </SheetTitle>
        </SheetHeader>
        <div className="space-y-2 px-4 pb-5">
          {children.length === 0 ? (
            parent ? (
              <EmployeeMobileSheetRow
                to={parent.path}
                title={parent.title}
                subtitle="Open page"
                icon={Icon}
                onNavigate={() => onOpenChange(false)}
              />
            ) : (
              <p className="rounded-2xl bg-[#F3F4F8] px-4 py-6 text-center text-sm text-[#667085]">
                No pages available.
              </p>
            )
          ) : (
            children.map((child) => (
              <EmployeeMobileSheetRow
                key={child.path}
                to={child.path}
                title={child.title}
                subtitle="Open page"
                icon={Icon}
                onNavigate={() => onOpenChange(false)}
              />
            ))
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
