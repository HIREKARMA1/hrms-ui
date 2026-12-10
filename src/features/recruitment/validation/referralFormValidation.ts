import { z } from 'zod'

import type { ApiErrorBody } from '@/services/api/types'

export const CANDIDATE_NAME_ERROR = 'Please enter a valid candidate name.'
export const CANDIDATE_PHONE_ERROR = 'Please enter a valid mobile number.'

/** Letters (incl. international), spaces, hyphens, and apostrophes only. */
const CANDIDATE_NAME_PATTERN = /^(?=.*\p{L})[\p{L}\s'\-]+$/u

/**
 * Accepts Indian 10-digit mobiles and E.164-style numbers with an explicit `+` country code.
 * Formatting separators (spaces, hyphens, parentheses) are allowed; letters are not.
 */
export function isValidCandidatePhone(raw: string): boolean {
  const value = raw.trim()
  if (!value) return false
  if (/[A-Za-z]/.test(value)) return false
  if (!/^\+?[\d\s\-()]+$/.test(value)) return false

  const hasPlus = value.startsWith('+')
  const digits = value.replace(/\D/g, '')
  if (!digits) return false

  if (hasPlus) {
    if (digits.length < 10 || digits.length > 15) return false
    if (digits.startsWith('91')) {
      const national = digits.slice(2)
      return /^[6-9]\d{9}$/.test(national)
    }
    return true
  }

  return /^[6-9]\d{9}$/.test(digits)
}

export const candidateNameSchema = z
  .string()
  .trim()
  .min(1, CANDIDATE_NAME_ERROR)
  .max(200, CANDIDATE_NAME_ERROR)
  .regex(CANDIDATE_NAME_PATTERN, CANDIDATE_NAME_ERROR)

export const candidatePhoneSchema = z
  .string()
  .trim()
  .min(1, CANDIDATE_PHONE_ERROR)
  .max(30, CANDIDATE_PHONE_ERROR)
  .refine(isValidCandidatePhone, CANDIDATE_PHONE_ERROR)

export const referralCandidateFieldsSchema = z.object({
  candidateName: candidateNameSchema,
  candidatePhone: candidatePhoneSchema,
})

export type ReferralCandidateFieldErrors = {
  candidateName?: string
  candidatePhone?: string
}

export type ReferralCandidateFieldValues = {
  candidateName: string
  candidatePhone: string
}

export function validateCandidateName(value: string): string | undefined {
  const result = candidateNameSchema.safeParse(value)
  return result.success ? undefined : CANDIDATE_NAME_ERROR
}

export function validateCandidatePhone(value: string): string | undefined {
  const result = candidatePhoneSchema.safeParse(value)
  return result.success ? undefined : CANDIDATE_PHONE_ERROR
}

export function validateReferralCandidateFields(
  values: ReferralCandidateFieldValues,
): ReferralCandidateFieldErrors {
  const result = referralCandidateFieldsSchema.safeParse(values)
  if (result.success) return {}

  const errors: ReferralCandidateFieldErrors = {}
  for (const issue of result.error.issues) {
    const key = issue.path[0]
    if (key === 'candidateName' && !errors.candidateName) {
      errors.candidateName = CANDIDATE_NAME_ERROR
    }
    if (key === 'candidatePhone' && !errors.candidatePhone) {
      errors.candidatePhone = CANDIDATE_PHONE_ERROR
    }
  }
  return errors
}

/** True when name/phone pass client validation and submission may proceed. */
export function canSubmitReferralCandidateFields(values: ReferralCandidateFieldValues): boolean {
  return Object.keys(validateReferralCandidateFields(values)).length === 0
}

export function normalizeReferralCandidateFields(values: ReferralCandidateFieldValues): ReferralCandidateFieldValues {
  return {
    candidateName: values.candidateName.trim(),
    candidatePhone: values.candidatePhone.trim(),
  }
}

/**
 * Maps Nest-style validation messages onto referral fields when the property name is present.
 * Unmapped messages stay as a form-level banner via `getApiErrorMessage`.
 */
export function mapReferralApiFieldErrors(error: unknown): ReferralCandidateFieldErrors {
  const messages = extractApiMessages(error)
  const errors: ReferralCandidateFieldErrors = {}

  for (const message of messages) {
    const lower = message.toLowerCase()
    if (
      !errors.candidateName &&
      (lower.includes('candidatename') || lower.includes('candidate name'))
    ) {
      errors.candidateName = message
      continue
    }
    if (
      !errors.candidatePhone &&
      (lower.includes('candidatephone') ||
        lower.includes('candidate phone') ||
        lower.includes('mobile'))
    ) {
      errors.candidatePhone = message
    }
  }

  return errors
}

function extractApiMessages(error: unknown): string[] {
  if (typeof error !== 'object' || error === null || !('data' in error)) return []
  const body = (error as { data?: ApiErrorBody }).data
  const message = body?.message
  if (Array.isArray(message)) return message.map(String).filter((item) => item.trim())
  if (typeof message === 'string' && message.trim()) return [message]
  return []
}
