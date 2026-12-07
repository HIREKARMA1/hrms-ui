/** True when the server has no GET /leaves/compose-preview (legacy :id route catches the path). */
export function isLeaveComposePreviewEndpointMissing(error: unknown): boolean {
  if (typeof error !== 'object' || error === null || !('status' in error)) {
    return false
  }
  if ((error as { status: unknown }).status !== 404) {
    return false
  }
  const data = (error as { data?: { message?: unknown } }).data
  const message = typeof data?.message === 'string' ? data.message : ''
  return message.includes('Leave request not found')
}