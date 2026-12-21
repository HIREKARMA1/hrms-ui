import { describe, expect, it } from 'vitest'

import { organisationOnboardingFormSchema } from './onboardingForm.schema'

const base = {
  email: 'candidate@example.com',
  password: 'secret',
  firstName: 'Asha',
  lastName: 'Rao',
  professionalIdentity: 'Engineer',
  phone: '9876543210',
  aadhaar: '123456789012',
  pan: 'ABCDE1234F',
  aadhaarDocumentUrl: 'https://cdn.example.com/aadhaar.pdf',
  panDocumentUrl: 'https://cdn.example.com/pan.png',
  bloodGroup: 'B+',
  salarySlipUrls: [],
  permanentAddress: {
    line1: '1 Main St',
    city: 'Pune',
    state: 'MH',
    pincode: '411001',
  },
  bankDetail: {
    accountHolderName: 'Asha Rao',
    accountNumber: '1234567890',
    ifsc: 'HDFC0001234',
    bankName: 'HDFC',
  },
}

describe('organisationOnboardingFormSchema', () => {
  it('accepts a form without photo or marksheet', () => {
    const parsed = organisationOnboardingFormSchema.parse({
      ...base,
      photoUrl: '',
      marksheetUrl: '',
    })
    expect(parsed.photoUrl).toBeUndefined()
    expect(parsed.marksheetUrl).toBeUndefined()
  })

  it('keeps uploaded photo and marksheet URLs', () => {
    const parsed = organisationOnboardingFormSchema.parse({
      ...base,
      photoUrl: 'https://cdn.example.com/p.jpg',
      marksheetUrl: 'https://cdn.example.com/m.pdf',
    })
    expect(parsed.photoUrl).toBe('https://cdn.example.com/p.jpg')
    expect(parsed.marksheetUrl).toBe('https://cdn.example.com/m.pdf')
  })

  it('still requires valid Aadhaar and PAN', () => {
    const result = organisationOnboardingFormSchema.safeParse({
      ...base,
      aadhaar: '',
      pan: '',
    })
    expect(result.success).toBe(false)
    const paths = result.error!.issues.map((issue) => issue.path[0])
    expect(paths).toEqual(expect.arrayContaining(['aadhaar', 'pan']))
  })

  it('requires Aadhaar and PAN uploads', () => {
    const result = organisationOnboardingFormSchema.safeParse({
      ...base,
      aadhaarDocumentUrl: undefined,
      panDocumentUrl: undefined,
    })
    expect(result.success).toBe(false)
    const messages = result.error!.issues.map((issue) => issue.message)
    expect(messages).toEqual(
      expect.arrayContaining(['Aadhaar upload is required', 'PAN upload is required']),
    )
  })
})
