import { House } from 'lucide-react'

import { cn } from '@/lib/utils'

/** Small "WFH" marker for attendance days whose status comes from web punches. */
export function WfhDayChip({ title, className }: { title?: string; className?: string }) {
  return (
    <span
      title={title}
      className={cn(
        'inline-flex items-center gap-1 rounded-full bg-[#EDE9FE] px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wide text-[#7C3AED]',
        className,
      )}
    >
      <House className="h-3 w-3" aria-hidden />
      WFH
    </span>
  )
}
