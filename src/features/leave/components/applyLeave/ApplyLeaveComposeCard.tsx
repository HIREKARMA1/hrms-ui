/**
 * Single-surface email compose shell: fixed recipient chrome + scrollable body.
 */

import type { ReactNode } from 'react'

type ApplyLeaveComposeCardProps = {
  chrome: ReactNode
  children: ReactNode
}

export function ApplyLeaveComposeCard({ chrome, children }: ApplyLeaveComposeCardProps) {
  return (
    <div className="flex min-w-0 flex-col p-2 sm:p-4 lg:min-h-0 lg:flex-1">
      <div className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-hrms-border/80 bg-white shadow-sm ring-1 ring-black/[0.02] lg:min-h-0 lg:max-h-full">
        <div className="min-w-0 shrink-0 bg-white">{chrome}</div>
        <div className="min-w-0 overscroll-contain lg:max-h-[min(52vh,32rem)] lg:min-h-0 lg:overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  )
}