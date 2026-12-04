import { isOfficeCalendarHolidayTab } from '../utils/officeCalendarTabFeatures'
import { CALENDAR_ACTIVE_SECTION_PILL } from './shared/officeCalendarUi'

type OfficeCalendarPageHeaderProps = {
  activeSection?: string
  /** Employee/manager holidays browse uses Company Holidays chrome on mobile */
  companyHolidaysMobile?: boolean
}

export function OfficeCalendarPageHeader({
  activeSection,
  companyHolidaysMobile = false,
}: OfficeCalendarPageHeaderProps) {
  const isHolidays = Boolean(activeSection && isOfficeCalendarHolidayTab(activeSection))
  const mobileCompanyHolidays = companyHolidaysMobile && isHolidays

  return (
    <div className="flex flex-wrap items-end justify-between gap-2">
      <div>
        <h1 className="text-[22px] font-bold tracking-tight text-hrms-navy lg:text-[28px]">
          <span className={mobileCompanyHolidays ? 'lg:hidden' : 'hidden'}>Company Holidays</span>
          <span className={mobileCompanyHolidays ? 'hidden lg:inline' : undefined}>
            Office Calendar
          </span>
        </h1>
        <p className="mt-1 text-[13px] text-hrms-text-secondary lg:text-sm">
          <span className={mobileCompanyHolidays ? 'lg:hidden' : 'hidden'}>
            Browse and manage company holidays on the calendar and list views.
          </span>
          <span className={mobileCompanyHolidays ? 'hidden lg:inline' : undefined}>
            Company holidays, events, and meetings in one schedule for every role.
          </span>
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