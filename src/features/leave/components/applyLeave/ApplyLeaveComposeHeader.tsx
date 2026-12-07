/**
 * Email-style header (From / To / Cc / Subject) for leave apply.
 */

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
  value,
  valueClassName,
}: {
  label: string
  value: string
  valueClassName?: string
}) {
  return (
    <div className="grid grid-cols-[3.25rem_1fr] gap-x-3 gap-y-0.5 text-sm">
      <span className="pt-0.5 text-xs font-semibold uppercase tracking-wide text-hrms-text-muted">
        {label}
      </span>
      <span className={cn('min-w-0 break-words text-hrms-text', valueClassName)}>{value}</span>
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
  const toDisplay = loading ? 'Loading…' : preview?.to.length ? preview.to.join(', ') : '—'
  const ccDisplay = loading ? 'Loading…' : preview?.cc.length ? preview.cc.join(', ') : '—'

  return (
    <div className="space-y-2 border-b border-hrms-border/70 bg-hrms-muted-bg/25 px-5 py-4">
      <ComposeRow label="From" value={fromDisplay} />
      <ComposeRow label="To" value={toDisplay} />
      <ComposeRow label="Cc" value={ccDisplay} />
      <ComposeRow label="Subject" value={subject || 'Leave request'} valueClassName="font-medium" />
      {errorMessage ? <p className="text-xs text-hrms-danger">{errorMessage}</p> : null}
      {!loading && preview && preview.to.length === 0 ? (
        <p className="text-xs text-amber-900">
          No To recipients were resolved for this applicant. The request can still be submitted in HRMS.
        </p>
      ) : null}
    </div>
  )
}