import { Outlet, useLocation } from 'react-router-dom'

import type { CSSProperties } from 'react'

import { AdminBottomNav } from '@/features/admin/components/mobile/AdminBottomNav'
import { EmployeeBottomNav } from '@/features/employee/components/mobile/EmployeeBottomNav'
import { EmployeeMobileHeader } from '@/features/employee/components/mobile/EmployeeMobileHeader'
import { EMP_MOBILE_NAV_HEIGHT, EMP_MOBILE_PAGE_BG } from '@/features/employee/components/mobile/employeeMobileUi'
import { LeaveViewerProvider } from '@/features/leave/context/LeaveViewerProvider'
import { useOptionalRbacSession } from '@/features/rbac/hooks/useRbacSession'
import { cn } from '@/lib/utils'

import { Header } from './Header'
import { LayoutProvider, useLayout } from './LayoutContext'
import { Sidebar } from './Sidebar'

type MobileShellKind = 'employee' | 'admin' | null

function useMobileShellKind(): MobileShellKind {
  const prefix = useOptionalRbacSession()?.routePrefix
  if (prefix === '/employee') return 'employee'
  if (prefix === '/hradmin' || prefix === '/superadmin' || prefix === '/manager') {
    return 'admin'
  }
  return null
}

/** Homes that embed their own navy welcome header inside the page. */
function isEmbeddedMobileHome(pathname: string) {
  return (
    pathname === '/employee/dashboard' ||
    pathname === '/employee' ||
    pathname === '/hradmin/dashboard' ||
    pathname === '/hradmin' ||
    pathname === '/superadmin/dashboard' ||
    pathname === '/superadmin'
  )
}

function MainLayoutShell() {
  const { sidebarWidthPx } = useLayout()
  const { pathname } = useLocation()
  const shellKind = useMobileShellKind()
  const mobileShell = shellKind !== null
  // Embedded homes render their own navy header; other routes use the shell header.
  const showShellMobileHeader = mobileShell && !isEmbeddedMobileHome(pathname)

  return (
    <div
      className={cn(
        'min-h-svh bg-app-bg transition-[--app-sidebar-width] duration-300 ease-in-out will-change-[padding]',
        mobileShell && EMP_MOBILE_PAGE_BG,
      )}
      style={
        {
          '--app-sidebar-width': `${sidebarWidthPx}px`,
          '--emp-mobile-nav-height': EMP_MOBILE_NAV_HEIGHT,
        } as CSSProperties
      }
    >
      <div className={cn(mobileShell && 'hidden lg:block')}>
        <Sidebar />
      </div>

      <div className={cn('flex min-h-svh flex-col', 'lg:pl-[var(--app-sidebar-width)]')}>
        {mobileShell ? (
          <>
            {showShellMobileHeader ? (
              <div className="lg:hidden">
                <EmployeeMobileHeader />
              </div>
            ) : null}
            <div className="hidden lg:block">
              <Header />
            </div>
          </>
        ) : (
          <Header />
        )}

        <main
          className={cn(
            'flex-1 overflow-x-hidden',
            mobileShell
              ? cn(
                  EMP_MOBILE_PAGE_BG,
                  'p-0 pb-[calc(var(--emp-mobile-nav-height)+0.75rem)]',
                  'lg:bg-app-bg lg:p-8 lg:pb-8',
                )
              : 'bg-app-bg p-4 sm:p-6 lg:p-8',
          )}
        >
          <Outlet />
        </main>

        {shellKind === 'employee' ? <EmployeeBottomNav /> : null}
        {shellKind === 'admin' ? <AdminBottomNav /> : null}
      </div>
    </div>
  )
}

export function MainLayout() {
  return (
    <LayoutProvider>
      <LeaveViewerProvider>
        <MainLayoutShell />
      </LeaveViewerProvider>
    </LayoutProvider>
  )
}
