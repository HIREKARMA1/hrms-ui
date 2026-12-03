import { OverviewStatLink } from '@/components/navigation/OverviewStatLink'

import { cn } from '@/lib/utils'

type OverviewMetricTileProps = {
  label: string
  value: number | string
  to?: string
  className?: string
  valueClassName?: string
}

export function OverviewMetricTile({
  label,
  value,
  to,
  className,
  valueClassName = 'text-[#0F766E]',
}: OverviewMetricTileProps) {
  const tile = (
    <div
      className={cn(
        'rounded-xl border border-[#E2E6EF] bg-[#F0FDFA] p-4',
        to && 'transition-shadow hover:shadow-md',
        className,
      )}
    >
      <p className="text-xs text-[#667085]">{label}</p>
      <p className={cn('mt-1 text-2xl font-bold tabular-nums', valueClassName)}>{value}</p>
    </div>
  )

  if (!to) return tile

  return (
    <OverviewStatLink
      to={to}
      className="block cursor-pointer rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] focus-visible:ring-offset-2"
      aria-label={`${label}: ${value}. Open related section`}
    >
      {tile}
    </OverviewStatLink>
  )
}