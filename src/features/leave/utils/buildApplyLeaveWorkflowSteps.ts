/**
 * Steps for apply-leave summary: compose To recipients or legacy policy chain.
 */

import type { ResolvedApprovalStep } from './getApprovalChain'

export type ApplyLeaveWorkflowStep = {
  key: string
  title: string
  detail?: string
  emails?: string[]
}

export function buildApplyLeaveWorkflowSteps(input: {
  onBehalf?: boolean
  applicantName: string
  submitterName?: string
  /** When true, show You/Applicant then To from compose preview (no Cc). */
  notifyWorkflow: boolean
  notifyTo?: string[] | null
  notifyToLoading?: boolean
  chain: ResolvedApprovalStep[]
}): ApplyLeaveWorkflowStep[] {
  const head: ApplyLeaveWorkflowStep[] = input.onBehalf
    ? [
        { key: 'applicant', title: 'Applicant', detail: input.applicantName },
        {
          key: 'submitter',
          title: 'Submitted by',
          detail: input.submitterName ?? 'HR',
        },
      ]
    : [{ key: 'you', title: 'You', detail: input.applicantName }]

  if (input.notifyWorkflow) {
    if (input.notifyToLoading && input.notifyTo == null) {
      return [...head, { key: 'to', title: 'To', detail: 'Loading recipients…' }]
    }
    const emails = (input.notifyTo ?? []).filter(Boolean)
    if (emails.length === 0) {
      return [...head, { key: 'to', title: 'To', detail: '—' }]
    }
    return [...head, { key: 'to', title: 'To', emails }]
  }

  return [
    ...head,
    ...input.chain.map((step) => ({
      key: step.level,
      title: step.label,
      detail: step.approverName,
    })),
  ]
}