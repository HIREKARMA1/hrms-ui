import type { ReactElement } from 'react'
import { Route } from 'react-router-dom'

import { SalesLeadsPage } from '@/features/salesLeads/pages/SalesLeadsPage'

import { RequireAccess } from '../components/RequireAccess'

type SalesLeadsPrefix = 'superadmin' | 'hradmin' | 'manager' | 'employee'

/** `/{prefix}/sales-leads` and `/{prefix}/sales-leads/:section` (dashboard | team | employee | all | my | uploads). */
export function createSalesLeadsModuleRoutes(prefix: SalesLeadsPrefix): ReactElement[] {
  const element = (
    <RequireAccess feature="salesLeads.view" featureLabel="Sales Leads">
      <SalesLeadsPage />
    </RequireAccess>
  )
  return [
    <Route key={`${prefix}-sales-leads`} path={`/${prefix}/sales-leads`} element={element} />,
    <Route
      key={`${prefix}-sales-leads-section`}
      path={`/${prefix}/sales-leads/:section`}
      element={element}
    />,
  ]
}
