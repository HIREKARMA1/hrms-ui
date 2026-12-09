/**
 * Compact vertical step list for apply-leave preview (notify To or policy chain).
 */

import type { ResolvedApprovalStep } from '../../utils/getApprovalChain'
import {
  buildApplyLeaveWorkflowSteps,
  type ApplyLeaveWorkflowStep,
} from '../../utils/buildApplyLeaveWorkflowSteps'

type Props = {
  onBehalf?: boolean
  applicantName: string
  submitterName?: string
  chain: ResolvedApprovalStep[]
  /** Mirror compose-preview To (employee, manager, HR, on-behalf). */
  notifyWorkflow?: boolean
  notifyTo?: string[] | null
  notifyToLoading?: boolean
}

function WorkflowStepBody({ step }: { step: ApplyLeaveWorkflowStep }) {
  if (step.emails?.length) {
    return (
      <ul className="mt-0.5 space-y-0.5">
        {step.emails.map((email) => (
          <li key={email} className="break-all text-sm text-hrms-navy">
            {email}
          </li>
        ))}
      </ul>
    )
  }
  return <p className="text-sm text-hrms-navy">{step.detail ?? '—'}</p>
}

export function ApplyLeaveApprovalSteps({
  onBehalf,
  applicantName,
  submitterName,
  chain,
  notifyWorkflow = false,
  notifyTo,
  notifyToLoading,
}: Props) {
  const steps = buildApplyLeaveWorkflowSteps({
    onBehalf,
    applicantName,
    submitterName,
    notifyWorkflow,
    notifyTo,
    notifyToLoading,
    chain,
  })

  return (
    <ol className="space-y-0">
      {steps.map((step, index) => (
        <li key={step.key} className="relative flex gap-3 pb-4 last:pb-0">
          {index < steps.length - 1 ? (
            <span className="absolute left-[5px] top-2.5 h-[calc(100%-6px)] w-px bg-hrms-border" aria-hidden />
          ) : null}
          <span className="relative z-[1] mt-1.5 h-2 w-2 shrink-0 rounded-full bg-hrms-primary" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-hrms-text-secondary">{step.title}</p>
            <WorkflowStepBody step={step} />
          </div>
        </li>
      ))}
    </ol>
  )
}