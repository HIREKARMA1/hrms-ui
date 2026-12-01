import { env } from '@/config/env'

export function getPublicJobUrl(
  jobPostingId: string,
  frontendBaseUrl = env.publicFrontendBaseUrl,
): string {
  const id = jobPostingId.trim()
  const baseUrl = frontendBaseUrl.trim()
  if (!id) throw new Error('A job posting ID is required to create a share link.')
  if (!baseUrl) throw new Error('The public frontend base URL is not configured.')
  return new URL(`/jobs/${encodeURIComponent(id)}`, baseUrl).toString()
}

export async function copyPublicJobUrl(
  jobPostingId: string,
  clipboard?: Pick<Clipboard, 'writeText'>,
  frontendBaseUrl?: string,
): Promise<string> {
  const url = getPublicJobUrl(jobPostingId, frontendBaseUrl)
  const clipboardApi = clipboard ?? (typeof navigator !== 'undefined' ? navigator.clipboard : undefined)
  if (!clipboardApi?.writeText) {
    throw new Error('Clipboard access is unavailable in this browser.')
  }
  await clipboardApi.writeText(url)
  return url
}
