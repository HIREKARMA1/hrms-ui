/**
 * Right-column summary for Apply leave dialog (days, balance, approval stepper).
 */

import { AlertTriangle, CircleAlert } from 'lucide-react'

import { cn } from '@/lib/utils'

import type { ResolvedApprovalStep } from '../../utils/getApprovalChain'
import type { LeaveValidationResult } from '../../utils/validateLeaveRequest'
import { ApplyLeaveApprovalSteps } from './ApplyLeaveApprovalSteps'
import { ApplyLeaveEmailPreview, type ApplyLeaveEmailPreviewProps } from './ApplyLeaveEmailPreview'
import { ApplyLeaveProgressChecklist } from './ApplyLeaveProgressChecklist'
import { ApplyLeaveSectionTitle } from './ApplyLeaveSectionTitle'

type ApplyLeaveSummaryPanelProps = {
  preview: LeaveValidationResult | null
  chain: ResolvedApprovalStep[]
  /** Null when the balance is not known (e.g. still loading from the server). */
  balanceBefore: number | null
  balanceAfter: number | null
  applicantName: string
  hasDates: boolean
  hasType: boolean
  hasReason: boolean
  hasSubject?: boolean
  showSubjectStep?: boolean
  onBehalf?: boolean
  submitterName?: string
  /** Email-compose summary rail */
  composeSubject?: string
  reasonPreview?: string
  notifyToEmpty?: boolean
  notifyLoadError?: string | null
  /** Compose To drives approval flow for every applicant role. */
  notifyWorkflow?: boolean
  notifyTo?: string[] | null
  notifyToLoading?: boolean
  layout?: 'classic' | 'rail'
  /** Mirrors the HTML email approvers receive (compose layout). */
  emailPreview?: ApplyLeaveEmailPreviewProps | null
}

