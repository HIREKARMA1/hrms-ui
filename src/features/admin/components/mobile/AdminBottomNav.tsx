import { useState } from 'react'
import {
  CalendarDays,
  ClipboardList,
  Home,
  MoreHorizontal,
  Users,
} from 'lucide-react'
import { NavLink, useLocation } from 'react-router-dom'

import { EMP_MOBILE_NAV_HEIGHT } from '@/features/employee/components/mobile/employeeMobileUi'
import { EmployeeNavChildrenSheet } from '@/features/employee/components/mobile/EmployeeNavChildrenSheet'
import { useOptionalRbacSession } from '@/features/rbac/hooks/useRbacSession'
import { cn } from '@/lib/utils'

import { AdminMoreSheet } from './AdminMoreSheet'

type AdminPrefix = '/hradmin' | '/superadmin' | '/manager'

function resolveAdminPrefix(routePrefix: string | undefined): AdminPrefix | null {
  if (routePrefix === '/hradmin' || routePrefix === '/superadmin' || routePrefix === '/manager') {
    return routePrefix
  }
  return null
}

function TabVisual({
  icon: Icon,
  label,
  active,
}: {
  icon: typeof Home
  label: string
  active: boolean
}) {
  return (
    <>
      <span
        className={cn(
          'flex h-9 w-9 items-center justify-center rounded-full transition-colors',
          active ? 'bg-[#CCFBF1] text-[#0F766E]' : 'text-[#98A2B3]',
        )}
      >
        <Icon className="h-[20px] w-[20px]" strokeWidth={active ? 2.15 : 1.7} />
      </span>
      <span
        className={cn(
          'text-[11px] leading-none',
          active ? 'font-semibold text-[#0F766E]' : 'font-medium text-[#98A2B3]',
        )}
      >
        {label}
      </span>
    </>
  )
}

export function AdminBottomNav() {
  const rbac = useOptionalRbacSession()
  const prefix = resolveAdminPrefix(rbac?.routePrefix)
  const { pathname } = useLocation()
  const [moreOpen, setMoreOpen] = useState(false)
  const [attendanceOpen, setAttendanceOpen] = useState(false)
  const [leaveOpen, setLeaveOpen] = useState(false)

  if (!prefix) return null

  const closeSheets = () => {
    setMoreOpen(false)
    setAttendanceOpen(false)
    setLeaveOpen(false)
  }

  const homeActive =
    !moreOpen &&
    !attendanceOpen &&
    !leaveOpen &&
    (pathname === `${prefix}/dashboard` || pathname === prefix || pathname === `${prefix}/`)
  const employeesActive =
    !moreOpen &&
    !attendanceOpen &&
    !leaveOpen &&
    pathname.startsWith(`${prefix}/employees`)
  const attendanceActive = attendanceOpen || pathname.startsWith(`${prefix}/attendance`)
  const leaveActive = leaveOpen || pathname.startsWith(`${prefix}/leave`)
  const moreActive =
    moreOpen ||
    pathname.startsWith(`${prefix}/users`) ||
    pathname.startsWith(`${prefix}/departments`) ||
    pathname.startsWith(`${prefix}/documents`) ||
    pathname.startsWith(`${prefix}/payroll`) ||
    pathname.startsWith(`${prefix}/recruitment`) ||
    pathname.startsWith(`${prefix}/leads`) ||
    pathname.startsWith(`${prefix}/calendar`) ||
    pathname.startsWith(`${prefix}/roles`) ||
    pathname.startsWith(`${prefix}/permissions`)

  return (
    <>
      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#EEF0F6] bg-white px-1.5 pt-1 pb-[max(0.35rem,env(safe-area-inset-bottom))] lg:hidden"
        style={{ minHeight: EMP_MOBILE_NAV_HEIGHT }}
        aria-label="Admin primary"
      >
        <ul className="mx-auto grid max-w-lg grid-cols-5 items-center gap-0">
          <li className="min-w-0">
            <NavLink
              to={`${prefix}/dashboard`}
              onClick={closeSheets}
              className="flex flex-col items-center gap-1 px-1 py-1 no-underline"
            >
              <TabVisual icon={Home} label="Home" active={homeActive} />
            </NavLink>
          </li>

          <li className="min-w-0">
            <NavLink
              to={`${prefix}/employees`}
              onClick={closeSheets}
              className="flex flex-col items-center gap-1 px-1 py-1 no-underline"
            >
              <TabVisual icon={Users} label="Employees" active={employeesActive} />
            </NavLink>
          </li>

          <li className="min-w-0">
            <button
              type="button"
              className="flex w-full flex-col items-center gap-1 px-1 py-1"
              onClick={() => {
                closeSheets()
                setAttendanceOpen(true)
              }}
            >
              <TabVisual icon={ClipboardList} label="Attendance" active={attendanceActive} />
            </button>
          </li>

          <li className="min-w-0">
            <button
              type="button"
              className="flex w-full flex-col items-center gap-1 px-1 py-1"
              onClick={() => {
                closeSheets()
                setLeaveOpen(true)
              }}
            >
              <TabVisual icon={CalendarDays} label="Leave" active={leaveActive} />
            </button>
          </li>

          <li className="min-w-0">
            <button
              type="button"
              className="flex w-full flex-col items-center gap-1 px-1 py-1"
              onClick={() => {
                closeSheets()
                setMoreOpen(true)
              }}
            >
              <TabVisual
                icon={MoreHorizontal}
                label="More"
                active={moreActive && !attendanceActive && !leaveActive}
              />
            </button>
          </li>
        </ul>
      </nav>

      <EmployeeNavChildrenSheet
        open={attendanceOpen}
        onOpenChange={setAttendanceOpen}
        parentPath={`${prefix}/attendance`}
        title="Attendance"
      />
      <EmployeeNavChildrenSheet
        open={leaveOpen}
        onOpenChange={setLeaveOpen}
        parentPath={`${prefix}/leave`}
        title="Leave management"
      />
      <AdminMoreSheet
        open={moreOpen}
        onOpenChange={setMoreOpen}
        prefix={prefix}
        includeSystemAdmin={prefix === '/superadmin'}
      />
    </>
  )
}
