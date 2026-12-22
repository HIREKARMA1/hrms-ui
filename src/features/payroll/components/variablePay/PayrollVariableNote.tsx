import { Info } from 'lucide-react'

/** How approved variable pay reaches the salary; shown on admin and employee screens. */
export function PayrollVariableNote({ employee }: { employee?: boolean }) {
  return (
    <div className="flex items-start gap-2 rounded-xl border border-hrms-border bg-hrms-lavender/40 px-4 py-3 text-sm text-hrms-navy">
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-hrms-primary" aria-hidden />
      <p>
        {employee
          ? 'Approved overtime, bonus and incentives are added to your salary for that month: overtime as Overtime amount, bonus and incentives as Other earning.'
          : 'Approved amounts are filled into Process salary for the payout month: overtime as Overtime amount, bonus and incentives as Other earning. Approving after a slip exists marks it Outdated so you can revise it.'}
      </p>
    </div>
  )
}
