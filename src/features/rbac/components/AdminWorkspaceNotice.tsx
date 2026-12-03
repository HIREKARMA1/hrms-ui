/**
 * Consistent info / read-only notices on signed-in org admin workspaces (Super Admin, HR Admin).
 */

import { Info, Lock } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

type AdminWorkspaceNoticeProps = {
  children: ReactNode
  title?: string
  variant?: 'info' | 'read-only'
  className?: string
}

export function AdminWorkspaceNotice({
  children,
  title,
  variant = 'info',
  className,
}: AdminWorkspaceNoticeProps) {
  const Icon = variant === 'read-only' ? Lock : Info
  return (
    <div
      role="note"
      className={cn(
        'flex gap-3 rounded-xl border px-4 py-3 text-sm text-hrms-text-secondary',
        variant === 'read-only'
          ? 'border-hrms-warning/30 bg-hrms-warning/5'
          : 'border-hrms-border bg-hrms-muted-bg/60',
        className,
      )}
    >
      <Icon
        className={cn(
          'mt-0.5 h-4 w-4 shrink-0',
          variant === 'read-only' ? 'text-hrms-warning' : 'text-hrms-primary',
        )}
        aria-hidden
      />
      <div className="min-w-0 space-y-1">
        {title ? <p className="font-semibold text-hrms-navy">{title}</p> : null}
        <div className="leading-relaxed">{children}</div>
      </div>
    </div>
  )
}