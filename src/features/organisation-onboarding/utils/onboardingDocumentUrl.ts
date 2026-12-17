import { env } from '@/config/env'
import { resolveServerFileUrl } from '@/features/employees/api/employeeMappers'

export type OnboardingDocumentKind = 'image' | 'pdf' | 'office' | 'other'

const IMAGE_EXT = new Set(['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg'])
const OFFICE_EXT = new Set(['doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx'])

/** Collect non-empty URL strings without inventing values. */
export function normalizeOnboardingDocumentUrls(
  value: string | null | undefined | Array<string | null | undefined>,
): string[] {
  const list = Array.isArray(value) ? value : [value]
  const seen = new Set<string>()
  const out: string[] = []
  for (const item of list) {
    const trimmed = item?.trim()
    if (!trimmed || seen.has(trimmed)) continue
    seen.add(trimmed)
    out.push(trimmed)
  }
  return out
}

/**
 * Resolve absolute or server-relative document URLs.
 * Preserves query strings on absolute (e.g. S3 presigned) URLs.
 */
export function resolveOnboardingDocumentUrl(
  url: string,
  apiBaseUrl: string = env.apiBaseUrl,
): string {
  return resolveServerFileUrl(url.trim(), apiBaseUrl)
}

function extensionFromUrl(url: string): string {
  try {
    const pathname = new URL(url, 'https://placeholder.local').pathname
    const last = pathname.split('/').pop() ?? ''
    const dot = last.lastIndexOf('.')
    if (dot < 0) return ''
    return last.slice(dot + 1).toLowerCase()
  } catch {
    const clean = url.split('?')[0]?.split('#')[0] ?? ''
    const last = clean.split('/').pop() ?? ''
    const dot = last.lastIndexOf('.')
    if (dot < 0) return ''
    return last.slice(dot + 1).toLowerCase()
  }
}

export function getOnboardingDocumentKind(url: string): OnboardingDocumentKind {
  const ext = extensionFromUrl(url)
  if (IMAGE_EXT.has(ext)) return 'image'
  if (ext === 'pdf') return 'pdf'
  if (OFFICE_EXT.has(ext)) return 'office'
  return 'other'
}

export function getOnboardingDocumentFileName(url: string, fallback = 'Document'): string {
  try {
    const pathname = new URL(url, 'https://placeholder.local').pathname
    const last = pathname.split('/').filter(Boolean).pop()
    if (!last) return fallback
    return decodeURIComponent(last)
  } catch {
    return fallback
  }
}

export function canInlinePreview(kind: OnboardingDocumentKind): boolean {
  return kind === 'image' || kind === 'pdf'
}
