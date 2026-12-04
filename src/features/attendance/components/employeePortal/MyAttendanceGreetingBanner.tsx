import { Clock3 } from 'lucide-react'

import { employeeAttendanceGreeting } from '../../utils/employeeAttendanceGreeting'

type MyAttendanceGreetingBannerProps = {
  displayName: string
}

export function MyAttendanceGreetingBanner({ displayName }: MyAttendanceGreetingBannerProps) {
  const greeting = employeeAttendanceGreeting(displayName)

  return (
    <section className="relative overflow-hidden rounded-[1.25rem] border border-[#D8F3EE] bg-gradient-to-br from-[#E6F7F5] via-[#F0FDFA] to-[#F7F8FC] px-4 py-5 sm:px-6 sm:py-6">
      <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-[#0F766E]/10 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-8 right-8 h-20 w-20 rounded-full bg-[#14B8A6]/15 blur-xl" />

      <div className="relative flex items-start gap-3 sm:items-center sm:gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-[#0F766E] shadow-[0_2px_8px_rgba(15,118,110,0.12)]">
          <Clock3 className="h-5 w-5" aria-hidden />
        </div>
        <div className="min-w-0">
          <h1 className="text-[20px] font-bold tracking-tight text-[#17213A] sm:text-2xl">
            {greeting}
          </h1>
          <p className="mt-1 text-[13px] text-[#667085] sm:text-sm">
            Your attendance overview for today.
          </p>
        </div>
      </div>
    </section>
  )
}
