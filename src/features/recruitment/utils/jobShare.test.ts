import { describe, expect, it, vi } from 'vitest'

import { copyPublicJobUrl, getPublicJobUrl } from './jobShare'

describe('public job links', () => {
  it('builds a public URL using the actual job posting ID and configured frontend origin', () => {
    expect(getPublicJobUrl('job actual/42', 'https://jobs.example.test/')).toBe(
      'https://jobs.example.test/jobs/job%20actual%2F42',
    )
  })

  it('copies the generated URL using the Clipboard API', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    const url = await copyPublicJobUrl(
      'job-42',
      { writeText },
      'https://jobs.example.test',
    )
    expect(writeText).toHaveBeenCalledWith('https://jobs.example.test/jobs/job-42')
    expect(url).toBe('https://jobs.example.test/jobs/job-42')
  })

  it('propagates clipboard permission failures for the UI to handle', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('denied'))
    await expect(
      copyPublicJobUrl('job-42', { writeText }, 'https://jobs.example.test'),
    ).rejects.toThrow('denied')
  })
})
