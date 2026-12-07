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
    <div className="flex min-h-0 flex-1 flex-col p-4 sm:p-5">
      <div className="flex min-h-0 min-h-[18rem] flex-1 flex-col overflow-hidden rounded-xl border border-hrms-border/80 bg-white shadow-sm ring-1 ring-black/[0.02]">
        <div className="shrink-0 bg-white">{chrome}</div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
      </div>
    </div>
  )
}