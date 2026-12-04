import { Clock3 } from 'lucide-react'

import { employeeAttendanceGreeting } from '../../utils/employeeAttendanceGreeting'

type MyAttendanceGreetingBannerProps = {
  displayName: string
}

export function MyAttendanceGreetingBanner({ displayName }: MyAttendanceGreetingBannerProps) {
  const greeting = employeeAttendanceGreeting(displayName)

  return (
    <section className="relative overflow-hidden rounded-2xl border border-border-soft bg-gradient-to-r from-[#E6F7F5] via-[#F0FDFA] to-white px-4 py-5 shadow-[0_1px_2px_rgba(23,33,58,0.04)] sm:px-6 sm:py-6">
      <div className="pointer-events-none absolute -right-6 -top-8 h-28 w-28 rounded-full bg-teal/10 blur-2xl" />
      <div className="pointer-events-none absolute bottom-0 right-10 h-16 w-16 rounded-full bg-[#14B8A6]/15 blur-xl" />

      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3 sm:items-center sm:gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal text-white shadow-sm sm:h-12 sm:w-12">
            <Clock3 className="h-5 w-5" aria-hidden />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl font-bold tracking-tight text-navy sm:text-2xl">
              {greeting} <span aria-hidden>👋</span>
            </h1>
            <p className="mt-1 text-sm text-text-secondary">
              Here&apos;s your attendance overview for today.
            </p>
          </div>
        </div>
        <p className="hidden text-sm font-medium text-teal md:block">Be on time, achieve more!</p>
      </div>
    </section>
  )
}
