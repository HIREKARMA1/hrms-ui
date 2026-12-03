import { CheckCircle2, Shield, Users } from 'lucide-react'

import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

type PermissionSummaryCardsProps = {
  totalPermissions: number | null
  usedInRoles: number | null
  unusedPermissions: number | null
  loading?: boolean
}

const cards = [
  {
    key: 'total',
    label: 'Total Permissions',
    icon: Shield,
    accent: 'bg-[#CCFBF1] text-[#0F766E]',
  },
  {
    key: 'used',
    label: 'Used in Roles',
    icon: Users,
    accent: 'bg-sky-50 text-sky-600',
  },
  {
    key: 'unused',
    label: 'Unused Permissions',
    icon: CheckCircle2,
    accent: 'bg-emerald-50 text-emerald-600',
  },
] as const

function formatValue(value: number | null) {
  return value == null ? '—' : String(value)
}

export function PermissionSummaryCards({
  totalPermissions,
  usedInRoles,
  unusedPermissions,
  loading = false,
}: PermissionSummaryCardsProps) {
  const values = {
    total: totalPermissions,
    used: usedInRoles,
    unused: unusedPermissions,
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {cards.map((card) => {
        const Icon = card.icon
        return (
          <Card
            key={card.key}
            className="border-border-soft shadow-[0_1px_2px_rgba(23,33,58,0.04)]"
          >
            <CardContent className="flex items-center gap-4 p-5">
              <div
                className={cn(
                  'flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl',
                  card.accent,
                )}
              >
                <Icon className="h-5 w-5" strokeWidth={1.9} />
              </div>
              <div className="min-w-0">
                <p className="text-sm text-text-secondary">{card.label}</p>
                {loading ? (
                  <Skeleton className="mt-2 h-8 w-14" />
                ) : (
                  <p className="mt-0.5 text-2xl font-bold tabular-nums text-navy">
                    {formatValue(values[card.key])}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}