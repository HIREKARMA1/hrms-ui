import type { LeadJdDraft } from '../../api/leadsApi.types'

export const JD_RECEIVED_CODE = 'JD_RECEIVED'
export const JD_MAX_FILES = 10
export const JD_MAX_FILE_BYTES = 10 * 1024 * 1024

export const EMPTY_JD_DRAFT: LeadJdDraft = { title: '', text: '', files: [] }

export function jdDraftHasContent(draft: LeadJdDraft): boolean {
  return draft.text.trim().length > 0 || draft.files.length > 0
}

export function formatJdFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
