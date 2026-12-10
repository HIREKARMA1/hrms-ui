import { KeyRound, Shield, Users } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { DASH_CARD, DASH_SUBTITLE, DASH_TITLE } from '@/features/dashboard/components/shared'
import { EmployeeMobileHeader } from '@/features/employee/components/mobile/EmployeeMobileHeader'
import { Can } from '@/features/rbac/components/Can'
import { cn } from '@/lib/utils'

import {
  SuperAdminDashboardSections,
  type SuperAdminDashboardSectionsProps,
} from './SuperAdminDashboardSections'

type SuperAdminMobileDashboardProps = SuperAdminDashboardSectionsProps & {
  displayName: string
}

export function SuperAdminMobileDashboard({
  displayName,
  donutChartHeightClass = 'h-64',
  ...sections
}: SuperAdminMobileDashboardProps) {
  return (
    <div className="pb-6">
      <EmployeeMobileHeader overlap />

      <div className={cn('relative z-10 -mt-10 flex flex-col gap-5 px-4 sm:gap-6')}>
        <section className={cn(DASH_CARD, 'px-4 py-4')}>
          <h1 className={cn(DASH_TITLE, 'text-xl sm:text-2xl')}>Welcome Back, {displayName}</h1>
          <p className={cn(DASH_SUBTITLE, 'mt-1')}>
            Monitor your HRMS organization and system-wide activities.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Can>
              <Button asChild variant="outline" size="sm" className="gap-1.5">
                <Link to="/superadmin/roles">
                  <Shield className="h-3.5 w-3.5" />
                  Roles
                </Link>
              </Button>
            </Can>
            <Can>
              <Button asChild variant="outline" size="sm" className="gap-1.5">
                <Link to="/superadmin/permissions">
                  <KeyRound className="h-3.5 w-3.5" />
                  Permissions
                </Link>
              </Button>
            </Can>
            <Can>
              <Button asChild size="sm" className="gap-1.5 bg-[#0F766E] hover:bg-[#115E59]">
                <Link to="/superadmin/users">
                  <Users className="h-3.5 w-3.5" />
                  Users
                </Link>
              </Button>
            </Can>
          </div>
        </section>

        <SuperAdminDashboardSections
          {...sections}
          statsLayout="mobile"
          donutChartHeightClass={donutChartHeightClass}
        />
      </div>
    </div>
  )
}