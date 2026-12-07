/**
 * Email-style header (From / To / Cc / Subject) for leave apply.
 */

import { useState } from 'react'

import { cn } from '@/lib/utils'

import type { BackendLeaveComposePreview } from '../../api/leaveApi.types'

type ApplyLeaveComposeHeaderProps = {
  preview: BackendLeaveComposePreview | null | undefined
  subject: string
  loading?: boolean
  enabled?: boolean
  errorMessage?: string | null
}

function formatAddress(name: string, email: string): string {
  const trimmedName = name.trim()
  if (!trimmedName || trimmedName.toLowerCase() === email.toLowerCase()) {
    return email
  }
  return `${trimmedName} <${email}>`
}

function ComposeRow({
  label,
  children,
  valueClassName,
}: {
  label: string
  children: React.ReactNode
  valueClassName?: string
}) {
  return (
    <div className="grid grid-cols-[3.25rem_minmax(0,1fr)] items-start gap-x-3 gap-y-1 border-b border-hrms-border/40 py-2.5 last:border-b-0">
      <span className="pt-0.5 text-[11px] font-semibold uppercase tracking-wide text-hrms-text-muted">
        {label}
      </span>
      <div className={cn('min-w-0 text-sm text-hrms-text', valueClassName)}>{children}</div>
    </div>
  )
}

function RecipientChips({
  emails,
  loading,
  maxCollapsed = 3,
}: {
  emails: string[]
  loading?: boolean
  maxCollapsed?: number
}) {
  const [expanded, setExpanded] = useState(false)

  if (loading) {
    return <span className="text-hrms-text-muted">Loading…</span>
  }
  if (emails.length === 0) {
    return <span className="text-hrms-text-muted">—</span>
  }

  const showAll = expanded || emails.length <= maxCollapsed
  const visible = showAll ? emails : emails.slice(0, maxCollapsed)
  const hiddenCount = emails.length - visible.length

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {visible.map((email) => (
        <span
          key={email}
          className="inline-block max-w-full truncate rounded-md border border-hrms-border/60 bg-hrms-muted-bg/50 px-2 py-0.5 text-xs font-medium text-hrms-navy"
          title={email}
        >
          {email}
        </span>
      ))}
      {!showAll && hiddenCount > 0 ? (
        <button
          type="button"
          className="text-xs font-semibold text-hrms-primary underline-offset-2 hover:underline"
          onClick={() => setExpanded(true)}
        >
          +{hiddenCount} more
        </button>
      ) : null}
      {expanded && emails.length > maxCollapsed ? (
        <button
          type="button"
          className="text-xs font-medium text-hrms-text-muted underline-offset-2 hover:underline"
          onClick={() => setExpanded(false)}
        >
          Show less
        </button>
      ) : null}
    </div>
  )
}

export function ApplyLeaveComposeHeader({
  preview,
  subject,
  loading,
  enabled = true,
  errorMessage,
}: ApplyLeaveComposeHeaderProps) {
  if (!enabled) {
    return null
  }

  const from = preview?.from
  const fromDisplay = loading
    ? 'Loading…'
    : from
      ? formatAddress(from.name, from.email)
      : '—'

  return (
    <div className="border-b border-hrms-border/70 px-4 pb-1 pt-3 sm:px-5 sm:pt-4">
      <ComposeRow label="From">
        <span className="break-words">{fromDisplay}</span>
      </ComposeRow>
      <ComposeRow label="To">
        <RecipientChips emails={preview?.to ?? []} loading={loading} />
      </ComposeRow>
      <ComposeRow label="Cc">
        <RecipientChips emails={preview?.cc ?? []} loading={loading} maxCollapsed={2} />
      </ComposeRow>
      <ComposeRow label="Subject" valueClassName="font-medium text-hrms-navy">
        {subject || 'Leave request'}
      </ComposeRow>
      {errorMessage ? (
        <p className="pb-2 text-xs text-hrms-danger">{errorMessage}</p>
      ) : null}
    </div>
  )
}

/** For summary rail callouts (empty To is routing, not a compose error). */
export function leaveComposeNotifyToEmpty(
  preview: BackendLeaveComposePreview | null | undefined,
  loading?: boolean,
): boolean {
  return Boolean(!loading && preview && preview.to.length === 0)
}