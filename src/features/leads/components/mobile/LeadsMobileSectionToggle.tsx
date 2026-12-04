import { cn } from '@/lib/utils'

export type LeadsMobileSection = 'my' | 'pipeline'

type TabOption = {
  id: LeadsMobileSection
  label: string
}

type LeadsMobileSectionToggleProps = {
  value: LeadsMobileSection
  onChange: (section: LeadsMobileSection) => void
  tabs?: TabOption[]
}

const DEFAULT_TABS: TabOption[] = [
  { id: 'my', label: 'My leads' },
  { id: 'pipeline', label: 'Pipeline' },
]

export function LeadsMobileSectionToggle({
  value,
  onChange,
  tabs = DEFAULT_TABS,
}: LeadsMobileSectionToggleProps) {
  return (
    <div
      className="flex rounded-2xl bg-[#EEF0F6] p-1"
      role="tablist"
      aria-label="Leads sections"
    >
      {tabs.map((tab) => {
        const active = tab.id === value
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            className={cn(
              'flex-1 rounded-xl px-3 py-2.5 text-[13px] font-semibold transition-colors',
              active
                ? 'bg-white text-[#0F766E] shadow-[0_1px_3px_rgba(23,33,58,0.08)]'
                : 'text-[#667085]',
            )}
            onClick={() => onChange(tab.id)}
          >
            {tab.label}
          </button>
        )
      })}
    </div>
  )
}
