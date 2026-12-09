import { CALENDAR_ACTIVE_SECTION_PILL } from './shared/officeCalendarUi'

type OfficeCalendarPageHeaderProps = {
  activeSection?: string
  /** @deprecated Holidays UI removed; kept for call-site compatibility. */
  companyHolidaysMobile?: boolean
}

export function OfficeCalendarPageHeader({
  activeSection,
}: OfficeCalendarPageHeaderProps) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-2">
      <div>
        <h1 className="text-[22px] font-bold tracking-tight text-hrms-navy lg:text-[28px]">
          Office Calendar
        </h1>
        <p className="mt-1 text-[13px] text-hrms-text-secondary lg:text-sm">
          Events and meetings in one schedule for every role.
        </p>
      </div>
      {activeSection ? (
        <span className={`${CALENDAR_ACTIVE_SECTION_PILL} hidden lg:inline-flex`}>
          {activeSection}
        </span>
      ) : null}
    </div>
  )
}