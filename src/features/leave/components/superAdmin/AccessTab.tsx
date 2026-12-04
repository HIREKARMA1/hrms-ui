/**

 * Super Admin — identity shortcuts; leave-specific access planning for demo workspaces.

 */



import { KeyRound, Shield, Users } from 'lucide-react'

import { Link, useLocation } from 'react-router-dom'



import { Button } from '@/components/ui/button'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'



import { adminWorkspaceFromPath } from '@/features/rbac/utils/adminWorkspaceFromPath'



import { useLeaveViewer } from '../../hooks/useLeaveViewer'

import { LeaveTabHeader } from '../LeaveTabHeader'



export function AccessTab() {

  const { viewer } = useLeaveViewer()

  const isDemo = viewer.source === 'demo'

  const { pathname } = useLocation()

  const workspace = adminWorkspaceFromPath(pathname) ?? '/superadmin'



  const liveCards = [

    {

      title: 'Users',

      description: 'Invite, deactivate, and link employee records to user accounts.',

      icon: Users,

      to: `${workspace}/users`,

      cta: 'Open users',

    },

    {

      title: 'Roles & permissions',

      description: 'Control who can edit leave policy, approve requests, and run accruals.',

      icon: Shield,

      to: `${workspace}/roles`,

      cta: 'Open roles',

    },

  ] as const



  return (

    <div className="space-y-6">

      <LeaveTabHeader

        title="Access"

        subtitle={

          isDemo

            ? 'Preview how leave behaves per role in the demo workspace. Production identity is managed under Users and Roles.'

            : 'Manage organization access from the workspace modules below. Leave tabs respect your signed-in permissions.'

        }

      />



      {isDemo ? (

        <div className="grid gap-4 md:grid-cols-3">

          {[

            ...liveCards,

            {

              title: 'Sign-in & SSO',

              description: 'Connect production auth and retire the demo role switcher.',

              icon: KeyRound,

              planned: true,

            },

          ].map((item) => (

            <Card key={item.title}>

              <CardHeader className="flex flex-row items-start gap-3 space-y-0 pb-2">

                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-hrms-muted-bg text-hrms-primary">

                  <item.icon className="h-4 w-4" aria-hidden />

                </span>

                <div>

                  <CardTitle className="text-base font-semibold text-hrms-navy">{item.title}</CardTitle>

                  {'planned' in item && item.planned ? (

                    <p className="mt-1 text-xs font-medium uppercase tracking-wide text-hrms-text-muted">

                      Planned

                    </p>

                  ) : null}

                </div>

              </CardHeader>

              <CardContent className="space-y-3 pt-0 text-sm text-hrms-text-secondary">

                {item.description}

              </CardContent>

            </Card>

          ))}

        </div>

      ) : (

        <div className="grid gap-4 md:grid-cols-2">

          {liveCards.map((item) => (

            <Card key={item.title}>

              <CardHeader className="flex flex-row items-start gap-3 space-y-0 pb-2">

                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-hrms-muted-bg text-hrms-primary">

                  <item.icon className="h-4 w-4" aria-hidden />

                </span>

                <CardTitle className="text-base font-semibold text-hrms-navy">{item.title}</CardTitle>

              </CardHeader>

              <CardContent className="space-y-3 pt-0">

                <CardDescription className="text-sm leading-relaxed">{item.description}</CardDescription>

                <Button type="button" variant="outline" size="sm" asChild>

                  <Link to={item.to}>{item.cta}</Link>

                </Button>

              </CardContent>

            </Card>

          ))}

          <Card>

            <CardHeader className="flex flex-row items-start gap-3 space-y-0 pb-2">

              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-hrms-muted-bg text-hrms-primary">

                <KeyRound className="h-4 w-4" aria-hidden />

              </span>

              <div>

                <CardTitle className="text-base font-semibold text-hrms-navy">Permissions</CardTitle>

              </div>

            </CardHeader>

            <CardContent className="space-y-3 pt-0">

              <CardDescription className="text-sm leading-relaxed">

                Fine-grained feature access for leave, payroll, and recruitment modules.

              </CardDescription>

              <Button type="button" variant="outline" size="sm" asChild>

                <Link to={`${workspace}/permissions`}>Open permissions</Link>

              </Button>

            </CardContent>

          </Card>

        </div>

      )}



      {isDemo ? (

        <p className="text-sm text-hrms-text-secondary">

          Use the demo role switcher in the page header to preview Employee, Manager, HR Admin, and Super Admin leave

          experiences.

        </p>

      ) : (

        <p className="text-sm text-hrms-text-secondary">

          SSO and enterprise sign-in policies are configured outside this Leave module. Contact your platform administrator

          for authentication changes.

        </p>

      )}

    </div>

  )

}
