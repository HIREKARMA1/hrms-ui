import { configureStore } from '@reduxjs/toolkit'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { authReducer } from '@/features/auth/store/authSlice'
import { baseApi, setSessionEnding } from '@/services/api/baseApi'

import { interviewsApi } from './interviewsApi'

function envelope<T>(data: T) {
  return { success: true as const, message: 'ok', data }
}

function jsonResponse(body: unknown) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
}

function makeStore() {
  return configureStore({
    reducer: { auth: authReducer, [baseApi.reducerPath]: baseApi.reducer },
    middleware: (g) => g().concat(baseApi.middleware),
    preloadedState: {
      auth: {
        accessToken: 'token',
        refreshToken: 'r',
        user: {
          id: '1',
          email: 'hr@example.test',
          role: 'MANAGER',
          roles: ['MANAGER'],
          permissions: [],
          isActive: true,
        },
        rememberMe: false,
      },
    },
  })
}

afterEach(() => {
  vi.unstubAllGlobals()
  setSessionEnding(false)
})

describe('interviewsApi', () => {
  it('submits feedback', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        jsonResponse(
          envelope({
            id: 'fb-1',
            interviewId: 'int-1',
            recommendation: 'PASS',
          }),
        ),
      ),
    )
    const store = makeStore()
    const item = await store
      .dispatch(
        interviewsApi.endpoints.submitInterviewFeedback.initiate({
          id: 'int-1',
          body: { recommendation: 'PASS' },
        }),
      )
      .unwrap()
    expect(item.recommendation).toBe('PASS')
  })
})

function respond(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function stubFetch(handler: () => Response) {
  const calls: Request[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      calls.push(input instanceof Request ? input : new Request(input, init))
      return handler()
    }),
  )
  return calls
}

const createBody = {
  applicationId: 'app-1',
  roundNumber: 1,
  type: 'TECHNICAL' as const,
  mode: 'ONLINE' as const,
  scheduledAt: '2027-01-05T05:30:00.000Z',
  durationMinutes: 60,
  meetingLink: 'https://meet.example.test/abc',
}

describe('interview notification messaging', () => {
  it.each([[['emp-1']], [['emp-1', 'emp-2', 'emp-3']]])(
    'sends interviewer ids %j unchanged on create',
    async (interviewerEmployeeIds) => {
      const calls = stubFetch(() =>
        respond(201, {
          success: true,
          message: 'Interview scheduled and candidate notification email sent',
          data: {
            id: 'int-1',
            interviewers: interviewerEmployeeIds.map((id) => ({ employee: { id } })),
          },
        }),
      )
      const created = await makeStore()
        .dispatch(
          interviewsApi.endpoints.createInterview.initiate({
            ...createBody,
            interviewerEmployeeIds,
          }),
        )
        .unwrap()

      expect(calls).toHaveLength(1)
      expect(calls[0].method).toBe('POST')
      expect(new URL(calls[0].url).pathname).toMatch(/\/recruitment\/interviews$/)
      expect((await calls[0].clone().json()).interviewerEmployeeIds).toEqual(
        interviewerEmployeeIds,
      )
      expect(created.interviewerIds).toEqual(interviewerEmployeeIds)
    },
  )

  it('passes through the server message when the candidate email could not be sent', async () => {
    stubFetch(() =>
      respond(201, {
        success: true,
        message: 'Interview scheduled, but candidate notification email could not be sent',
        data: { id: 'int-1' },
      }),
    )
    const created = await makeStore()
      .dispatch(
        interviewsApi.endpoints.createInterview.initiate({
          ...createBody,
          interviewerEmployeeIds: ['emp-1'],
        }),
      )
      .unwrap()
    expect(created.responseMessage).toBe(
      'Interview scheduled, but candidate notification email could not be sent',
    )
  })

  it('rejects with no success message when interview creation fails', async () => {
    stubFetch(() =>
      respond(400, { success: false, message: 'Interviewer has a conflicting interview' }),
    )
    const result = await makeStore().dispatch(
      interviewsApi.endpoints.createInterview.initiate({
        ...createBody,
        interviewerEmployeeIds: ['emp-1'],
      }),
    )
    expect('error' in result && result.error).toBeTruthy()
    expect('data' in result ? result.data : undefined).toBeUndefined()
  })

  it('returns the server feedback message without echoing internal evaluation text', async () => {
    const calls = stubFetch(() =>
      respond(200, {
        success: true,
        message: 'Feedback submitted',
        data: { id: 'fb-1', interviewId: 'int-1', recommendation: 'HOLD' },
      }),
    )
    const item = await makeStore()
      .dispatch(
        interviewsApi.endpoints.submitInterviewFeedback.initiate({
          id: 'int-1',
          body: {
            recommendation: 'HOLD',
            overallRating: 3,
            strengths: 'internal strengths',
            weaknesses: 'internal weaknesses',
          },
        }),
      )
      .unwrap()
    expect(new URL(calls[0].url).pathname).toMatch(/\/recruitment\/interviews\/int-1\/feedback$/)
    expect(item.responseMessage).toBe('Feedback submitted')
    expect(item.responseMessage).not.toMatch(/internal|email/i)
  })

  it('rejects a duplicate feedback submission (409) without a success message', async () => {
    stubFetch(() =>
      respond(409, {
        success: false,
        message: 'You have already submitted feedback for this interview',
      }),
    )
    const result = await makeStore().dispatch(
      interviewsApi.endpoints.submitInterviewFeedback.initiate({
        id: 'int-1',
        body: { recommendation: 'PASS', overallRating: 4, strengths: 's', weaknesses: 'w' },
      }),
    )
    expect('error' in result && result.error).toBeTruthy()
  })
})