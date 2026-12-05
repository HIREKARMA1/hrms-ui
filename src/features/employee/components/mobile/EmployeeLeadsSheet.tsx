import { Filter } from 'lucide-react'

import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'

import { EmployeeMobileSheetRow } from './EmployeeMobileSheetRow'
import { EMP_MOBILE_NAV_HEIGHT } from './employeeMobileUi'

type EmployeeLeadsSheetProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function EmployeeLeadsSheet({ open, onOpenChange }: EmployeeLeadsSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="max-h-[70vh] gap-0 rounded-t-[1.75rem] border-0 p-0 [&>button]:hidden"
        style={{ bottom: EMP_MOBILE_NAV_HEIGHT }}
      >
        <div className="flex justify-center pt-3 pb-1">
          <span className="h-1 w-10 rounded-full bg-[#D0D5DD]" aria-hidden />
        </div>
        <SheetHeader className="px-5 pb-3 pt-1">
          <SheetTitle className="text-left text-[18px] font-bold text-[#17213A]">
            Leads management
          </SheetTitle>
        </SheetHeader>
        <div className="space-y-2.5 px-4 pb-5">
          <EmployeeMobileSheetRow
            to="/employee/leads/my"
            title="My leads"
            subtitle="View and update your leads"
            icon={Filter}
            onNavigate={() => onOpenChange(false)}
          />
          <EmployeeMobileSheetRow
            to="/employee/leads/pipeline"
            title="Pipeline"
            subtitle="Track stages and follow-ups"
            icon={Filter}
            onNavigate={() => onOpenChange(false)}
          />
        </div>
      </SheetContent>
    </Sheet>
  )
}
