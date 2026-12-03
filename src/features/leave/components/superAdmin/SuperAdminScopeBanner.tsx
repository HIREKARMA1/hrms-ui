/**
 * Overview banner explaining Super Admin scope within Leave Management.
 */

import { ShieldCheck } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import { useLeave } from '../../hooks/useLeave'
import { LEAVE_SECONDARY_BUTTON } from '../shared/leaveUi'

type SuperAdminScopeBannerProps = {
  onViewAudit: () => void
}

export function SuperAdminScopeBanner({ onViewAudit }: SuperAdminScopeBannerProps) {
  const { snapshot } = useLeave()
  const serverMode = Boolean(snapshot?.api)

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-hrms-primary/20 bg-hrms-lavender/40 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-hrms-primary/10 text-hrms-primary">
          <ShieldCheck className="h-5 w-5" aria-hidden />
        </span>
        <div>
          <p className="text-sm font-semibold text-hrms-navy">Super Admin view</p>
          <p className="text-sm text-hrms-text-secondary">
            {serverMode
              ? 'Full HR leave controls with server-backed overview, requests, and policy. Use Audit for compliance tracking when history is available.'
              : 'Full HR leave controls plus audit history and access planning in the unsigned demo workspace.'}
          </p>
        </div>
      </div>
      <Button type="button" variant="outline" className={cn(LEAVE_SECONDARY_BUTTON, 'shrink-0')} onClick={onViewAudit}>
        Open audit log
      </Button>
    </div>
  )
}
