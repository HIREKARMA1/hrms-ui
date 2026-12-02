import { CalendarPlus, ClipboardList, FileText, Ticket } from 'lucide-react'
import { Link } from 'react-router-dom'

type MyAttendanceQuickActionsProps = {
  onOpenRegularization?: () => void
  onOpenHistory?: () => void
}

/** Mobile-oriented quick links from the employee attendance mock. */
export function MyAttendanceQuickActions({
  onOpenRegularization,
  onOpenHistory,
}: MyAttendanceQuickActionsProps) {
  const actionClass =
    'flex flex-col items-center gap-2 rounded-xl border border-border-soft bg-[#FAFBFD] px-3 py-4 text-center transition-colors hover:border-teal/40 hover:bg-[#F0FDFA]'

  return (
    <section className="rounded-2xl border border-border-soft bg-white p-4 shadow-[0_1px_2px_rgba(23,33,58,0.04)] lg:hidden">
      <h3 className="mb-3 text-base font-semibold text-navy">Quick Actions</h3>
      <div className="grid grid-cols-2 gap-3">
        <Link to="/employee/leave" className={actionClass}>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-soft text-teal">
            <CalendarPlus className="h-5 w-5" aria-hidden />
          </span>
          <span className="text-xs font-semibold text-navy">Apply Leave</span>
        </Link>
        <button type="button" className={actionClass} onClick={onOpenHistory}>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-soft text-teal">
            <ClipboardList className="h-5 w-5" aria-hidden />
          </span>
          <span className="text-xs font-semibold text-navy">Timesheet</span>
        </button>
        <Link to="/employee/payslips" className={actionClass}>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-soft text-teal">
            <FileText className="h-5 w-5" aria-hidden />
          </span>
          <span className="text-xs font-semibold text-navy">View Payslip</span>
        </Link>
        <button type="button" className={actionClass} onClick={onOpenRegularization}>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-soft text-teal">
            <Ticket className="h-5 w-5" aria-hidden />
          </span>
          <span className="text-xs font-semibold text-navy">Raise Ticket</span>
        </button>
      </div>
    </section>
  )
}
