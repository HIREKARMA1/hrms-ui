import { Building2, House } from 'lucide-react'

import { cn } from '@/lib/utils'

/** Small "WFH" / "Client" marker for attendance days whose status comes from web punches. */
export function WfhDayChip({
  title,
  className,
  client = false,
}: {
  title?: string
  className?: string
  client?: boolean
}) {
  const Icon = client ? Building2 : House
  return (
    <span
      title={title}
      className={cn(
        'inline-flex items-center gap-1 rounded-full bg-[#EDE9FE] px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wide text-[#7C3AED]',
        className,
      )}
    >
      <Icon className="h-3 w-3" aria-hidden />
      {client ? 'Client' : 'WFH'}
    </span>
  )
}
