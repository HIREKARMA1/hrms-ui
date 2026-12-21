import type { ReactNode } from 'react'

import { LeadsOverviewDemoPill } from './overview/LeadsOverviewDemoPill'

type LeadsPageHeaderProps = {
  activeSection?: string
  /** Right-side controls (e.g. the created-date range on list tabs). */
  actions?: ReactNode
}

export function LeadsPageHeader({ activeSection, actions }: LeadsPageHeaderProps) {
  const isOverview = activeSection === 'Overview'

  if (isOverview) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[28px] font-bold tracking-tight text-[#17213A]">Leads Management</h1>
        <LeadsOverviewDemoPill />
      </div>
    )
  }

  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-hrms-navy">Leads Management</h1>
        <p className="mt-1 text-sm text-hrms-text-secondary">
          Capture prospects, assign owners, and track status through conversion.
        </p>
      </div>
      {actions}
    </div>
  )
}
