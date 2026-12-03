import { cn } from '@/lib/utils'

type LeadCallStatusPillProps = {
  name: string | null | undefined
  className?: string
}

export function LeadCallStatusPill({ name, className }: LeadCallStatusPillProps) {
  if (!name?.trim()) {
    return <span className="text-xs text-hrms-text-muted">—</span>
  }
  return (
    <span
      className={cn(
        'inline-flex max-w-[11rem] truncate rounded-md bg-[#ECFDF5] px-2 py-0.5 text-xs font-medium text-[#0F766E]',
        className,
      )}
      title={name}
    >
      {name}
    </span>
  )
}
