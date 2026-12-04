import { useState } from 'react'
import {
  CalendarDays,
  Filter,
  Home,
  MoreHorizontal,
  WalletCards,
} from 'lucide-react'
import { NavLink, useLocation } from 'react-router-dom'

import { cn } from '@/lib/utils'

import { EmployeeLeadsSheet } from './EmployeeLeadsSheet'
import { EmployeeMoreSheet } from './EmployeeMoreSheet'
import { EmployeeNavChildrenSheet } from './EmployeeNavChildrenSheet'
import { EMP_MOBILE_NAV_HEIGHT } from './employeeMobileUi'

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

export function EmployeeBottomNav() {
  const { pathname } = useLocation()
  const [leadsOpen, setLeadsOpen] = useState(false)
  const [leaveOpen, setLeaveOpen] = useState(false)
  const [payrollOpen, setPayrollOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)

  const closeAllSheets = () => {
    setLeadsOpen(false)
    setLeaveOpen(false)
    setPayrollOpen(false)
    setMoreOpen(false)
  }

  const leaveActive = leaveOpen || pathname.startsWith('/employee/leave')
  const payrollActive =
    payrollOpen ||
    pathname.startsWith('/employee/payslips') ||
    pathname.startsWith('/employee/payroll')
  const leadsActive = leadsOpen || pathname.startsWith('/employee/leads')
  const homeActive =
    !leaveOpen &&
    !payrollOpen &&
    !leadsOpen &&
    !moreOpen &&
    (pathname === '/employee/dashboard' || pathname === '/employee')
  const moreActive =
    moreOpen ||
    pathname.startsWith('/employee/recruitment') ||
    pathname.startsWith('/employee/calendar') ||
    pathname.startsWith('/employee/announcements') ||
    pathname.startsWith('/employee/holidays') ||
    pathname.startsWith('/employee/profile') ||
    pathname.startsWith('/employee/attendance') ||
    pathname.startsWith('/employee/documents')

  return (
    <>
      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#EEF0F6] bg-white px-1.5 pt-1 pb-[max(0.35rem,env(safe-area-inset-bottom))] lg:hidden"
        style={{ minHeight: EMP_MOBILE_NAV_HEIGHT }}
        aria-label="Employee primary"
      >
        <ul className="mx-auto grid max-w-lg grid-cols-5 items-center gap-0">
          <li className="min-w-0">
            <NavLink
              to="/employee/dashboard"
              onClick={closeAllSheets}
              className="flex flex-col items-center gap-1 px-1 py-1 no-underline"
            >
              <TabVisual icon={Home} label="Home" active={homeActive} />
            </NavLink>
          </li>

          <li className="min-w-0">
            <button
              type="button"
              className="flex w-full flex-col items-center gap-1 px-1 py-1"
              onClick={() => {
                closeAllSheets()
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
                closeAllSheets()
                setPayrollOpen(true)
              }}
            >
              <TabVisual icon={WalletCards} label="Payroll" active={payrollActive} />
            </button>
          </li>

          <li className="min-w-0">
            <button
              type="button"
              className="flex w-full flex-col items-center gap-1 px-1 py-1"
              onClick={() => {
                closeAllSheets()
                setLeadsOpen(true)
              }}
            >
              <TabVisual icon={Filter} label="Leads" active={leadsActive} />
            </button>
          </li>

          <li className="min-w-0">
            <button
              type="button"
              className="flex w-full flex-col items-center gap-1 px-1 py-1"
              onClick={() => {
                closeAllSheets()
                setMoreOpen(true)
              }}
            >
              <TabVisual
                icon={MoreHorizontal}
                label="More"
                active={moreActive && !leadsActive && !leaveActive && !payrollActive}
              />
            </button>
          </li>
        </ul>
      </nav>

      <EmployeeNavChildrenSheet
        open={leaveOpen}
        onOpenChange={setLeaveOpen}
        parentPath="/employee/leave"
        title="Leave management"
      />
      <EmployeeNavChildrenSheet
        open={payrollOpen}
        onOpenChange={setPayrollOpen}
        parentPath="/employee/payslips"
        title="Payroll management"
      />
      <EmployeeLeadsSheet open={leadsOpen} onOpenChange={setLeadsOpen} />
      <EmployeeMoreSheet open={moreOpen} onOpenChange={setMoreOpen} />
    </>
  )
}
