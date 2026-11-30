/**
 * MOCK-BASED ONLY: stubbed fetch for `/recruitment/candidates`.
 */
import { configureStore } from '@reduxjs/toolkit'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { authReducer } from '@/features/auth/store/authSlice'
import { baseApi, setSessionEnding } from '@/services/api/baseApi'

import { candidatesApi, normalizeCandidate } from './candidatesApi'
import type { BackendCandidate } from './candidatesApi.types'

const CANDIDATE: BackendCandidate = {
  id: 'can-1',
  fullName: 'Ada Lovelace',
  email: 'ada@example.test',
  phone: '+911234567890',
  location: 'London',
  experienceYears: 8,
  currentCompany: 'Analytical Engines',
  currentDesignation: 'Engineer',
  skills: ['Math'],
  source: 'LINKEDIN',
  isActive: true,
  resumes: [],
  createdAt: '2026-01-01',
  updatedAt: '2026-01-01',
}

function envelope<T>(data: T) {
  return { success: true as const, message: 'ok', data }
}

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function pathOf(request: Request) {
  return new URL(request.url).pathname.replace(/^.*\/api\/v1/, '') || '/'
}

function stubFetch(handler: (request: Request) => Response) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const request = input instanceof Request ? input : new Request(input, init)
      return handler(request)
    }),
  )
}

function makeStore() {
  return configureStore({
    reducer: {
      auth: authReducer,
      [baseApi.reducerPath]: baseApi.reducer,
    },
    middleware: (getDefault) => getDefault().concat(baseApi.middleware),
    preloadedState: {
      auth: {
        accessToken: 'token',
        refreshToken: 'refresh',
        user: {
          id: 'u1',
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
  vi.restoreAllMocks()
  setSessionEnding(false)
})

describe('candidatesApi', () => {
  it('lists candidates with envelope', async () => {
    stubFetch(() =>
      jsonResponse(
        200,
        envelope({
          items: [CANDIDATE],
          pagination: { page: 1, limit: 20, total: 1, totalPages: 1 },
        }),
      ),
    )
    const store = makeStore()
    const page = await store.dispatch(candidatesApi.endpoints.listCandidates.initiate({})).unwrap()
    expect(page.items).toHaveLength(1)
  })

  it('creates a candidate', async () => {
    let seenPath = ''
    stubFetch((request) => {
      seenPath = pathOf(request)
      return jsonResponse(201, envelope(CANDIDATE))
    })
    const store = makeStore()
  await store
      .dispatch(
        candidatesApi.endpoints.createCandidate.initiate({
          fullName: 'Ada Lovelace',
          email: 'ada@example.test',
          phone: '+911234567890',
        }),
      )
      .unwrap()
    expect(seenPath).toBe('/recruitment/candidates')
  })

  it('normalizes invalid rows out', () => {
    expect(normalizeCandidate({ id: 'x' })).toBeNull()
    expect(normalizeCandidate(CANDIDATE)?.email).toBe('ada@example.test')
  })

  it('still resolves /candidates/me when phone is blank so Apply can use the id', () => {
    expect(
      normalizeCandidate({
        ...CANDIDATE,
        phone: null,
      })?.id,
    ).toBe('can-1')
  })

  it('GET /recruitment/candidates/me returns the linked candidate id', async () => {
    let seenPath = ''
    stubFetch((request) => {
      seenPath = pathOf(request)
      return jsonResponse(200, envelope(CANDIDATE))
    })
    const store = makeStore()
    const candidate = await store
      .dispatch(candidatesApi.endpoints.getMyCandidate.initiate())
      .unwrap()
    expect(seenPath).toBe('/recruitment/candidates/me')
    expect(candidate?.id).toBe('can-1')
  })

  it('creates own profile with POST /me after GET reports 404', async () => {
    const calls: Array<{ path: string; method: string }> = []
    stubFetch((request) => {
      calls.push({ path: pathOf(request), method: request.method })
      return request.method === 'GET'
        ? jsonResponse(404, { statusCode: 404, message: 'Not found' })
        : jsonResponse(200, envelope(CANDIDATE))
    })
    const store = makeStore()
    const candidate = await store
      .dispatch(candidatesApi.endpoints.getMyCandidate.initiate())
      .unwrap()
    expect(calls).toEqual([
      { path: '/recruitment/candidates/me', method: 'GET' },
      { path: '/recruitment/candidates/me', method: 'POST' },
    ])
    expect(candidate?.id).toBe('can-1')
  })

  it('GET /recruitment/candidates/me treats empty data as no linked profile', async () => {
    stubFetch(() => jsonResponse(200, envelope(null)))
    const store = makeStore()
    const candidate = await store
      .dispatch(candidatesApi.endpoints.getMyCandidate.initiate())
      .unwrap()
    expect(candidate).toBeNull()
  })

  it('does not treat 403 as missing and does not attempt profile creation', async () => {
    let calls = 0
    stubFetch(() => {
      calls += 1
      return jsonResponse(403, { statusCode: 403, message: 'Forbidden' })
    })
    const store = makeStore()
    const result = await store.dispatch(candidatesApi.endpoints.getMyCandidate.initiate())
    expect(result.error).toBeTruthy()
    expect((result.error as { status?: unknown }).status).toBe(403)
    expect(calls).toBe(1)
  })

  it('surfaces 404 when profile ensure also reports missing', async () => {
    stubFetch(() => jsonResponse(404, { statusCode: 404, message: 'Not found' }))
    const store = makeStore()
    const result = await store.dispatch(candidatesApi.endpoints.getMyCandidate.initiate())
    expect(result.error).toBeTruthy()
    expect((result.error as { status?: unknown }).status).toBe(404)
  })
})
