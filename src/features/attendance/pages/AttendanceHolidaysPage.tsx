/**
 * Attendance → Holidays: signed-in users manage holidays on Office Calendar (GET /holidays).
 */
import { Link, Navigate, useLocation } from 'react-router-dom'

import { useAppSelector } from '@/app/store/hooks'
import { selectAccessToken } from '@/features/auth/store/authSlice'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { adminWorkspaceFromPath } from '@/features/rbac/utils/adminWorkspaceFromPath'

import { HolidayPage } from './HolidayPage'

function holidaysCalendarPath(pathname: string): string | null {
  const base = adminWorkspaceFromPath(pathname)
  if (base) return `${base}/calendar/holidays`
  if (pathname.includes('/hradmin/')) return '/hradmin/calendar/holidays'
  if (pathname.includes('/superadmin/')) return '/superadmin/calendar/holidays'
  if (pathname.includes('/manager/')) return '/manager/calendar/holidays'
  return null
}

export function AttendanceHolidaysPage() {
  const { pathname } = useLocation()
  const token = useAppSelector(selectAccessToken)
  const calendarPath = holidaysCalendarPath(pathname)

  if (token && calendarPath) {
    return <Navigate to={calendarPath} replace />
  }

  if (token) {
    return (
      <div className="mx-auto max-w-lg py-8">
        <Card>
          <CardHeader>
            <CardTitle>Company holidays</CardTitle>
            <CardDescription>
              Holidays are loaded from the server on Office Calendar → Holidays.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-text-secondary">
            <p>This route does not have a linked calendar workspace.</p>
            <Button asChild variant="outline">
              <Link to="/superadmin/calendar/holidays">Open Office Calendar</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return <HolidayPage />
}

export default AttendanceHolidaysPage