export function ApplyLeaveSummaryPanel({
  preview,
  chain,
  balanceBefore,
  balanceAfter,
  applicantName,
  hasDates,
  hasType,
  hasReason,
  hasSubject = true,
  showSubjectStep = false,
  onBehalf,
  submitterName,
  composeSubject,
  notifyToEmpty,
  notifyLoadError,
  notifyWorkflow,
  notifyTo,
  notifyToLoading,
  layout = 'classic',
  emailPreview,
}: ApplyLeaveSummaryPanelProps) {
  const ready = hasDates && preview != null
  const known = ready && balanceBefore !== null && balanceAfter !== null
  const nonDeducting = ready && preview.daysCounted > 0 && balanceBefore === 0
  const low = known && balanceAfter < 2
  const negative = known && balanceAfter < 0
  const showBar = known && preview.daysCounted > 0 && balanceBefore > 0
  const pct = showBar ? Math.max(0, Math.min(100, (balanceAfter / balanceBefore) * 100)) : 0

  const rail = layout === 'rail'

  return (
    <aside
      className={cn(
        'flex h-full min-h-[12rem] flex-col lg:min-h-0',
        rail ? 'px-1 py-1 sm:px-2' : 'rounded-xl border border-hrms-border/50 bg-hrms-lavender/35 p-4',
      )}
    >
      {rail && emailPreview ? (
        <div className="mb-4 space-y-2">
          <ApplyLeaveEmailPreview {...emailPreview} />
          {notifyLoadError ? (
            <p className="text-xs text-hrms-danger">{notifyLoadError}</p>
          ) : null}
          {notifyToEmpty ? (
            <p className="text-xs leading-snug text-hrms-text-secondary">
              No direct approver in <span className="font-medium">To</span>; Cc recipients and HRMS still
              receive the request.
            </p>
          ) : null}
          {composeSubject ? (
            <p className="text-[11px] text-hrms-text-muted">
              <span className="font-semibold text-hrms-text-secondary">Subject:</span>{' '}
              <span className="text-hrms-navy">{composeSubject}</span>
            </p>
          ) : null}
        </div>
      ) : null}

      <ApplyLeaveSectionTitle>{rail ? 'Summary' : 'Preview'}</ApplyLeaveSectionTitle>
      <p className="mt-2 text-xs text-hrms-text-secondary">
        {ready
          ? 'Review days and balance before submitting.'
          : 'Complete the steps below. Days and balance appear once dates are set.'}
      </p>
      <ApplyLeaveProgressChecklist
        hasType={hasType}
        hasDates={hasDates}
        hasReason={hasReason}
        hasSubject={hasSubject}
        showSubjectStep={showSubjectStep}
      />

      <div className="mt-4 grid grid-cols-2 gap-3">
        <StatTile
          label="Days counted"
          value={ready ? String(preview.daysCounted) : '—'}
          large
          flat={rail}
        />
        <StatTile
          label="Balance after"
          value={nonDeducting ? '0' : known ? String(balanceAfter) : '—'}
          tone={known ? (negative ? 'danger' : low ? 'warning' : 'default') : nonDeducting ? 'default' : 'muted'}
          flat={rail}
        />
      </div>

      {ready && (preview.extraLwpDays ?? 0) > 0 ? (
        <p className="mt-2 rounded-lg bg-white/80 px-3 py-2 text-xs tabular-nums text-hrms-navy">
          <span className="font-semibold">
            {Math.round((preview.daysCounted - preview.extraLwpDays) * 100) / 100} paid
          </span>
          {' · '}
          <span className="font-semibold">{preview.extraLwpDays} loss of pay</span>
        </p>
      ) : null}

      {nonDeducting ? (
        <p className="mt-2 text-xs text-hrms-text-secondary">This request does not reduce a paid balance (0 days available).</p>
      ) : known ? (
        <p className="mt-2 text-xs tabular-nums text-hrms-text-secondary">
          From <span className="font-medium text-hrms-navy">{balanceBefore}</span> days available
        </p>
      ) : null}

      {showBar ? (
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-white">
          <div
            className={cn('h-full rounded-full bg-hrms-primary', negative && 'bg-hrms-danger')}
            style={{ width: `${pct}%` }}
          />
        </div>
      ) : (
        <div className="mt-2 h-2 rounded-full bg-white/80" aria-hidden />
      )}

      {preview?.errors.length ? (
        <div className="mt-5 space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-hrms-danger">Must fix</p>
          <ul className="space-y-2">
            {preview.errors.map((err) => (
              <li key={err} className="flex gap-2 rounded-lg bg-hrms-danger/10 p-2.5 text-xs leading-snug text-hrms-navy">
                <CircleAlert className="h-4 w-4 shrink-0 text-hrms-danger" aria-hidden />
                {err}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {preview?.warnings.length ? (
        <div className={cn('space-y-2', preview?.errors.length ? 'mt-3' : 'mt-5')}>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-800">Heads up</p>
          <ul className="space-y-2">
            {preview.warnings.map((warn) => (
              <li key={warn} className="flex gap-2 rounded-lg bg-hrms-warning/10 p-2.5 text-xs leading-snug text-hrms-navy">
                <AlertTriangle className="h-4 w-4 shrink-0 text-hrms-warning" aria-hidden />
                {warn}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="mt-6">
        <ApplyLeaveSectionTitle>Approval flow</ApplyLeaveSectionTitle>
        <div className="mt-3">
          <ApplyLeaveApprovalSteps
            onBehalf={onBehalf}
            applicantName={applicantName}
            submitterName={submitterName}
            chain={chain}
            notifyWorkflow={notifyWorkflow}
            notifyTo={notifyTo}
            notifyToLoading={notifyToLoading}
          />
        </div>
      </div>
    </aside>
  )
}

function StatTile({
  label,
  value,
  large,
  tone = 'default',
  flat,
}: {
  label: string
  value: string
  large?: boolean
  tone?: 'default' | 'muted' | 'warning' | 'danger'
  flat?: boolean
}) {
  return (
    <div
      className={cn(
        'rounded-lg px-3 py-2',
        flat ? 'border border-hrms-border/50 bg-white' : 'border border-white/60 bg-white/70',
      )}
    >
      <p className="text-[11px] font-medium text-hrms-text-secondary">{label}</p>
      <p
        className={cn(
          'mt-0.5 tabular-nums font-semibold text-hrms-navy',
          large ? 'text-2xl' : 'text-lg',
          tone === 'danger' && 'text-hrms-danger',
          tone === 'warning' && 'text-hrms-warning',
          tone === 'muted' && 'text-hrms-text-muted',
        )}
      >
        {value}
      </p>
    </div>
  )
}
