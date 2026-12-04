/**
 * Copy when `GET /leave-approval/pending` is not called or cannot apply (no linked employee).
 * Super Admin / HR users do not need an employee record for org-wide leave review.
 */

export const WORKFLOW_QUEUE_NO_EMPLOYEE_LINK_MESSAGE =
  'Workflow step approvals need a sign-in linked to an employee. Organisation review works under All requests — or sign in as a linked approver account.'

export const WORKFLOW_QUEUE_ALL_REQUESTS_HINT =
  'Multi-level workflow approvals need a user linked to an employee. You can still review and action organisation leave on this tab.'