import { cn } from '@/lib/utils'

import type { OfficeCalendarPageTabId } from '../../hooks/useOfficeCalendarPageTabs'
import { isOfficeCalendarHolidayTab } from '../../utils/officeCalendarTabFeatures'

type OfficeCalendarMobileSectionToggleProps = {
  activeTab: OfficeCalendarPageTabId
  onChange: (tab: 'Calendar' | 'Holidays') => void
}

export function OfficeCalendarMobileSectionToggle({
  activeTab,
  onChange,
}: OfficeCalendarMobileSectionToggleProps) {
  const holidaysActive = isOfficeCalendarHolidayTab(activeTab)
  const value = holidaysActive ? 'holidays' : 'calendar'

  return (
    <div
      className="flex rounded-2xl bg-[#EEF0F6] p-1 lg:hidden"
      role="tablist"
      aria-label="Office Calendar sections"
    >
      {(
        [
          { id: 'calendar' as const, label: 'Calendar' },
          { id: 'holidays' as const, label: 'Holidays' },
        ] as const
      ).map((tab) => {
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
            onClick={() => onChange(tab.id === 'calendar' ? 'Calendar' : 'Holidays')}
          >
            {tab.label}
          </button>
        )
      })}
    </div>
  )
}
