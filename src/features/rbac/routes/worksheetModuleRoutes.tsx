import type { ReactElement } from 'react'
import { Navigate, Route } from 'react-router-dom'

import { WorksheetEditRequestsPage } from '@/features/worksheet/pages/WorksheetEditRequestsPage'
import { WorksheetPage } from '@/features/worksheet/pages/WorksheetPage'
import { WorksheetSettingsPage } from '@/features/worksheet/pages/WorksheetSettingsPage'
import { WorksheetSlotEditorPage } from '@/features/worksheet/pages/WorksheetSlotEditorPage'
import { WorksheetTeamPage } from '@/features/worksheet/pages/WorksheetTeamPage'
import { RequireAccess } from '../components/RequireAccess'

type OrgPrefix = 'superadmin' | 'hradmin' | 'manager'

export function createEmployeeWorksheetRoutes(): ReactElement[] {
  return [
    <Route
      key="employee-worksheet"
      path="/employee/worksheet"
      element={
        <RequireAccess feature="worksheet.own" featureLabel="Worksheet">
          <WorksheetPage />
        </RequireAccess>
      }
    />,
    <Route
      key="employee-worksheet-slot"
      path="/employee/worksheet/:date/slots/:slotId"
      element={
        <RequireAccess feature="worksheet.own" featureLabel="Worksheet">
          <WorksheetSlotEditorPage />
        </RequireAccess>
      }
    />,
  ]
}

export function createOrgWorksheetRoutes(prefix: OrgPrefix): ReactElement[] {
  const base = `/${prefix}/worksheet`
  const teamFeature =
    prefix === 'manager' ? 'worksheet.team' : 'worksheet.readAll'
  const worksheetHome = prefix === 'superadmin' ? `${base}/team` : base
  const routes: ReactElement[] = []

  if (prefix === 'superadmin') {
    routes.push(
      <Route
        key={`${prefix}-worksheet-redirect`}
        path={base}
        element={<Navigate to={`${base}/team`} replace />}
      />,
      <Route
        key={`${prefix}-worksheet-slot-redirect`}
        path={`${base}/:date/slots/:slotId`}
        element={<Navigate to={`${base}/team`} replace />}
      />,
    )
  } else {
    routes.push(
      <Route
        key={`${prefix}-worksheet`}
        path={base}
        element={
          <RequireAccess feature="worksheet.own" featureLabel="Worksheet">
            <WorksheetPage />
          </RequireAccess>
        }
      />,
      <Route
        key={`${prefix}-worksheet-slot`}
        path={`${base}/:date/slots/:slotId`}
        element={
          <RequireAccess feature="worksheet.own" featureLabel="Worksheet">
            <WorksheetSlotEditorPage />
          </RequireAccess>
        }
      />,
    )
  }

  routes.push(
    <Route
      key={`${prefix}-worksheet-team`}
      path={`${base}/team`}
      element={
        <RequireAccess feature={teamFeature} featureLabel="Team Worksheets">
          <WorksheetTeamPage />
        </RequireAccess>
      }
    />,
    <Route
      key={`${prefix}-worksheet-team-employee`}
      path={`${base}/team/:employeeId`}
      element={
        <RequireAccess feature={teamFeature} featureLabel="Team Worksheets">
          <WorksheetTeamPage />
        </RequireAccess>
      }
    />,
  )

  if (prefix !== 'manager') {
    routes.push(
      <Route
        key={`${prefix}-worksheet-requests`}
        path={`${base}/requests`}
        element={
          <RequireAccess feature="worksheet.readAll" featureLabel="EOD requests">
            <WorksheetEditRequestsPage />
          </RequireAccess>
        }
      />,
      <Route
        key={`${prefix}-worksheet-settings`}
        path={`${base}/settings`}
        element={
          <RequireAccess feature="worksheet.settings" featureLabel="Worksheet Settings">
            <WorksheetSettingsPage />
          </RequireAccess>
        }
      />,
    )
  }

  routes.push(
    <Route
      key={`${prefix}-worksheet-index`}
      path={`/${prefix}/worksheets`}
      element={<Navigate to={worksheetHome} replace />}
    />,
  )

  return routes
}
