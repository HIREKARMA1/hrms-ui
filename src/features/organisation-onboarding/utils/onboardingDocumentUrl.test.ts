import { describe, expect, it } from 'vitest'

import {
  canInlinePreview,
  getOnboardingDocumentFileName,
  getOnboardingDocumentKind,
  normalizeOnboardingDocumentUrls,
  resolveOnboardingDocumentUrl,
} from './onboardingDocumentUrl'

describe('normalizeOnboardingDocumentUrls', () => {
  it('returns empty for missing documents', () => {
    expect(normalizeOnboardingDocumentUrls(null)).toEqual([])
    expect(normalizeOnboardingDocumentUrls(undefined)).toEqual([])
    expect(normalizeOnboardingDocumentUrls('   ')).toEqual([])
    expect(normalizeOnboardingDocumentUrls([])).toEqual([])
  })

  it('keeps unique trimmed URLs', () => {
    expect(
      normalizeOnboardingDocumentUrls([
        ' https://cdn.example/a.pdf ',
        'https://cdn.example/a.pdf',
        'https://cdn.example/b.pdf',
        null,
      ]),
    ).toEqual(['https://cdn.example/a.pdf', 'https://cdn.example/b.pdf'])
  })
})

describe('resolveOnboardingDocumentUrl', () => {
  it('preserves absolute AWS-style URLs including query parameters', () => {
    const url =
      'https://bucket.s3.amazonaws.com/onboarding/photo.jpg?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Signature=abc'
    expect(resolveOnboardingDocumentUrl(url)).toBe(url)
  })

  it('resolves relative paths against the API origin', () => {
    expect(
      resolveOnboardingDocumentUrl(
        '/uploads/onboarding/photo.jpg',
        'https://api.example.test/api/v1',
      ),
    ).toBe('https://api.example.test/uploads/onboarding/photo.jpg')
  })
})

describe('getOnboardingDocumentKind', () => {
  it('classifies images, PDFs, and office docs from path extensions', () => {
    expect(
      getOnboardingDocumentKind(
        'https://bucket.s3.amazonaws.com/folder/aadhaar.png?X-Amz-Signature=1',
      ),
    ).toBe('image')
    expect(
      getOnboardingDocumentKind(
        'https://bucket.s3.amazonaws.com/folder/slip.pdf?X-Amz-Signature=1',
      ),
    ).toBe('pdf')
    expect(
      getOnboardingDocumentKind(
        'https://bucket.s3.amazonaws.com/folder/relieving.docx?token=abc',
      ),
    ).toBe('office')
    expect(getOnboardingDocumentKind('https://bucket.s3.amazonaws.com/folder/notes')).toBe(
      'other',
    )
  })
})

describe('preview helpers', () => {
  it('allows inline preview for images and PDFs only', () => {
    expect(canInlinePreview('image')).toBe(true)
    expect(canInlinePreview('pdf')).toBe(true)
    expect(canInlinePreview('office')).toBe(false)
    expect(canInlinePreview('other')).toBe(false)
  })

  it('extracts a readable file name without exposing query params', () => {
    expect(
      getOnboardingDocumentFileName(
        'https://bucket.s3.amazonaws.com/path/Salary%20Slip.pdf?X-Amz-Signature=abc',
      ),
    ).toBe('Salary Slip.pdf')
  })
})
