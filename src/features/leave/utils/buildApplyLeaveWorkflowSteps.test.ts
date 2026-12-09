import { describe, expect, it } from 'vitest'

import { buildApplyLeaveWorkflowSteps } from './buildApplyLeaveWorkflowSteps'

describe('buildApplyLeaveWorkflowSteps', () => {
  it('uses compose To for self apply (all roles)', () => {
    const steps = buildApplyLeaveWorkflowSteps({
      applicantName: 'Akash kumar sahu',
      notifyWorkflow: true,
      notifyTo: ['sohan@hirekarma.in', 'rohit@hirekarma.in'],
      chain: [],
    })
    expect(steps.map((s) => s.title)).toEqual(['You', 'To'])
    expect(steps[1].emails).toEqual(['sohan@hirekarma.in', 'rohit@hirekarma.in'])
  })

  it('does not include Cc in notify workflow', () => {
    const steps = buildApplyLeaveWorkflowSteps({
      applicantName: 'Pat',
      notifyWorkflow: true,
      notifyTo: ['manager@example.com'],
      chain: [{ level: 'HR', approverId: 'x', approverName: 'HR approval', label: 'HR' }],
    })
    expect(steps.some((s) => s.title === 'Cc')).toBe(false)
    expect(steps).toHaveLength(2)
  })

  it('falls back to policy chain when compose workflow is off', () => {
    const steps = buildApplyLeaveWorkflowSteps({
      applicantName: 'Pat',
      notifyWorkflow: false,
      chain: [{ level: 'HR', approverId: 'x', approverName: 'HR approval', label: 'HR' }],
    })
    expect(steps[1]).toMatchObject({ title: 'HR', detail: 'HR approval' })
  })

  it('on-behalf adds applicant and submitter before To', () => {
    const steps = buildApplyLeaveWorkflowSteps({
      onBehalf: true,
      applicantName: 'Nitish',
      submitterName: 'Satya',
      notifyWorkflow: true,
      notifyTo: ['akash@hirekarma.in'],
      chain: [],
    })
    expect(steps.map((s) => s.title)).toEqual(['Applicant', 'Submitted by', 'To'])
    expect(steps[2].emails).toEqual(['akash@hirekarma.in'])
  })
})