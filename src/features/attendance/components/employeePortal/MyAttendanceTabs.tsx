import { cn } from '@/lib/utils'

export type MyAttendanceTabId = 'overview' | 'history' | 'regularization'

const TABS: Array<{ id: MyAttendanceTabId; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'history', label: 'Attendance History' },
  { id: 'regularization', label: 'Regularization' },
]

type MyAttendanceTabsProps = {
  value: MyAttendanceTabId
  onChange: (tab: MyAttendanceTabId) => void
}

export function MyAttendanceTabs({ value, onChange }: MyAttendanceTabsProps) {
  return (
    <div
      className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      role="tablist"
      aria-label="My Attendance sections"
    >
      {TABS.map((tab) => {
        const active = tab.id === value
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className={cn(
              'whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition-colors',
              active
                ? 'bg-teal text-white shadow-sm'
                : 'bg-white text-text-secondary ring-1 ring-border-soft hover:bg-[#F0FDFA] hover:text-teal',
            )}
          >
            {tab.label}
          </button>
        )
      })}
    </div>
  )
}
