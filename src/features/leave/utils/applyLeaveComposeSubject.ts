/** Subject line shown in the email-style apply dialog. */
export function applyLeaveComposeSubject(input: {
  applicantName: string
  leaveTypeLabel?: string
  fromDate?: string
  toDate?: string
}): string {
  const typePart = input.leaveTypeLabel?.trim()
  const from = input.fromDate?.trim()
  const to = input.toDate?.trim()
  let range = ''
  if (from) {
    range = to && to !== from ? `${from} to ${to}` : from
  }
  return ['Leave request', input.applicantName, typePart, range].filter(Boolean).join(' · ')
}