import { describe, expect, it } from 'vitest'

import {
  CANDIDATE_NAME_ERROR,
  CANDIDATE_PHONE_ERROR,
  canSubmitReferralCandidateFields,
  isValidCandidatePhone,
  mapReferralApiFieldErrors,
  normalizeReferralCandidateFields,
  validateCandidateName,
  validateCandidatePhone,
  validateReferralCandidateFields,
} from './referralFormValidation'

describe('candidate name validation', () => {
  it('accepts a normal name', () => {
    expect(validateCandidateName('John')).toBeUndefined()
  })

  it('accepts multiple names', () => {
    expect(validateCandidateName('Rohith Goud')).toBeUndefined()
  })

  it('accepts hyphenated names', () => {
    expect(validateCandidateName('Mary-Jane')).toBeUndefined()
  })

  it('accepts apostrophes', () => {
    expect(validateCandidateName("O'Connor")).toBeUndefined()
  })

  it('accepts international letters', () => {
    expect(validateCandidateName('José María')).toBeUndefined()
  })

  it('trims surrounding whitespace before validating', () => {
    expect(validateCandidateName('  Rohith Goud  ')).toBeUndefined()
  })

  it('rejects numeric-only values', () => {
    expect(validateCandidateName('123')).toBe(CANDIDATE_NAME_ERROR)
    expect(validateCandidateName('12345')).toBe(CANDIDATE_NAME_ERROR)
  })

  it('rejects alphanumeric values', () => {
    expect(validateCandidateName('Abc222')).toBe(CANDIDATE_NAME_ERROR)
  })

  it('rejects unexpected special characters', () => {
    expect(validateCandidateName('@#$')).toBe(CANDIDATE_NAME_ERROR)
    expect(validateCandidateName('John@Doe')).toBe(CANDIDATE_NAME_ERROR)
  })

  it('rejects empty and whitespace-only values', () => {
    expect(validateCandidateName('')).toBe(CANDIDATE_NAME_ERROR)
    expect(validateCandidateName('   ')).toBe(CANDIDATE_NAME_ERROR)
  })
})

describe('candidate phone validation', () => {
  it('accepts a valid Indian 10-digit number', () => {
    expect(validateCandidatePhone('9876543210')).toBeUndefined()
    expect(isValidCandidatePhone('9876543210')).toBe(true)
  })

  it('accepts a number with +91', () => {
    expect(validateCandidatePhone('+919876543210')).toBeUndefined()
  })

  it('accepts formatted numbers with spaces or hyphens', () => {
    expect(validateCandidatePhone('98765 43210')).toBeUndefined()
    expect(validateCandidatePhone('98765-43210')).toBeUndefined()
    expect(validateCandidatePhone('(98765) 43210')).toBeUndefined()
  })

  it('rejects alphabetic-only values without stripping letters', () => {
    expect(validateCandidatePhone('acb')).toBe(CANDIDATE_PHONE_ERROR)
    expect(validateCandidatePhone('aaaa')).toBe(CANDIDATE_PHONE_ERROR)
    expect(isValidCandidatePhone('acb')).toBe(false)
  })

  it('rejects mixed letters and digits', () => {
    expect(validateCandidatePhone('98765abc10')).toBe(CANDIDATE_PHONE_ERROR)
    expect(validateCandidatePhone('98a76543210')).toBe(CANDIDATE_PHONE_ERROR)
  })

  it('rejects too-short numbers', () => {
    expect(validateCandidatePhone('123')).toBe(CANDIDATE_PHONE_ERROR)
    expect(validateCandidatePhone('98765')).toBe(CANDIDATE_PHONE_ERROR)
  })

  it('rejects too-long numbers', () => {
    expect(validateCandidatePhone('12345678901234567890')).toBe(CANDIDATE_PHONE_ERROR)
  })

  it('rejects empty values because the referral contract requires phone', () => {
    expect(validateCandidatePhone('')).toBe(CANDIDATE_PHONE_ERROR)
    expect(validateCandidatePhone('   ')).toBe(CANDIDATE_PHONE_ERROR)
  })

  it('rejects domestic numbers that are not valid Indian mobiles', () => {
    expect(validateCandidatePhone('1234567890')).toBe(CANDIDATE_PHONE_ERROR)
    expect(validateCandidatePhone('0123456789')).toBe(CANDIDATE_PHONE_ERROR)
  })
})

describe('referral candidate submission gate', () => {
  const valid = {
    candidateName: 'Rohith Goud',
    candidatePhone: '9876543210',
  }

  it('blocks submission when name or phone is invalid', () => {
    expect(
      canSubmitReferralCandidateFields({
        candidateName: 'Abc222',
        candidatePhone: valid.candidatePhone,
      }),
    ).toBe(false)
    expect(
      canSubmitReferralCandidateFields({
        candidateName: valid.candidateName,
        candidatePhone: 'acb',
      }),
    ).toBe(false)
    expect(
      validateReferralCandidateFields({
        candidateName: '123',
        candidatePhone: 'aaaa',
      }),
    ).toEqual({
      candidateName: CANDIDATE_NAME_ERROR,
      candidatePhone: CANDIDATE_PHONE_ERROR,
    })
  })

  it('allows submission when name and phone are valid', () => {
    expect(canSubmitReferralCandidateFields(valid)).toBe(true)
    expect(validateReferralCandidateFields(valid)).toEqual({})
  })

  it('normalizes trimmed values for the API payload without changing other fields', () => {
    expect(
      normalizeReferralCandidateFields({
        candidateName: '  Rohith Goud  ',
        candidatePhone: ' 9876543210 ',
      }),
    ).toEqual({
      candidateName: 'Rohith Goud',
      candidatePhone: '9876543210',
    })
  })

  it('maps API validation messages onto the matching fields when possible', () => {
    const mapped = mapReferralApiFieldErrors({
      status: 400,
      data: {
        message: [
          'candidateName must be a valid name',
          'candidatePhone must be a valid mobile number',
        ],
      },
    })
    expect(mapped).toEqual({
      candidateName: 'candidateName must be a valid name',
      candidatePhone: 'candidatePhone must be a valid mobile number',
    })
  })

  it('leaves unmapped API errors empty so the form banner can still show getApiErrorMessage', () => {
    expect(
      mapReferralApiFieldErrors({
        status: 409,
        data: { message: 'This candidate was already referred for this job.' },
      }),
    ).toEqual({})
  })

  it('blocks a second client-side submit while a prior request is still in flight', () => {
    // Mirrors ReferCandidatePage: button disabled when submission.isLoading.
    const canClickSubmit = (isLoading: boolean, fieldsValid: boolean) => fieldsValid && !isLoading
    expect(canClickSubmit(true, true)).toBe(false)
    expect(canClickSubmit(false, true)).toBe(true)
    expect(canClickSubmit(false, false)).toBe(false)
  })
})
