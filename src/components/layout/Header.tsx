import {
  Bell,
  ChevronDown,
  CircleHelp,
  KeyRound,
  LogOut,
  Menu,
  Search,
  Settings,
  UserRound,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'

import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'

import { useAuthenticatedUser } from '@/features/auth/hooks/useAuthenticatedUser'
import { useSignOut } from '@/features/auth/hooks/useSignOut'
import { getUserDisplayName, getUserInitials } from '@/features/auth/utils/authUser'
import { WorkspaceSwitcher } from '@/features/rbac/components/WorkspaceSwitcher'
import { useOptionalRbacSession } from '@/features/rbac/hooks/useRbacSession'

import { useLayout } from './LayoutContext'
import { Sidebar } from './Sidebar'

export function Header() {
  const navigate = useNavigate()
  const { mobileOpen, setMobileOpen } = useLayout()
  const rbac = useOptionalRbacSession()
  const { user } = useAuthenticatedUser()
  const { signOut, isSigningOut } = useSignOut()
  // Identity always comes from the Redux auth user; the workspace only sets the role label.
  const displayName = user ? getUserDisplayName(user) : 'User'
  const email = user?.email ?? ''
  // Workspace label for a role the user holds (RoleLayout enforces that).
  const roleLabel = rbac?.roleLabel ?? user?.role ?? ''
  const initials = user ? getUserInitials(user) : 'U'
  const roleMobileShell =
    rbac?.routePrefix === '/employee' ||
    rbac?.routePrefix === '/hradmin' ||
    rbac?.routePrefix === '/superadmin' ||
    rbac?.routePrefix === '/manager'

  return (
    <header className="sticky top-0 z-20 border-b border-border-soft bg-white/95 backdrop-blur">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
        {!roleMobileShell ? (
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="shrink-0 lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </Button>
        ) : null}

        <div className="relative min-w-0 flex-1 max-w-xl">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-text-secondary"
            aria-hidden="true"
          />
          <Input
            type="search"
            placeholder="Search employees, documents, requests..."
            className="h-10 border-border-soft bg-muted-bg pl-10 shadow-none focus-visible:bg-white"
          />
        </div>

        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="relative text-text-secondary hover:bg-muted-bg hover:text-navy"
            aria-label="Notifications"
          >
            <Bell className="h-5 w-5" />
            <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-hrms-danger ring-2 ring-white" />
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="hidden text-text-secondary hover:bg-muted-bg hover:text-navy sm:inline-flex"
            aria-label="Help"
          >
            <CircleHelp className="h-5 w-5" />
          </Button>

          <WorkspaceSwitcher />

          {/* modal={false}: modal menus set body pointer-events:none and freeze the fixed sidebar */}
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="flex items-center gap-2.5 rounded-xl px-1.5 py-1.5 transition-colors hover:bg-muted-bg focus-visible:ring-2 focus-visible:ring-teal-light focus-visible:outline-none"
              >
                <Avatar className="h-9 w-9">
                  <AvatarFallback>{initials || 'U'}</AvatarFallback>
                </Avatar>
                <div className="hidden text-left md:block">
                  <p className="max-w-[220px] truncate text-sm font-semibold text-navy">
                    {displayName}
                  </p>
                  <p className="text-xs text-text-secondary">{roleLabel}</p>
                </div>
                <ChevronDown className="hidden h-4 w-4 text-text-secondary md:block" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuLabel>
                My Account
                {email && email !== displayName ? (
                  <span className="block truncate text-xs font-normal text-slate-500">
                    {email}
                  </span>
                ) : null}
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onSelect={() => {
                  if (rbac?.routePrefix === '/employee') {
                    navigate('/employee/profile')
                    return
                  }
                  if (user?.employeeId && rbac?.routePrefix) {
                    navigate(`${rbac.routePrefix}/employees/profile/${user.employeeId}`)
                  }
                }}
              >
                <UserRound className="mr-2 h-4 w-4" />
                Profile
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Settings className="mr-2 h-4 w-4" />
                Settings
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => {
                  navigate('/account/change-password')
                }}
              >
                <KeyRound className="mr-2 h-4 w-4" />
                Change password
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                disabled={isSigningOut}
                onSelect={() => {
                  void signOut()
                }}
              >
                <LogOut className="mr-2 h-4 w-4" />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          side="left"
          className="w-[280px] border-0 bg-navy p-0 text-white sm:max-w-[280px] [&>button]:text-white"
        >
          <SheetTitle className="sr-only">Navigation menu</SheetTitle>
          <Sidebar variant="mobile" onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>
    </header>
  )
}
